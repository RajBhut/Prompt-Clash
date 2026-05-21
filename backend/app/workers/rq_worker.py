"""Simple RQ worker runner for development.

Run with: `python -m app.workers.rq_worker` from the `backend` folder (or use `rq worker`).
"""

from redis import Redis
from rq import Queue
from app.config import get_settings
import os

try:
    from rq.worker import SimpleWorker
except Exception:
    SimpleWorker = None

try:
    from rq import Worker
except Exception:
    Worker = None


def main():
    settings = get_settings()
    redis_conn = Redis(host=settings.REDIS_HOST, port=settings.REDIS_PORT, db=settings.REDIS_DB)

    q = Queue("default", connection=redis_conn)

    if not hasattr(os, "fork") and SimpleWorker is not None:
        worker = SimpleWorker([q], connection=redis_conn, name="prilo-worker")
    else:
        worker_cls = Worker if Worker is not None else SimpleWorker
        worker = worker_cls([q], name="prilo-worker")

    worker.work()


if __name__ == "__main__":
    main()
