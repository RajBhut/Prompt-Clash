import asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.submission import Submission
from app.models.job import Job, JobStatus
from app.database import AsyncSessionLocal
from app.workers.job_runner import run_job
from app.workers.queue import enqueue_run_job
from app.websocket.manager import manager
from app.websocket.events import create_event


async def create_submission_with_job(
    db: AsyncSession,
    round_id: str,
    participant_id: str,
    prompt_text: str,
    room_code: str,
) -> tuple[Submission, Job]:
    """
    Create a submission and its associated job, then enqueue background processing.
    Returns immediately — does NOT block on AI generation.
    """
    submission = Submission(
        round_id=round_id,
        participant_id=participant_id,
        prompt_text=prompt_text,
    )
    db.add(submission)
    await db.flush()

    job = Job(
        submission_id=submission.id,
        status=JobStatus.queued,
    )
    db.add(job)
    await db.flush()

    await manager.broadcast_to_room(
        room_code,
        create_event("job_queued", {"job_id": job.id, "submission_id": submission.id}),
    )

    enqueue_run_job(job.id, prompt_text, room_code)

    return submission, job
