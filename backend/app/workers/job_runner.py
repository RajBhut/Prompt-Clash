import asyncio
from datetime import datetime, timezone
from sqlalchemy import select
from app.database import AsyncSessionLocal
from app.models.job import Job, JobStatus
from app.workers.ai_provider import get_ai_provider
from app.websocket.events import create_event
from app.websocket.broker import publish_room_event
from app.config import get_settings


async def run_job(job_id: str, prompt: str, room_code: str):
   
    settings = get_settings()
    provider = get_ai_provider()

    async with AsyncSessionLocal() as db:
        try:
            result = await db.execute(select(Job).where(Job.id == job_id))
            job = result.scalar_one_or_none()
            if not job:
                print(f"[job_runner] job not found: {job_id}")
                return

            job.status = JobStatus.running
            job.started_at = datetime.now(timezone.utc)
            await db.commit()

            
            await publish_room_event(
                room_code,
                create_event("job_running", {"job_id": job_id}),
            )

           
            try:
                output = await asyncio.wait_for(
                    provider.generate(prompt),
                    timeout=settings.JOB_TIMEOUT_SECONDS,
                )

              
                job.status = JobStatus.completed
                job.output = output
                job.completed_at = datetime.now(timezone.utc)
                await db.commit()

               
                await publish_room_event(
                    room_code,
                    create_event(
                        "job_completed",
                        {
                            "job_id": job_id,
                            "output": output,
                        },
                    ),
                )

            except asyncio.TimeoutError:
                job.status = JobStatus.timed_out
                job.error = f"Job timed out after {settings.JOB_TIMEOUT_SECONDS} seconds"
                job.completed_at = datetime.now(timezone.utc)
                await db.commit()

                await publish_room_event(
                    room_code,
                    create_event(
                        "job_failed",
                        {
                            "job_id": job_id,
                            "error": job.error,
                        },
                    ),
                )

            except Exception as e:
                job.status = JobStatus.failed
                job.error = str(e)
                job.completed_at = datetime.now(timezone.utc)
                await db.commit()

                await publish_room_event(
                    room_code,
                    create_event(
                        "job_failed",
                        {
                            "job_id": job_id,
                            "error": str(e),
                        },
                    ),
                )

        except Exception as e:
            print(f"[job_runner] Unexpected error for job {job_id}: {e}")
            try:
                result = await db.execute(select(Job).where(Job.id == job_id))
                job = result.scalar_one_or_none()
                if job and job.status not in (JobStatus.completed, JobStatus.failed, JobStatus.timed_out):
                    job.status = JobStatus.failed
                    job.error = f"Unexpected error: {str(e)}"
                    job.completed_at = datetime.now(timezone.utc)
                    await db.commit()
            except Exception:
                pass
