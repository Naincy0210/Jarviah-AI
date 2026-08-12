# Folder Structure Explanation

```
jarvish-ai/
├── backend/                     # FastAPI application
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/          # Route modules (auth, chat, emotion, …)
│   │   ├── ai/                  # LangGraph workflow & LLM providers
│   │   ├── core/                # Config, security, database session
│   │   ├── cv/                  # OpenCV + DeepFace
│   │   ├── models/              # SQLAlchemy ORM models
│   │   ├── schemas/             # Pydantic request/response schemas
│   │   ├── services/            # Business logic layer
│   │   ├── voice/               # Whisper STT + Google TTS
│   │   └── main.py              # FastAPI entry point
│   ├── uploads/                 # Runtime: PDFs, face images
│   ├── chroma_data/             # Optional local Chroma persist
│   ├── Dockerfile
│   └── requirements.txt
│
├── frontend/                    # React (Vite) + Tailwind
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   ├── chat/
│   │   │   ├── common/
│   │   │   ├── dashboard/
│   │   │   ├── layout/          # AppShell, Navbar, Sidebar
│   │   │   └── vision/          # Webcam, emotion indicator
│   │   ├── context/             # Theme (and later Auth)
│   │   ├── hooks/
│   │   ├── pages/               # Route-level screens
│   │   ├── services/            # Axios API client
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
│
├── database/
│   ├── init.sql                 # Postgres bootstrap (extensions)
│   └── migrations/              # Alembic migration docs (see backend/alembic/)
│
├── docs/
│   ├── installation.md
│   ├── folder-structure.md
│   ├── api.md
│   └── deployment.md
│
├── docker-compose.yml           # postgres, chromadb, backend, frontend
├── .env.example
├── .gitignore
└── README.md
```

## Responsibility split

| Area | Owns |
|------|------|
| `frontend/` | UI, routing, theme, API consumption |
| `backend/app/core` | Cross-cutting config, JWT, DB session |
| `backend/app/api` | HTTP endpoints only — thin controllers |
| `backend/app/services` | Domain logic |
| `backend/app/ai` | LangGraph graph, planner, RAG retrieval |
| `backend/app/cv` | Face detect/recognize + emotion |
| `backend/app/voice` | Speech ↔ text pipeline |
| `database/` | SQL bootstrap & migrations history |

## Module ownership map

| Module | Primary folders touched |
|--------|-------------------------|
| 1 Foundation | Root, docker, docs, core scaffolding, UI shell |
| 2 Database | `backend/app/models`, `database/migrations` |
| 3 Auth APIs | `backend/app/api/routes`, `schemas`, `services` |
| 4 AI + RAG | `backend/app/ai`, knowledge services / API |
| 5 CV + Voice | `backend/app/cv`, `backend/app/voice` |
| 6 Frontend | Full pages & reusable components |
| 7 Polish | Docs, integration, production hardening |
