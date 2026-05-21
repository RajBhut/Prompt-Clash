from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.database import get_db
from app.middleware.auth_middleware import get_current_user
from app.models.user import User
from app.models.round import Round, RoundStatus
from app.models.room import Room
from app.models.submission import Submission
from app.services import room_service
from app.services.generation_service import create_submission_with_job
from app.schemas.submission import SubmissionCreate, SubmissionResponse, SubmissionWithJobResponse
from app.websocket.manager import manager
from app.websocket.events import create_event

router = APIRouter(tags=["submissions"])


@router.post(
    "/rounds/{round_id}/submissions",
    response_model=SubmissionWithJobResponse,
    status_code=status.HTTP_201_CREATED,
)
async def submit_prompt(
    round_id: str,
    body: SubmissionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Submit a prompt. Participant only — creates an async generation job."""
    result = await db.execute(
        select(Round).where(Round.id == round_id).options(selectinload(Round.room))
    )
    round_obj = result.scalar_one_or_none()
    if not round_obj:
        raise HTTPException(status_code=404, detail="Round not found")

    if round_obj.status != RoundStatus.active:
        raise HTTPException(status_code=400, detail="Round is not active")

    room = await room_service.get_room_by_code(db, round_obj.room.code)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    if room_service.is_host(room, current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Host cannot submit prompts",
        )

    if not room_service.is_participant(room, current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a participant in this room",
        )

    submission, job = await create_submission_with_job(
        db=db,
        round_id=round_id,
        participant_id=current_user.id,
        prompt_text=body.prompt_text,
        room_code=room.code,
    )

    await manager.broadcast_to_room(
        room.code,
        create_event("submission_added", {
            "submission": {
                "id": submission.id,
                "round_id": submission.round_id,
                "participant_id": submission.participant_id,
                "participant_name": current_user.display_name,
                "prompt_text": submission.prompt_text,
                "created_at": submission.created_at.isoformat(),
                "job_id": job.id,
                "job_status": job.status.value,
            }
        }),
    )

    return SubmissionWithJobResponse(
        submission=SubmissionResponse(
            id=submission.id,
            round_id=submission.round_id,
            participant_id=submission.participant_id,
            prompt_text=submission.prompt_text,
            created_at=submission.created_at,
            participant_name=current_user.display_name,
            job_id=job.id,
            job_status=job.status.value,
        ),
        job_id=job.id,
    )


@router.get(
    "/rounds/{round_id}/submissions",
    response_model=list[SubmissionResponse],
)
async def list_submissions(
    round_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all submissions for a round."""
    result = await db.execute(
        select(Submission)
        .where(Submission.round_id == round_id)
        .options(
            selectinload(Submission.participant),
            selectinload(Submission.job),
            selectinload(Submission.scores),
        )
        .order_by(Submission.created_at)
    )
    submissions = result.scalars().all()

    return [
        SubmissionResponse(
            id=s.id,
            round_id=s.round_id,
            participant_id=s.participant_id,
            prompt_text=s.prompt_text,
            created_at=s.created_at,
            participant_name=s.participant.display_name if s.participant else None,
            job_id=s.job.id if s.job else None,
            job_status=s.job.status.value if s.job else None,
            job_output=s.job.output if s.job else None,
            job_error=s.job.error if s.job else None,
        )
        for s in submissions
    ]
