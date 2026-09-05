import jwt
from fastapi import Header, HTTPException, status, Depends
from typing import Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.config import settings
from app.database import get_db
from app.models import User, UserRole

async def verify_clerk_token(authorization: Optional[str] = Header(None)) -> Dict[str, Any]:
    """
    Verifies the Clerk JWT from the Authorization header.
    Enforces 401 on missing/invalid tokens. Unsigned tokens are only permitted
    in development when ALLOW_UNSIGNED_TOKENS is explicitly enabled in config.
    """
    if not authorization:
        if settings.CLERK_PEM_PUBLIC_KEY or not settings.ALLOW_UNSIGNED_TOKENS:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Missing Authorization header",
            )
        # Dev-only explicit fallback
        return {
            "sub": "user_demo_patient_001",
            "email": "demo.patient@oculupi.health",
            "_demo": True,
        }
    
    parts = authorization.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authorization header format. Expected 'Bearer <token>'",
        )
    
    token = parts[1]
    
    # If PEM public key is provided, verify signature strictly
    if settings.CLERK_PEM_PUBLIC_KEY:
        try:
            payload = jwt.decode(
                token,
                settings.CLERK_PEM_PUBLIC_KEY,
                algorithms=["RS256"],
                issuer=settings.CLERK_ISSUER if settings.CLERK_ISSUER else None,
                options={"verify_aud": False, "require": ["exp", "sub"]},
            )
            # Never trust top-level client role claims
            payload.pop("role", None)
            return payload
        except jwt.PyJWTError as e:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Token verification failed: {str(e)}",
            )
    else:
        if not settings.ALLOW_UNSIGNED_TOKENS:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Server not configured for token verification (ALLOW_UNSIGNED_TOKENS is disabled)",
            )
        try:
            payload = jwt.decode(token, options={"verify_signature": False})
            payload["_unverified"] = True
            # Never honor role from an unverified token
            payload.pop("role", None)
            return payload
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Invalid token: {str(e)}",
            )

async def get_current_user(
    claims: Dict[str, Any] = Depends(verify_clerk_token),
    db: AsyncSession = Depends(get_db),
) -> User:
    """
    Resolves the authenticated user from the database.
    User role is always determined by the database column User.role, never by client token claims.
    """
    sub = claims.get("sub")
    if not sub:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token missing subject identifier",
        )
    
    stmt = select(User).where(User.clerk_id == sub)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()
    
    if not user:
        # Auto-provision a default PATIENT account for authenticated identities
        user = User(
            clerk_id=sub,
            email=claims.get("email") or f"{sub}@oculupi.health",
            full_name=claims.get("name") or "Anonymous Patient",
            role=UserRole.PATIENT,
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
        
    return user
