# Jarvish AI

Production-ready AI-powered educational assistant with chat, knowledge base (RAG),
computer vision (emotion + face recognition), and voice interaction.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React.js (Vite), Tailwind CSS, React Router |
| Backend | FastAPI, SQLAlchemy, JWT, bcrypt |
| Database | PostgreSQL |
| AI Orchestration | LangGraph |
| LLM | OpenAI API (configurable provider) |
| Vector Store | ChromaDB |
| Computer Vision | OpenCV + DeepFace |
| Voice | Whisper (STT) + Google TTS |

## Project Structure

```
jarvish-ai/
├── frontend/          # React + Vite + Tailwind UI
├── backend/           # FastAPI application
├── database/          # SQL init scripts & migrations
├── docs/              # Installation, API, deployment docs
├── docker-compose.yml # Multi-service orchestration
├── .env.example       # Environment template
└── README.md
```

See [docs/folder-structure.md](docs/folder-structure.md) for a full breakdown.

## Quick Start

### Prerequisites

- Docker & Docker Compose **or**
- Node.js 20+, Python 3.11+, PostgreSQL 16

### 1. Clone & configure

```bash
cp .env.example .env
# Edit .env — set SECRET_KEY and OPENAI_API_KEY at minimum
```

### 2. Run with Docker (recommended)

```bash
docker compose up --build
```

- Frontend: http://localhost:5173  
- Backend API: http://localhost:8000  
- API Docs (Swagger): http://localhost:8000/docs  
- PostgreSQL: localhost:5432  
- ChromaDB: localhost:8001  

### 3. Local development (without Docker for apps)

```bash
# Start infra only
docker compose up -d postgres chromadb

# Backend
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

Full steps: [docs/installation.md](docs/installation.md)

## Modules (build order)

| Module | Description | Status |
|--------|-------------|--------|
| 1 | Project foundation (structure, Docker, env, docs) | ✅ Done |
| 2 | Database models & migrations | ✅ Done |
| 3 | Backend auth & core APIs | ✅ Done |
| 4 | AI chat (LangGraph) + knowledge base | ✅ Done |
| 5 | Computer vision + voice | Pending |
| 6 | Frontend (pages, components, themes) | Pending |
| 7 | Integration, polish & remaining docs | Pending |

## Documentation

- [Installation Guide](docs/installation.md)
- [Folder Structure](docs/folder-structure.md)
- [API Documentation](docs/api.md)
- [Database Schema](docs/database.md)
- [AI Chat & Knowledge Base](docs/ai-knowledge.md)
- [Deployment Guide](docs/deployment.md)

## Security

- JWT authentication on protected routes
- bcrypt password hashing
- Input validation via Pydantic
- Secrets loaded from environment variables only

## License

MIT
