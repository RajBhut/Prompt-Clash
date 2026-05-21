# Prompt Clash — Setup Guide

## Structure

```
Prompt Clash/
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── models/
│   │   ├── routers/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── websocket/
│   │   └── workers/
│   ├── requirements.txt
│   └── seed.py
└── frontend/
    ├── Dockerfile
    ├── src/
    │   ├── App.tsx
    │   ├── main.tsx
    │   ├── pages/
    │   ├── components/
    │   ├── hooks/
    │   ├── store/
    │   ├── lib/
    │   └── types/
    ├── package.json
    └── vite.config.ts
```

---

## Docker (recommended)

Requires Docker Desktop.

**`backend/.env`:**
```env
DATABASE_URL=sqlite+aiosqlite:///./battle.db
SECRET_KEY=change-me-in-production
AI_PROVIDER=mock
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
JOB_TIMEOUT_SECONDS=30
FRONTEND_URL=http://localhost:5173
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_DB=0
```

```bash
docker compose up --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:8000 |
| API Docs | http://localhost:8000/docs |
| Redis | localhost:6379 |

```bash
docker compose up redis          # just Redis, run rest manually
docker compose down              # stop
docker compose down -v           # stop + delete volumes
docker compose logs -f backend   # logs
```

---

## Manual

**Prerequisites:** Python 3.9+, Node 18+, Redis

**Redis:**
```bash
# macOS
brew install redis && brew services start redis

# Ubuntu
sudo apt install redis-server && sudo systemctl start redis

# Windows — easiest: docker compose up redis
```

```bash
redis-cli ping  # should return PONG
```

### Backend

```bash
cd backend
python -m venv venv

# activate
.\venv\Scripts\Activate.ps1   # Windows PowerShell
.\venv\Scripts\activate.bat   # Windows CMD
source venv/bin/activate       # macOS/Linux

pip install -r requirements.txt

# init DB
python -c "import asyncio; from app.database import init_db; asyncio.run(init_db())"

# optional seed
python seed.py

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Worker** (separate terminal — without this, submitted prompts stay `queued` forever):
```bash
cd backend && .\venv\Scripts\Activate.ps1
python -m app.workers.rq_worker
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

---

## 3-terminal cheatsheet

```bash
# Terminal 1 — Backend
cd backend && .\venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Terminal 2 — Worker
cd backend && .\venv\Scripts\Activate.ps1
python -m app.workers.rq_worker

# Terminal 3 — Frontend
cd frontend && npm run dev
```

---

## API reference

### Auth
- `POST /auth/register`
- `POST /auth/login`

### Rooms
- `GET /rooms/{code}`
- `POST /rooms/create`
- `POST /rooms/{code}/join`

### Rounds
- `POST /rounds/{room_code}/start`
- `POST /rounds/{round_id}/submit`

### Submissions
- `GET /submissions/{room_code}`
- `POST /submissions/{submission_id}/generate`

### Scoring
- `POST /scores`

### WebSocket
- `WS /ws/{room_code}`

Full interactive docs at http://localhost:8000/docs.