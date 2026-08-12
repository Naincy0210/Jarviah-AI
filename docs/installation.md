# Installation Guide

## Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Docker Desktop | Latest | Recommended full stack run |
| Node.js | 20+ | Frontend (local) |
| Python | 3.11+ | Backend (local) |
| PostgreSQL | 16 | If not using Docker for DB |
| Git | Latest | Version control |
| OpenAI API key | — | LLM + embeddings (or configure Azure/Ollama) |

## Option A — Docker Compose (recommended)

1. Copy environment file:

```bash
cp .env.example .env
```

2. Edit `.env` and set at least:

- `SECRET_KEY` — random string ≥ 32 characters  
- `OPENAI_API_KEY` — your API key (if using OpenAI)

3. Start all services:

```bash
docker compose up --build
```

4. Open:

- App: http://localhost:5173  
- API: http://localhost:8000  
- Swagger: http://localhost:8000/docs  

5. Stop:

```bash
docker compose down
```

## Option B — Hybrid (infra in Docker, apps local)

### 1. Start databases

```bash
docker compose up -d postgres chromadb
```

### 2. Backend

```bash
cd backend
python -m venv .venv

# Windows PowerShell
.\.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt

# Ensure root .env exists (DATABASE_URL points to localhost)
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

> Note: Computer vision and Whisper packages are heavy. On first install they may take several minutes and download ML weights at runtime.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## Environment variables

See [`.env.example`](../.env.example) for the full list. Key variables:

| Variable | Description |
|----------|-------------|
| `SECRET_KEY` | JWT signing secret |
| `DATABASE_URL` | PostgreSQL SQLAlchemy URL |
| `LLM_PROVIDER` | `openai`, `azure`, or `ollama` |
| `OPENAI_API_KEY` | Required when `LLM_PROVIDER=openai` |
| `CHROMA_HOST` / `CHROMA_PORT` | Vector database endpoint |
| `VITE_API_BASE_URL` | Frontend → backend URL |

## Verify installation

```bash
curl http://localhost:8000/health
curl http://localhost:8000/
```

Healthy response includes `"database": "connected"`.

### Database migrations

```bash
cd backend
alembic upgrade head

# Optional demo data (demo@jarvish.ai / DemoPass123!)
python scripts/db_setup.py --seed
```

See [docs/database.md](database.md) for schema details.

## Common issues

| Issue | Fix |
|-------|-----|
| Port 5432 in use | Change `POSTGRES_PORT` in `.env` |
| CORS errors | Add frontend origin to `CORS_ORIGINS` |
| Settings validation error | Ensure `.env` exists and `SECRET_KEY` / `DATABASE_URL` are set |
| Chroma healthcheck fails | Ignore first start; retry after volume init |

## Next modules

After Module 1 is confirmed, Module 2 adds SQLAlchemy models for Users, ChatHistory, Attendance, and EmotionLogs.
