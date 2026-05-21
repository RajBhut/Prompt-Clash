"""
Seed script: Creates test users, a room, and sample data so reviewers
can immediately run the full flow without manual setup.

Usage:
    cd backend
    python seed.py
"""

import asyncio
import sys
import os

# Add the backend directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import init_db, AsyncSessionLocal
from app.models.user import User
from app.models.room import Room, RoomParticipant, RoomStatus
from app.services.auth_service import hash_password


async def seed():
    await init_db()

    async with AsyncSessionLocal() as db:
        # Create test users
        host = User(
            id="host-001",
            email="host@example.com",
            display_name="BattleHost",
            hashed_password=hash_password("password123"),
        )

        participant1 = User(
            id="player-001",
            email="player1@example.com",
            display_name="CreativePlayer1",
            hashed_password=hash_password("password123"),
        )

        participant2 = User(
            id="player-002",
            email="player2@example.com",
            display_name="CreativePlayer2",
            hashed_password=hash_password("password123"),
        )

        db.add_all([host, participant1, participant2])
        await db.flush()

        # Create a test room
        room = Room(
            id="room-001",
            code="TEST01",
            host_id=host.id,
            status=RoomStatus.waiting,
        )
        db.add(room)
        await db.flush()

        # Add participants
        rp1 = RoomParticipant(room_id=room.id, user_id=participant1.id)
        rp2 = RoomParticipant(room_id=room.id, user_id=participant2.id)
        db.add_all([rp1, rp2])

        await db.commit()

        print("=" * 50)
        print("  Seed data created successfully!")
        print("=" * 50)
        print()
        print("  Test Accounts:")
        print("  -------------------------------------")
        print(f"  Host:        host@example.com / password123")
        print(f"  Player 1:    player1@example.com / password123")
        print(f"  Player 2:    player2@example.com / password123")
        print()
        print(f"  Pre-created Room Code: TEST01")
        print()
        print("  Quick Start:")
        print("  1. Login as host@example.com")
        print("  2. Go to room TEST01")
        print("  3. In another tab, login as player1@example.com")
        print("  4. Join room TEST01")
        print("  5. Host starts a round, player submits a prompt")
        print("=" * 50)


if __name__ == "__main__":
    asyncio.run(seed())
