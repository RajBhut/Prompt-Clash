def run_job_task(job_id: str, prompt: str, room_code: str) -> None:
    """
    RQ task entrypoint — synchronous wrapper that runs the async `run_job`.
    This is executed by a separate RQ worker process.
    """
    import asyncio
    try:
        from app.workers.job_runner import run_job

        print(f"[rq_tasks] starting run_job_task for job_id={job_id}")
        asyncio.run(run_job(job_id, prompt, room_code))
        print(f"[rq_tasks] finished run_job_task for job_id={job_id}")
    except Exception as e:
        import traceback

        print(f"[rq_tasks] run_job_task error for {job_id}: {e}")
        traceback.print_exc()
