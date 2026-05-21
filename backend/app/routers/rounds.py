from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.middleware.auth_middleware import get_current_user
from app.models.user import User
from app.models.room import RoomStatus
from app.models.round import Round, RoundStatus
from app.services import room_service
from app.schemas.round import RoundCreate, RoundUpdate, RoundResponse
from app.websocket.manager import manager
from app.websocket.events import create_event

router = APIRouter(tags=["rounds"])


@router.post(
    "/rooms/{code}/rounds",
    response_model=RoundResponse,
    status_code=status.HTTP_201_CREATED,
)
async def start_round(
    code: str,
    body: RoundCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Start a new round in a room. Host only."""
    room = await room_service.get_room_by_code(db, code)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    if not room_service.is_host(room, current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the host can start a round",
        )

    current_round = await room_service.get_current_round(db, room.id)
    if current_round and current_round.status == RoundStatus.active:
        current_round.status = RoundStatus.complete
        await db.flush()

    new_round = Round(
        room_id=room.id,
        prompt=body.prompt,
        status=RoundStatus.active,
    )
    db.add(new_round)

    if room.status == RoomStatus.waiting:
        room.status = RoomStatus.active
        await db.flush()

    await db.flush()

    round_data = {
        "id": new_round.id,
        "room_id": new_round.room_id,
        "prompt": new_round.prompt,
        "status": new_round.status.value,
        "created_at": new_round.created_at.isoformat(),
    }

    await manager.broadcast_to_room(
        code,
        create_event("round_started", {"round": round_data}),
    )

    return RoundResponse(
        id=new_round.id,
        room_id=new_round.room_id,
        prompt=new_round.prompt,
        status=new_round.status.value,
        created_at=new_round.created_at,
    )


@router.patch(
    "/rooms/{code}/rounds/{round_id}",
    response_model=RoundResponse,
)
async def advance_round(
    code: str,
    round_id: str,
    body: RoundUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Advance round state. Host only."""
    room = await room_service.get_room_by_code(db, code)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    if not room_service.is_host(room, current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the host can advance a round",
        )

    result = await db.execute(
        select(Round).where(Round.id == round_id, Round.room_id == room.id)
    )
    round_obj = result.scalar_one_or_none()
    if not round_obj:
        raise HTTPException(status_code=404, detail="Round not found")

    try:
        round_obj.status = RoundStatus(body.status)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid status: {body.status}")

    await db.flush()

    round_data = {
        "id": round_obj.id,
        "room_id": round_obj.room_id,
        "prompt": round_obj.prompt,
        "status": round_obj.status.value,
        "created_at": round_obj.created_at.isoformat(),
    }

    await manager.broadcast_to_room(
        code,
        create_event("round_advanced", {"round": round_data}),
    )

    return RoundResponse(
        id=round_obj.id,
        room_id=round_obj.room_id,
        prompt=round_obj.prompt,
        status=round_obj.status.value,
        created_at=round_obj.created_at,
    )
