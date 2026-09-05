from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List
import os

class Settings(BaseSettings):
    PROJECT_NAME: str = "Oculupi Clinical Backend"
    VERSION: str = "1.0.0"
    API_PREFIX: str = "/api"
    
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./oculupi.db")
    
    # Clerk Authentication
    CLERK_ISSUER: str = os.getenv("CLERK_ISSUER", "https://clerk.oculupi.health")
    CLERK_PEM_PUBLIC_KEY: str = os.getenv("CLERK_PEM_PUBLIC_KEY", "")
    CLERK_SECRET_KEY: str = os.getenv("CLERK_SECRET_KEY", "")
    
    # Token verification switch (Never allowed in production)
    ALLOW_UNSIGNED_TOKENS: bool = os.getenv("ALLOW_UNSIGNED_TOKENS", "false").lower() == "true"
    
    # HMAC Report Signing Secret Key — no default. Required outside development.
    REPORT_SIGNING_KEY: str = os.getenv("REPORT_SIGNING_KEY", "")

    @property
    def hmac_secret(self) -> str:
        """The single source of the report-signing secret.

        Never falls back to CLERK_SECRET_KEY: an authentication secret and a
        signing secret must not be the same value.
        """
        if self.REPORT_SIGNING_KEY:
            return self.REPORT_SIGNING_KEY
        if self.ENVIRONMENT == "development":
            return "oculupi-local-development-hmac-secret"
        raise RuntimeError("REPORT_SIGNING_KEY is required when ENVIRONMENT is not 'development'")

    # Environment
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")

    # Google Gemini API
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
    
    # CORS — comma-separated origin list, overridable per deployment
    CORS_ORIGINS: str = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000,"
        "http://localhost:3001,http://127.0.0.1:3001,"
        "http://localhost:3002,http://127.0.0.1:3002",
    )

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()

# Fail-closed outside development.
if settings.ENVIRONMENT != "development":
    if not settings.REPORT_SIGNING_KEY:
        raise RuntimeError(
            f"REPORT_SIGNING_KEY must be set when ENVIRONMENT={settings.ENVIRONMENT!r}"
        )

if settings.ENVIRONMENT == "production":
    if settings.ALLOW_UNSIGNED_TOKENS:
        raise RuntimeError("ALLOW_UNSIGNED_TOKENS must be false when ENVIRONMENT=production")
    if not settings.CLERK_PEM_PUBLIC_KEY:
        raise RuntimeError("CLERK_PEM_PUBLIC_KEY must be set when ENVIRONMENT=production")
