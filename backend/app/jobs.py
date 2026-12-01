"""
Shared durable job logic for Oculupi — extracted to break app.main ↔ app.worker cycle.
Worker and API both import from here; no circular dependency.
"""
import asyncio
import logging
from datetime import datetime, timedelta
from typing import Optional
from sqlalchemy import select
from app.models import VomsJob, JobStatus

logger = logging.getLogger("oculupi.jobs")


class InvalidJobTransitionError(RuntimeError):
    """Raised when a VomsJob attempts an illegal lifecycle transition."""


ALLOWED_JOB_TRANSITIONS: dict[JobStatus, frozenset[JobStatus]] = {
    JobStatus.PENDING: frozenset({JobStatus.PROCESSING}),
    JobStatus.PROCESSING: frozenset({JobStatus.COMPLETE, JobStatus.PENDING, JobStatus.FAILED}),
    JobStatus.FAILED: frozenset({JobStatus.PROCESSING}),
    JobStatus.COMPLETE: frozenset(),
}


def transition_job(
    job: VomsJob,
    target: JobStatus,
    *,
    error: Optional[str] = None,
    attempts: Optional[int] = None,
) -> None:
    """Validate and apply an explicit VomsJob status transition."""
    allowed = ALLOWED_JOB_TRANSITIONS.get(job.status, frozenset())
    if target not in allowed:
        raise InvalidJobTransitionError(
            f"Illegal VomsJob transition {job.status.value} -> {target.value} for job {job.id}"
        )
    job.status = target
    if attempts is not None:
        job.attempts = attempts
    if target == JobStatus.COMPLETE:
        job.last_error = None
    elif error is not None:
        job.last_error = error[:500]


async def reap_stale_processing_jobs(db_session_factory, stale_seconds: int = 120) -> int:
    """Reset PROCESSING jobs stuck beyond timeout to PENDING for retry."""
    cutoff = datetime.utcnow() - timedelta(seconds=stale_seconds)
    async with db_session_factory() as db:
        stmt = select(VomsJob).where(VomsJob.status == JobStatus.PROCESSING).where(VomsJob.updated_at < cutoff)
        res = await db.execute(stmt)
        stale = res.scalars().all()
        for job in stale:
            logger.warning(f"Reaping stale PROCESSING job {job.id} (updated {job.updated_at}) → PENDING")
            transition_job(job, JobStatus.PENDING, error=f"Reaped after {stale_seconds}s timeout")
        if stale:
            await db.commit()
        return len(stale)

async def execute_job_with_retry(
    job_id: str,
    session_id: str,
    patient_id: str,
    payload_dict: dict,
    db_session_factory,
    max_attempts: int = 3,
):
    """Durable job executor with DB status tracking, SKIP LOCKED, and timeout reaper."""
    # Local import to avoid cycle at module load
    from app.workflows import execute_voms_workflow
    from app.models import VomsSession, TrajectoryReport

    # Reap stale jobs before attempting
    try:
        await reap_stale_processing_jobs(db_session_factory)
    except Exception:
        pass

    for attempt in range(1, max_attempts + 1):
        try:
            async with db_session_factory() as db:
                # Use FOR UPDATE SKIP LOCKED where supported (Postgres) to avoid thundering herd
                try:
                    job_stmt = select(VomsJob).where(VomsJob.id == job_id).with_for_update(skip_locked=True)
                    job_res = await db.execute(job_stmt)
                except Exception:
                    job_stmt = select(VomsJob).where(VomsJob.id == job_id)
                    job_res = await db.execute(job_stmt)
                job = job_res.scalar_one_or_none()
                if not job:
                    logger.error(f"Job {job_id} not found")
                    return
                if job.status == JobStatus.COMPLETE:
                    logger.info(f"Job {job_id} already COMPLETE — skipping")
                    return
                if job.status == JobStatus.PROCESSING:
                    logger.info(f"Job {job_id} already PROCESSING — skipping duplicate claim")
                    return
                transition_job(job, JobStatus.PROCESSING, attempts=attempt)
                await db.commit()

                # Fetch historical sessions
                hist_stmt = (
                    select(VomsSession)
                    .where(VomsSession.patient_id == patient_id, VomsSession.id != session_id)
                    .order_by(VomsSession.tested_at.desc())
                    .limit(10)
                )
                hist_res = await db.execute(hist_stmt)
                past_sessions = hist_res.scalars().all()
                past_sessions_data = [
                    {"id": s.id, "avg_latency_ms": s.avg_latency_ms, "tested_at": s.tested_at.isoformat()}
                    for s in past_sessions
                ]

                synthesis = await execute_voms_workflow(
                    session_id=session_id,
                    patient_id=patient_id,
                    payload=payload_dict,
                    historical_sessions=past_sessions_data,
                )

                # Check if report already exists for session_id
                rep_stmt = select(TrajectoryReport).where(TrajectoryReport.session_id == session_id)
                rep_res = await db.execute(rep_stmt)
                if rep_res.scalar_one_or_none():
                    transition_job(job, JobStatus.COMPLETE)
                    await db.commit()
                    logger.info(f"Report already exists for session {session_id} — job {job_id} marked COMPLETE")
                    return

                report = TrajectoryReport(
                    session_id=session_id,
                    patient_id=patient_id,
                    pii_audit_passed=synthesis["pii_audit_passed"],
                    overall_status=synthesis["overall_status"],
                    vestibular_score=synthesis["vestibular_score"],
                    cognitive_score=synthesis["cognitive_score"],
                    saccadic_delay_ms=synthesis["saccadic_delay_ms"],
                    baseline_delta_pct=synthesis["baseline_delta_pct"],
                    clinical_summary=synthesis["clinical_summary"],
                    recommendations=synthesis["recommendations"],
                    integrity_hash=synthesis.get("integrity_hash"),
                    agent_outputs_raw=synthesis["agent_outputs_raw"],
                )
                db.add(report)

                if job:
                    transition_job(job, JobStatus.COMPLETE)
                await db.commit()
                logger.info(f"Trajectory report persisted for session {session_id} (attempt {attempt})")
                return
        except Exception as e:
            logger.warning(f"Job {job_id} attempt {attempt}/{max_attempts} failed: {e}", exc_info=True)
            next_status = JobStatus.FAILED if attempt == max_attempts else JobStatus.PENDING
            try:
                async with db_session_factory() as db:
                    job_stmt = select(VomsJob).where(VomsJob.id == job_id)
                    job_res = await db.execute(job_stmt)
                    job = job_res.scalar_one_or_none()
                    if job and job.status == JobStatus.PROCESSING:
                        transition_job(job, next_status, error=str(e), attempts=attempt)
                        await db.commit()
            except Exception:
                pass
            if attempt == max_attempts:
                logger.error(f"Job {job_id} permanently failed after {max_attempts} attempts", exc_info=True)
                return
            await asyncio.sleep(2 ** attempt)
