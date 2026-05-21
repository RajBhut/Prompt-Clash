from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.middleware.auth_middleware import get_current_user
from app.models.user import User
from app.models.room import RoomStatus
from app.services import room_service
from app.schemas.room import RoomResponse, RoomDetailResponse, UserBrief
from app.schemas.round import RoundResponse
from app.websocket.manager import manager
from app.websocket.events import create_event

router = APIRouter(prefix="/rooms", tags=["rooms"])


@router.post("", response_model=RoomResponse, status_code=status.HTTP_201_CREATED)
async def create_room(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new room. The current user becomes the host."""
    room = await room_service.create_room(db, current_user.id)
    return RoomResponse(
        id=room.id,
        code=room.code,
        host_id=room.host_id,
        status=room.status.value,
        created_at=room.created_at,
    )


@router.get("/{code}", response_model=RoomDetailResponse)
async def get_room(
    code: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get room details including participants and current round."""
    room = await room_service.get_room_by_code(db, code)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    participants = [
        UserBrief(id=p.user.id, display_name=p.user.display_name, email=p.user.email)
        for p in room.participants
    ]

    current_round = await room_service.get_current_round(db, room.id)
    round_response = None
    if current_round:
        round_response = RoundResponse(
            id=current_round.id,
            room_id=current_round.room_id,
            prompt=current_round.prompt,
            status=current_round.status.value,
            created_at=current_round.created_at,
        )

    return RoomDetailResponse(
        id=room.id,
        code=room.code,
        host_id=room.host_id,
        status=room.status.value,
        created_at=room.created_at,
        host=UserBrief(
            id=room.host.id,
            display_name=room.host.display_name,
            email=room.host.email,
        ),
        participants=participants,
        current_round=round_response,
    )


@router.post("/{code}/join", status_code=status.HTTP_200_OK)
async def join_room(
    code: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Join a room as a participant."""
    room = await room_service.get_room_by_code(db, code)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    if room.status == RoomStatus.closed:
        raise HTTPException(status_code=400, detail="Room is closed")

    if room.host_id == current_user.id:
        raise HTTPException(status_code=400, detail="Host cannot join as participant")

    try:
        await room_service.join_room(db, room, current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    await manager.broadcast_to_room(
        code,
        create_event("participant_joined", {
            "user": {
                "id": current_user.id,
                "display_name": current_user.display_name,
                "email": current_user.email,
            }
        }),
    )

    return {
        "message": "Joined room successfully",
        "room_code": code,
        "user_id": current_user.id,
    }
