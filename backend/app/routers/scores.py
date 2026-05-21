from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.database import get_db
from app.middleware.auth_middleware import get_current_user
from app.models.user import User
from app.models.submission import Submission
from app.models.room import Room
from app.models.round import Round
from app.services import room_service
from app.services.scoring_service import score_submission
from app.schemas.job import ScoreCreate, ScoreResponse
from app.websocket.manager import manager
from app.websocket.events import create_event

router = APIRouter(tags=["scores"])


@router.post(
    "/submissions/{submission_id}/score",
    response_model=ScoreResponse,
    status_code=status.HTTP_201_CREATED,
)
async def score_or_eliminate(
    submission_id: str,
    body: ScoreCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Score or eliminate a submission. Host only."""
    result = await db.execute(
        select(Submission)
        .where(Submission.id == submission_id)
        .options(selectinload(Submission.round).selectinload(Round.room))
    )
    submission = result.scalar_one_or_none()
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")

    room = submission.round.room
    full_room = await room_service.get_room_by_code(db, room.code)
    if not full_room:
        raise HTTPException(status_code=404, detail="Room not found")

    if not room_service.is_host(full_room, current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the host can score submissions",
        )

    score = await score_submission(
        db=db,
        submission_id=submission_id,
        scored_by=current_user.id,
        value=body.value,
        eliminated=body.eliminated,
        note=body.note,
    )

    await manager.broadcast_to_room(
        room.code,
        create_event("score_updated", {
            "submission_id": submission_id,
            "score": {
                "id": score.id,
                "submission_id": score.submission_id,
                "scored_by": score.scored_by,
                "value": score.value,
                "eliminated": score.eliminated,
                "note": score.note,
            }
        }),
    )

    return ScoreResponse(
        id=score.id,
        submission_id=score.submission_id,
        scored_by=score.scored_by,
        value=score.value,
        eliminated=score.eliminated,
        note=score.note,
    )
