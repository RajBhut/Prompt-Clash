from redis import Redis
from rq import Queue
from app.config import get_settings

settings = get_settings()
redis_conn = Redis(host=settings.REDIS_HOST, port=settings.REDIS_PORT, db=settings.REDIS_DB)
queue = Queue("default", connection=redis_conn)


def enqueue_run_job(job_id: str, prompt: str, room_code: str) -> None:
    """Enqueue the job runner task to Redis (RQ).

    We enqueue by import path so the worker process can import and execute it.
    """
    queue.enqueue("app.workers.rq_tasks.run_job_task", job_id, prompt, room_code)
