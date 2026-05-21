import asyncio
import json
from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from redis.asyncio import Redis
from app.config import get_settings
from app.database import init_db, AsyncSessionLocal
from app.websocket.manager import manager
from app.services.auth_service import decode_access_token
from app.routers import auth, rooms, rounds, submissions, jobs, scores
from app.models.submission import Submission
from app.models.job import Job
from app.services.room_service import get_room_by_code

settings = get_settings()


def _serialize_user(user):
    if not user:
        return None
    return {
        "id": user.id,
        "email": user.email,
        "display_name": user.display_name,
    }


def _serialize_round(round_obj):
    if not round_obj:
        return None
    return {
        "id": round_obj.id,
        "room_id": round_obj.room_id,
        "prompt": round_obj.prompt,
        "status": round_obj.status.value,
        "created_at": round_obj.created_at,
    }


def _serialize_submission(submission):
    return {
        "id": submission.id,
        "round_id": submission.round_id,
        "participant_id": submission.participant_id,
        "prompt_text": submission.prompt_text,
        "created_at": submission.created_at,
        "participant_name": submission.participant.display_name if submission.participant else None,
        "job_id": submission.job.id if submission.job else None,
        "job_status": submission.job.status.value if submission.job else None,
        "job_output": submission.job.output if submission.job else None,
        "job_error": submission.job.error if submission.job else None,
    }


def _serialize_job(job):
    return {
        "id": job.id,
        "submission_id": job.submission_id,
        "status": job.status.value,
        "output": job.output,
        "error": job.error,
        "started_at": job.started_at,
        "completed_at": job.completed_at,
    }


def _serialize_room(room):
    latest_round = room.rounds[-1] if room.rounds else None
    return {
        "id": room.id,
        "code": room.code,
        "host_id": room.host_id,
        "status": room.status.value,
        "created_at": room.created_at,
        "host": _serialize_user(room.host),
        "participants": [_serialize_user(p.user) for p in room.participants],
        "current_round": _serialize_round(latest_round),
    }


async def relay_room_events():
    redis = Redis.from_url(f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}")
    pubsub = redis.pubsub()
    await pubsub.psubscribe("room:*")
    try:
        async for message in pubsub.listen():
            if message.get("type") != "pmessage":
                continue
            channel = message.get("channel")
            data = message.get("data")
            if isinstance(channel, bytes):
                channel = channel.decode()
            if isinstance(data, bytes):
                data = data.decode()
            if not isinstance(channel, str) or not channel.startswith("room:"):
                continue

            room_code = channel.split("room:", 1)[1]
            try:
                payload = json.loads(data)
            except json.JSONDecodeError:
                continue

            await manager.broadcast_to_room(room_code, payload)
    except asyncio.CancelledError:
        pass
    finally:
        await pubsub.close()
        await redis.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """App lifespan: initialize database on startup."""
    await init_db()
    app.state.room_relay_task = asyncio.create_task(relay_room_events())
    yield
    task = getattr(app.state, "room_relay_task", None)
    if task:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass


app = FastAPI(
    title="AI Creative Battle Room",
    description="Real-time platform for AI-powered creative challenges",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(rooms.router)
app.include_router(rounds.router)
app.include_router(submissions.router)
app.include_router(jobs.router)
app.include_router(scores.router)


@app.websocket("/ws/{room_code}")
async def websocket_endpoint(websocket: WebSocket, room_code: str):
    """
    WebSocket endpoint for real-time room updates.
    Clients send a join_room event with their token to authenticate.
    """
    await manager.connect(websocket, room_code)
    try:
        while True:
            data = await websocket.receive_text()
            try:
                message = json.loads(data)
                event_type = message.get("type")

                if event_type == "join_room":
                    token = message.get("token", "")
                    user_id = decode_access_token(token)
                    if user_id:
                        async with AsyncSessionLocal() as db:
                            room = await get_room_by_code(db, room_code)
                            if room:
                                submissions_result = await db.execute(
                                    select(Submission)
                                    .where(Submission.round_id.in_([r.id for r in room.rounds]))
                                    .options(
                                        selectinload(Submission.job),
                                        selectinload(Submission.participant),
                                    )
                                )
                                submissions = submissions_result.scalars().all()

                                jobs = [_serialize_job(submission.job) for submission in submissions if submission.job]

                                await manager.send_personal(
                                    websocket,
                                    {
                                        "type": "room_snapshot",
                                        "payload": {
                                            "room": _serialize_room(room),
                                            "currentRound": _serialize_round(room.rounds[-1] if room.rounds else None),
                                            "participants": [_serialize_user(p.user) for p in room.participants],
                                            "submissions": [_serialize_submission(s) for s in submissions],
                                            "jobs": jobs,
                                        },
                                    },
                                )

                        await manager.send_personal(
                            websocket,
                            {"type": "connected", "payload": {"user_id": user_id}},
                        )
                    else:
                        await manager.send_personal(
                            websocket,
                            {"type": "error", "payload": {"message": "Invalid token"}},
                        )

            except json.JSONDecodeError:
                await manager.send_personal(
                    websocket,
                    {"type": "error", "payload": {"message": "Invalid JSON"}},
                )

    except WebSocketDisconnect:
        manager.disconnect(websocket, room_code)


@app.get("/health")
async def health_check():
    return {"status": "ok", "ai_provider": settings.AI_PROVIDER}
