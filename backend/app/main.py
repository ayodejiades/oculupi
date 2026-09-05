from fastapi import FastAPI, Depends, HTTPException, status, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, text
from sqlalchemy.orm import selectinload
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
import json
import hmac
import hashlib

from app.config import settings
from app.database import get_db, init_db, engine, async_session_factory
from app.models import User, VomsSession, TrajectoryReport, VomsJob, UserRole, JobStatus, TrajectoryStatus
from app.schemas import (
    VomsSubmissionRequest,
    VomsSessionResponse,
    TrajectoryReportResponse,
    PatientTrajectoryHistoryResponse,
    VerifyReportRequest,
    VerifyReportResponse,
)
from app.auth import verify_clerk_token, get_current_user
from app.jobs import execute_job_with_retry
from app.workflows import pii_audit_task

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    docs_url="/docs",
    redoc_url="/redoc",
)

# Cross-Origin Resource Sharing
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def on_startup():
    await init_db()

@app.on_event("shutdown")
async def on_shutdown():
    await engine.dispose()

@app.get("/health")
@app.get("/api/health")
async def health_check(db: AsyncSession = Depends(get_db)):
    """Health check validating PostgreSQL/SQLite connectivity."""
    try:
        await db.execute(text("SELECT 1"))
        db_status = "connected"
    except Exception as e:
        db_status = f"unavailable: {str(e)}"
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"status": "degraded", "database": db_status}
        )
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "database": db_status,
        "environment": settings.ENVIRONMENT,
        "edge_wasm_privacy": "0_bytes_biometric_video_stored",
        "auth_mode": "clerk_rs256" if settings.CLERK_PEM_PUBLIC_KEY else (
            "anonymous_unsigned_demo" if settings.ALLOW_UNSIGNED_TOKENS else "locked"
        ),
        "timestamp": datetime.utcnow().isoformat(),
    }

