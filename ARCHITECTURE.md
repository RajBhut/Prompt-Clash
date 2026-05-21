# Prompt Clash  Architecture

## How it works

Four processes:

1. **Frontend** — React + TypeScript SPA on port 5173. REST for actions, one WebSocket per room for live updates.
2. **Backend (FastAPI)** — port 8000. Handles HTTP, manages WebSocket connections, relays worker events from Redis pub/sub.
3. **Worker (RQ)** — separate process. Pulls jobs off Redis queue, runs AI generation. Kept separate so slow AI calls don't block the API server.
4. **Redis** — job queue (RQ) + pub/sub bus (worker → FastAPI → clients).

```
Browser ←→ FastAPI (REST + WebSocket)
                ↓ enqueue
              Redis (queue)
                ↓ dequeue
              RQ Worker → AI provider
                ↓ publish
              Redis (pub/sub)
                ↓ subscribe
              FastAPI → WebSocket → Browser
```

Worker and API server are separate processes. They share a SQLite file and communicate through Redis. Worker writes results to DB, publishes to Redis. FastAPI picks that up and broadcasts to the right room's connections.

---

## Stack

| Layer | Choice |
|---|---|
| Frontend | React 19 + TypeScript, Vite |
| State | Zustand |
| UI | Ant Design + Tailwind |
| Backend | FastAPI (async) |
| ORM | SQLAlchemy 2.0 async |
| DB | SQLite via aiosqlite |
| Queue | Redis + RQ |
| Realtime | FastAPI native WebSockets |
| Cross-process events | Redis pub/sub |
| Auth | JWT HS256 + bcrypt |
| Infra | Docker Compose |

---

## Schema

All PKs are UUID strings. Six tables.

### Users
`id`, `email` (unique), `display_name`, `hashed_password`, `created_at`

### Rooms
`id`, `code` (6-char join code, unique), `host_id → users`, `status` (`waiting → active → closed`), `created_at`

### Room Participants
`id`, `room_id`, `user_id`, `joined_at`

Host is tracked via `rooms.host_id`, not stored in participants. Check both when asking "is this user in the room?".

### Rounds
`id`, `room_id`, `prompt`, `status` (`pending → active → complete`), `created_at`

Starting a new round auto-completes the previous active one.

### Submissions
`id`, `round_id`, `participant_id`, `prompt_text`, `created_at`

### Jobs
`id`, `submission_id` (unique, 1:1), `status` (`queued → running → completed/failed/timed_out`), `output`, `error`, `started_at`, `completed_at`

### Scores
`id`, `submission_id`, `scored_by → users`, `value` (int), `eliminated` (bool), `note`

```
User ──< RoomParticipant >── Room
Room ──< Round ──< Submission ──< Score
                   Submission ── Job (1:1)
```

---

## Realtime

Single WebSocket per client per room.

### Connection flow
1. Client opens `ws://localhost:8000/ws/{room_code}`
2. Client sends `join_room` with JWT
3. Server sends `room_snapshot` — full state: room, participants, round, submissions, jobs, scores
4. All subsequent REST actions and worker events broadcast to the room

### Events

| Event | Trigger | Payload |
|---|---|---|
| `room_snapshot` | `join_room` | Full room state |
| `participant_joined` | REST join | `{ user }` |
| `round_started` | Host REST | `{ round }` |
| `round_advanced` | Host REST | `{ round }` |
| `submission_added` | REST submit | `{ submission }` |
| `job_queued` | Job created | `{ job_id, submission_id }` |
| `job_running` | Worker picks up | `{ job_id }` |
| `job_completed` | Worker success | `{ job_id, output }` |
| `job_failed` | Worker error/timeout | `{ job_id, error }` |
| `score_updated` | Host REST | `{ submission_id, score }` |

### Two event paths

**Same process (REST actions):** FastAPI handler calls `manager.broadcast_to_room()` directly.

