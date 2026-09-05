"""
Durable Render Background Worker for Oculupi.
Runs as `type: worker` on Render (or locally via `python -m app.worker`).
Polls voms_jobs table for PENDING/FAILED jobs and executes with retry.
"""
import asyncio
import logging
import signal
from sqlalchemy import select
from app.database import async_session_factory, dispose_engine
from app.models import VomsJob, JobStatus
from app.jobs import execute_job_with_retry, reap_stale_processing_jobs

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("oculupi.worker")

POLL_INTERVAL_SEC = 3
BATCH_SIZE = 5

async def poll_and_process():
    logger.info("Oculupi durable worker started — polling voms_jobs")
    loop = asyncio.get_running_loop()
    stop_event = asyncio.Event()

    def _handle_signal():
        logger.info("Worker received shutdown signal — draining...")
        stop_event.set()

    for sig in (signal.SIGTERM, signal.SIGINT):
        try:
            loop.add_signal_handler(sig, _handle_signal)
        except NotImplementedError:
            pass

    while not stop_event.is_set():
        try:
            # Reap stale PROCESSING jobs every cycle
            try:
                await reap_stale_processing_jobs(async_session_factory)
            except Exception as e:
                logger.warning(f"Reaper error: {e}")

            async with async_session_factory() as db:
                # Poll with SKIP LOCKED to avoid thundering herd (Postgres)
                try:
                    stmt = (
                        select(VomsJob)
                        .where(VomsJob.status.in_([JobStatus.PENDING, JobStatus.FAILED]))
                        .where(VomsJob.attempts < 3)
                        .order_by(VomsJob.created_at.asc())
                        .limit(BATCH_SIZE)
                        .with_for_update(skip_locked=True)
                    )
                    res = await db.execute(stmt)
                except Exception:
                    stmt = (
                        select(VomsJob)
                        .where(VomsJob.status.in_([JobStatus.PENDING, JobStatus.FAILED]))
                        .where(VomsJob.attempts < 3)
                        .order_by(VomsJob.created_at.asc())
                        .limit(BATCH_SIZE)
                    )
                    res = await db.execute(stmt)
                jobs = res.scalars().all()

                for job in jobs:
                    if stop_event.is_set():
                        break
                    logger.info(f"Worker picking up job {job.id} session {job.session_id} status {job.status}")
                    await execute_job_with_retry(
                        job_id=job.id,
                        session_id=job.session_id,
                        patient_id=job.patient_id,
                        payload_dict=job.payload,
                        db_session_factory=async_session_factory,
                    )

        except Exception as e:
            logger.error(f"Worker poll error: {e}", exc_info=True)

        try:
            await asyncio.wait_for(stop_event.wait(), timeout=POLL_INTERVAL_SEC)
        except asyncio.TimeoutError:
            continue

    logger.info("Worker shutting down — disposing engine")
    try:
        await dispose_engine()
    except Exception:
        pass

if __name__ == "__main__":
    asyncio.run(poll_and_process())
