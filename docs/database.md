# Database Schema — Jarvish AI

PostgreSQL stores relational data. Vector embeddings live in ChromaDB (Module 4).

## Entity Relationship

```mermaid
erDiagram
    USERS ||--o{ CHAT_HISTORY : has
    USERS ||--o{ ATTENDANCE : has
    USERS ||--o{ EMOTION_LOGS : has

    USERS {
        uuid id PK
        string email UK
        string hashed_password
        string full_name
        boolean is_active
        boolean is_verified
        jsonb preferences
        timestamptz created_at
        timestamptz updated_at
    }

    CHAT_HISTORY {
        uuid id PK
        uuid user_id FK
        uuid session_id
        enum role
        text message
        string model_used
        int tokens_used
        jsonb context_sources
        timestamptz created_at
    }

    ATTENDANCE {
        uuid id PK
        uuid user_id FK
        date attendance_date
        timestamptz check_in_time
        timestamptz check_out_time
        enum status
        enum source
        timestamptz created_at
    }

    EMOTION_LOGS {
        uuid id PK
        uuid user_id FK
        uuid session_id
        enum emotion
        float confidence
        enum source
        jsonb raw_scores
        timestamptz detected_at
    }
```

## Tables

### `users`

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID | Primary key |
| `email` | VARCHAR(255) | Unique, indexed |
| `hashed_password` | VARCHAR(255) | bcrypt hash |
| `full_name` | VARCHAR(150) | Display name |
| `is_active` | BOOLEAN | Account enabled |
| `is_verified` | BOOLEAN | Email verified |
| `avatar_url` | VARCHAR(512) | Optional profile image |
| `face_image_path` | VARCHAR(512) | Face enrollment image |
| `preferences` | JSONB | UI / feature prefs |
| `reset_token` | VARCHAR(255) | Forgot-password token |
| `last_login_at` | TIMESTAMPTZ | Last successful login |

**Relationships:** one user → many chat messages, attendance rows, emotion logs.

### `chat_history`

Stores every user/assistant turn. `session_id` groups messages into conversations for the chat UI and LangGraph memory (Module 4).

| Column | Type | Notes |
|--------|------|-------|
| `role` | ENUM | `user`, `assistant`, `system` |
| `message` | TEXT | Message body |
| `context_sources` | JSONB | RAG citations |
| `tokens_used` | INT | LLM usage tracking |

### `attendance`

One row per user per calendar day (`UNIQUE user_id + attendance_date`).

| Column | Type | Notes |
|--------|------|-------|
| `status` | ENUM | `present`, `absent`, `late`, `excused` |
| `source` | ENUM | `manual`, `face_recognition`, `system` |
| `check_in_time` / `check_out_time` | TIMESTAMPTZ | Session duration |

### `emotion_logs`

DeepFace / webcam emotion snapshots for dashboard analytics.

| Column | Type | Notes |
|--------|------|-------|
| `emotion` | ENUM | `happy`, `neutral`, `sad`, `angry`, `surprised` |
| `confidence` | FLOAT | 0.0 – 1.0 |
| `raw_scores` | JSONB | Full model output |

## Migrations

Migrations live in `backend/alembic/versions/`.

```bash
cd backend

# Apply all migrations
alembic upgrade head

# Or use the helper script
python scripts/db_setup.py

# Seed demo user + sample data
python scripts/db_setup.py --seed
```

### Initial migration

`0001_initial_schema.py` creates all four tables, indexes, foreign keys, and PostgreSQL extensions.

## ORM location

| Model | File |
|-------|------|
| `User` | `backend/app/models/user.py` |
| `ChatHistory` | `backend/app/models/chat_history.py` |
| `Attendance` | `backend/app/models/attendance.py` |
| `EmotionLog` | `backend/app/models/emotion_log.py` |

Import via:

```python
from app.models import User, ChatHistory, Attendance, EmotionLog
```

## Startup behavior

On backend startup, if PostgreSQL is reachable, `init_db()` ensures tables exist via SQLAlchemy metadata. **Production deployments should rely on Alembic** (`alembic upgrade head`), which Docker Compose runs automatically before Uvicorn.
