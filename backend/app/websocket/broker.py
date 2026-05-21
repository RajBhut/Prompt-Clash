import json
from redis.asyncio import Redis
from app.config import get_settings


def _redis_url() -> str:
    settings = get_settings()
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"


async def publish_room_event(room_code: str, message: dict) -> None:
    redis = Redis.from_url(_redis_url())
    try:
        await redis.publish(f"room:{room_code}", json.dumps(message, default=str))
    finally:
        await redis.close()