@app.post("/api/analyze-voms", status_code=status.HTTP_202_ACCEPTED)
async def submit_voms_test(
    submission: VomsSubmissionRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Accepts raw edge-computed VOMS latency metrics (0 bytes video/image data).
    Validates input bounds, synchronous PII safety, and enqueues durable Render Workflow job.
    """
    # 1. Synchronous PII White-list Validation before any DB write
    payload_dict = submission.model_dump(mode="json")
    audit_res = await pii_audit_task(payload_dict)
    if not audit_res.get("pii_clean", True):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"PII compliance validation failed: {audit_res.get('audit_notes')}"
        )

    # 2. Clock Drift Validation (Prevent future or stale timestamps)
    tested_dt = submission.tested_at.replace(tzinfo=None) if submission.tested_at.tzinfo else submission.tested_at
    now = datetime.utcnow()
    if tested_dt > now + timedelta(minutes=5) or tested_dt < now - timedelta(days=2):
        submission.tested_at = now

    # 3. Ownership / Authorization Guard
    if submission.patient_clerk_id and submission.patient_clerk_id != current_user.clerk_id:
        if current_user.role not in (UserRole.CLINICIAN, UserRole.ADMIN):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Forbidden: Cannot submit biometric telemetry for a different patient ID."
            )

    # 4. Recompute valid trials server-side
    valid_trials = [t for t in submission.trials if t.valid and t.latency_ms is not None]
    valid_count = len(valid_trials)
    invalid_count = len(submission.trials) - valid_count
    
    if valid_trials:
        computed_avg = sum(t.latency_ms for t in valid_trials) / valid_count
        computed_min = min(t.latency_ms for t in valid_trials)
        computed_max = max(t.latency_ms for t in valid_trials)
    else:
        # Nothing measurable was captured. Reject rather than persist a client-supplied
        # aggregate that no trial supports.
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Submission contains no valid trials; no aggregate latency can be derived.",
        )

    submission.aggregate.valid_trials = valid_count
    submission.aggregate.invalid_trials = invalid_count
    submission.aggregate.avg_latency_ms = round(computed_avg, 2)
    submission.aggregate.min_latency_ms = round(computed_min, 2)
    submission.aggregate.max_latency_ms = round(computed_max, 2)

    # 5. Persist Session Record
    session = VomsSession(
        patient_id=current_user.id,
        tested_at=submission.tested_at,
        total_trials=submission.aggregate.total_trials,
        valid_trials=valid_count,
        invalid_trials=invalid_count,
        avg_latency_ms=submission.aggregate.avg_latency_ms,
        min_latency_ms=submission.aggregate.min_latency_ms,
        max_latency_ms=submission.aggregate.max_latency_ms,
        accuracy_pct=submission.aggregate.accuracy_pct,
        raw_metrics=[t.model_dump() for t in submission.trials],
        symptom_scores=submission.symptom_scores.model_dump() if submission.symptom_scores else None,
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)

    # 6. Enqueue Durable Background Job
    job = VomsJob(
        session_id=session.id,
        patient_id=current_user.id,
        status=JobStatus.PENDING,
        payload=submission.model_dump(mode="json"),
    )
    db.add(job)
    await db.commit()
    await db.refresh(job)

    # 7. Schedule Background Execution
    background_tasks.add_task(
        execute_job_with_retry,
        job_id=job.id,
        session_id=session.id,
        patient_id=current_user.id,
        payload_dict=submission.model_dump(mode="json"),
        db_session_factory=async_session_factory,
    )

    return {
        "status": "ACCEPTED",
        "message": "VOMS raw telemetry stored. Durable Render Workflow job enqueued.",
        "session_id": session.id,
        "patient_id": current_user.id,
        "job_id": job.id,
    }

@app.get("/api/jobs/{job_id}")
async def get_job_status(
    job_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Poll durable job status for patient recovery trajectory synthesis."""
    stmt = select(VomsJob).where(VomsJob.id == job_id)
    res = await db.execute(stmt)
    job = res.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # IDOR check: caller must own job or be clinician/admin
    if job.patient_id != current_user.id and current_user.role not in (UserRole.CLINICIAN, UserRole.ADMIN):
        raise HTTPException(status_code=403, detail="Forbidden: Access denied to this job record")

    return {
        "job_id": job.id,
        "session_id": job.session_id,
        "patient_id": job.patient_id,
        "status": job.status.value,
        "attempts": job.attempts,
        "last_error": job.last_error,
        "created_at": job.created_at.isoformat(),
        "updated_at": job.updated_at.isoformat(),
    }

@app.get("/api/sessions/{session_id}/report")
async def get_session_report(
    session_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Fetch synthesized TrajectoryReport for a specific session."""
    stmt = select(TrajectoryReport).where(TrajectoryReport.session_id == session_id)
    res = await db.execute(stmt)
    report = res.scalar_one_or_none()
    
    if not report:
        return {"status": "PENDING", "session_id": session_id, "detail": "Analysis in progress"}
    
    if report.patient_id != current_user.id and current_user.role not in (UserRole.CLINICIAN, UserRole.ADMIN):
        raise HTTPException(status_code=403, detail="Forbidden: Access denied to this report")

    return {
        "status": "COMPLETE",
        "report": TrajectoryReportResponse.model_validate(report),
    }

@app.get("/api/patients", response_model=List[dict])
async def list_patients(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Clinician-only cohort patient overview."""
    if current_user.role not in (UserRole.CLINICIAN, UserRole.ADMIN):
        raise HTTPException(status_code=403, detail="Forbidden: Patient list requires clinician authorization")
    
    stmt = select(User).where(User.role == UserRole.PATIENT).order_by(User.created_at.desc())
    res = await db.execute(stmt)
    users = res.scalars().all()
    return [
        {
            "id": u.id,
            "clerk_id": u.clerk_id,
            "full_name": u.full_name,
            "email": u.email,
            "created_at": u.created_at.isoformat(),
        }
        for u in users
    ]

@app.post("/api/verify", response_model=VerifyReportResponse)
async def verify_report_integrity_post(request: VerifyReportRequest):
    """
    Public HMAC integrity verification endpoint.
    Accepts full report JSON and recomputes HMAC SHA-256 without leaking PHI.
    """
    report = request.report
    provided_hash = report.get("integrity_hash")
    if not provided_hash:
        return VerifyReportResponse(
            verified=False,
            session_id=report.get("session_id"),
            detail="Report missing integrity_hash field"
        )

    try:
        canonical_payload = json.dumps({
            "patient_id": str(report.get("patient_id", "")),
            "session_id": str(report.get("session_id", "")),
            "tested_at": str(report.get("created_at") or report.get("tested_at") or ""),
            "overall_status": str(report.get("overall_status", "")),
            "vestibular_score": float(report.get("vestibular_score", 0.0)),
            "cognitive_score": float(report.get("cognitive_score", 0.0)),
            "saccadic_delay_ms": float(report.get("saccadic_delay_ms", 0.0)),
            "baseline_delta_pct": float(report.get("baseline_delta_pct", 0.0)),
            "recommendations": report.get("recommendations", []),
            "clinical_summary": str(report.get("clinical_summary", "")),
        }, sort_keys=True, separators=(",", ":"))

        expected_hash = hmac.new(
            settings.hmac_secret.encode("utf-8"),
            canonical_payload.encode("utf-8"),
            hashlib.sha256
        ).hexdigest()

        is_valid = hmac.compare_digest(provided_hash.lower(), expected_hash.lower())
        # On mismatch the expected hash is withheld. Returning it would turn this
        # endpoint into a signing oracle: post any report body, receive its signature.
        return VerifyReportResponse(
            verified=is_valid,
            session_id=report.get("session_id"),
            sha256_checksum=expected_hash if is_valid else None,
            detail=(
                "Report HMAC-SHA256 verification passed"
                if is_valid
                else "Integrity verification failed — checksum mismatch"
            ),
        )
    except Exception as e:
        return VerifyReportResponse(
            verified=False,
            session_id=report.get("session_id"),
            detail=f"Verification failed with parse error: {str(e)}"
        )

@app.get("/api/verify/{integrity_hash}")
async def verify_integrity_get(
    integrity_hash: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Authenticated lookup by integrity hash."""
    if len(integrity_hash) != 64 or not all(c in "0123456789abcdef" for c in integrity_hash.lower()):
        raise HTTPException(status_code=400, detail="Invalid integrity hash format")
    
    stmt = select(TrajectoryReport).where(TrajectoryReport.integrity_hash == integrity_hash)
    res = await db.execute(stmt)
    report = res.scalar_one_or_none()
    
    if not report:
        raise HTTPException(status_code=404, detail="Integrity hash not found in registry")
    
    if report.patient_id != current_user.id and current_user.role not in (UserRole.CLINICIAN, UserRole.ADMIN):
        raise HTTPException(status_code=403, detail="Forbidden: Access denied to other patient record")

    return {
        "verified": True,
        "integrity_hash": integrity_hash,
        "session_id": report.session_id,
        "overall_status": report.overall_status.value,
        "saccadic_delay_ms": report.saccadic_delay_ms,
        "created_at": report.created_at.isoformat(),
    }

@app.get("/api/patients/{patient_id}/trajectory", response_model=PatientTrajectoryHistoryResponse)
async def get_patient_trajectory(
    patient_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Fetches longitudinal VOMS sessions and latest trajectory report for a patient with IDOR protection."""
    user_stmt = select(User).where((User.id == patient_id) | (User.clerk_id == patient_id))
    user_res = await db.execute(user_stmt)
    user = user_res.scalar_one_or_none()

    if not user:
        raise HTTPException(status_code=404, detail="Patient record not found")

    # Enforce IDOR protection
    if user.id != current_user.id and user.clerk_id != current_user.clerk_id:
        if current_user.role not in (UserRole.CLINICIAN, UserRole.ADMIN):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Forbidden: Access denied to other patient medical records."
            )

    # Fetch sessions with reports ordered by tested_at
    sess_stmt = (
        select(VomsSession)
        .where(VomsSession.patient_id == user.id)
        .options(selectinload(VomsSession.report))
        .order_by(VomsSession.tested_at.asc())
    )
    sess_res = await db.execute(sess_stmt)
    sessions = sess_res.scalars().all()

    # Latest report
    rep_stmt = (
        select(TrajectoryReport)
        .where(TrajectoryReport.patient_id == user.id)
        .order_by(TrajectoryReport.created_at.desc())
        .limit(1)
    )
    rep_res = await db.execute(rep_stmt)
    latest_report = rep_res.scalar_one_or_none()

    return PatientTrajectoryHistoryResponse(
        patient_id=user.id,
        patient_name=user.full_name,
        patient_email=user.email,
        sessions=[VomsSessionResponse.model_validate(s) for s in sessions],
        latest_report=TrajectoryReportResponse.model_validate(latest_report) if latest_report else None,
    )
