# Prompt Clash

Minimal real-time AI battle room. Host creates a room, participants join with a code, submit prompts as async jobs, and everything updates live over WebSocket.

## Features

- Auth + persistent session
- Create / join rooms
- Host-only round controls + scoring/elimination
- Async job processing (`queued → running → completed/failed/timed_out`)
- Live updates via WebSocket, state persists across refresh

## Stack

React + TypeScript + Zustand · FastAPI + SQLAlchemy · SQLite · Redis + RQ · WebSockets

AI provider: mock by default, OpenAI available.

## Data model

`User` · `Room` · `Round` · `Submission` · `Job` · `Score`

## Setup

```bash
docker compose up --build
```

For manual setup and env vars see [SETUP_GUIDE.md](SETUP_GUIDE.md). For architecture see [ARCHITECTURE.md](ARCHITECTURE.md).

## Limitations

- Single room flow, no multi-room dashboard
- No OAuth, payments, moderation, or tournament modes
- SQLite only — not production scale