**Cross-process (Worker):** Worker publishes to Redis channel `room:{room_code}`. A background task in FastAPI (`relay_room_events`) subscribes via `psubscribe room:*`, extracts the room code, and broadcasts to connections.

### Frontend
`useWebSocket` hook manages the connection. `room_snapshot` hydrates the full Zustand store. Other events call `applyEvent()` for targeted updates. Room state cached in `sessionStorage` to avoid blank screen on reconnect. Drops reconnect after 1s, re-sends `join_room`, gets fresh snapshot.

---

## Job lifecycle

1. `create_submission_with_job()` creates `Submission` + `Job` (status=`queued`) in one transaction
2. `job_queued` broadcast in-process
3. Job enqueued to RQ `default` queue
4. Worker calls `run_job_task(job_id, prompt, room_code)` — sync wrapper around `asyncio.run(run_job(...))`
5. Job status → `running`, committed, `job_running` published via Redis
6. AI called with `asyncio.wait_for()`, timeout = `JOB_TIMEOUT_SECONDS` (default 30s)
7. Success → `completed` + output saved + `job_completed` published. Timeout → `timed_out`. Exception → `failed`.
8. Redis relay in FastAPI picks up event, broadcasts to room, Zustand updates the submission card

On Windows (no `os.fork`), uses RQ `SimpleWorker` — serial job processing. Linux/Mac uses standard forking worker.

---

## Scoring

Manual, host-only.

- Host POSTs to `/submissions/{submission_id}/score` with `value`, `eliminated`, `note`
- Only host can score (`room.host_id == current_user.id`)
- Scoring same submission again does an upsert
- `score_updated` broadcast to all clients

No automatic scoring, no leaderboard, no winner declaration.

---

## Failure handling

**Job failures — three layers:**
1. Provider exception → `failed`, error saved, `job_failed` published
2. Timeout → `timed_out`, descriptive message saved
3. Outer catch for unexpected crashes — tries to mark `failed`, logs to stderr if that also fails

Mock provider fails ~10% of the time intentionally (simulates real flakiness).

**WebSocket:** Failed `send_json` silently removes the connection. Frontend auto-reconnects after 1s.

**DB sessions:** `get_db` rolls back on exception, commits on success.

**Not handled:**
- No job retries
- No dead letter queue
- No worker health monitoring
- No graceful degradation if Redis goes down

---

## Tradeoffs

**SQLite over Postgres** — zero setup, good enough for local/demo. Single-writer limitation would matter in prod. Swap via `DATABASE_URL`.

**RQ over Celery** — simpler, fewer moving parts. No retries/rate limiting/task chains needed.

**Redis pub/sub over polling** — instant delivery, but adds Redis as a hard dep for the API server too.

**sessionStorage over URL state** — instant refresh, but new tab = no cache, must rejoin.

**No Alembic** — `create_all()` on startup. Faster during active schema churn. Add migrations when schema stabilizes.

**SimpleWorker on Windows** — serial jobs, fine for demo.

**No refresh tokens** — 24h expiry, API calls fail after. Good enough for demo.

---

## Known limitations

- No duplicate submission prevention at DB level
- No rate limiting
- SQLite single-writer contention under concurrent load
- No room cleanup / TTL
- WebSocket accepted before auth — unauthenticated clients can hold connections open
- Worker has no auto-restart
- No HTTPS
- No structured logging — just `print()`

---

## Setup

**Docker:**
```bash
docker compose up --build
```
Opens on http://localhost:5173.

**Manual (3 terminals):**

```bash
# Terminal 1 — Backend
cd backend && python -m venv venv && .\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Terminal 2 — Worker
cd backend && .\venv\Scripts\Activate.ps1
python -m app.workers.rq_worker

# Terminal 3 — Frontend
cd frontend && npm install && npm run dev
```

Redis must be running first. On Windows: `docker compose up redis`, then run the rest manually.

Env vars go in `backend/.env` — see `SETUP_GUIDE.md`.