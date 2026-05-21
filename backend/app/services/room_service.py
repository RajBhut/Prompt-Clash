import random
import string
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.models.room import Room, RoomParticipant, RoomStatus
from app.models.round import Round, RoundStatus
from app.models.user import User


def generate_room_code(length: int = 6) -> str:
    """Generate a random alphanumeric room code."""
    return "".join(random.choices(string.ascii_uppercase + string.digits, k=length))


async def create_room(db: AsyncSession, host_id: str) -> Room:
    """Create a new room with a unique code."""
    for _ in range(10):
        code = generate_room_code()
        existing = await db.execute(select(Room).where(Room.code == code))
        if not existing.scalar_one_or_none():
            break
    else:
        raise ValueError("Could not generate unique room code")

    room = Room(code=code, host_id=host_id, status=RoomStatus.waiting)
    db.add(room)
    await db.flush()
    return room


async def get_room_by_code(db: AsyncSession, code: str) -> Room | None:
    """Get a room by its code, including host and participants."""
    result = await db.execute(
        select(Room)
        .where(Room.code == code)
        .options(
            selectinload(Room.host),
            selectinload(Room.participants).selectinload(RoomParticipant.user),
            selectinload(Room.rounds),
        )
    )
    return result.scalar_one_or_none()


async def join_room(db: AsyncSession, room: Room, user_id: str) -> RoomParticipant:
    """Add a participant to a room."""
    result = await db.execute(
        select(RoomParticipant).where(
            RoomParticipant.room_id == room.id,
            RoomParticipant.user_id == user_id,
        )
    )
    existing = result.scalar_one_or_none()
    if existing:
        return existing

    if room.host_id == user_id:
        raise ValueError("Host cannot join as participant")

    participant = RoomParticipant(room_id=room.id, user_id=user_id)
    db.add(participant)
    await db.flush()
    return participant


async def get_current_round(db: AsyncSession, room_id: str) -> Round | None:
    """Get the latest round for a room."""
    result = await db.execute(
        select(Round)
        .where(Round.room_id == room_id)
        .order_by(Round.created_at.desc())
        .limit(1)
    )
    return result.scalar_one_or_none()


def is_participant(room: Room, user_id: str) -> bool:
    """Check if a user is a participant (not host) in the room."""
    return any(p.user_id == user_id for p in room.participants)


def is_host(room: Room, user_id: str) -> bool:
    """Check if a user is the host of the room."""
    return room.host_id == user_id


def is_in_room(room: Room, user_id: str) -> bool:
    """Check if a user is in the room (host or participant)."""
    return is_host(room, user_id) or is_participant(room, user_id)
