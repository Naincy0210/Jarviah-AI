# API Documentation

Base URL (local): `http://localhost:8000`

Interactive docs:

- Swagger UI: http://localhost:8000/docs  
- ReDoc: http://localhost:8000/redoc  

## Authentication

Protected routes require:

```http
Authorization: Bearer <access_token>
```

Obtain a token via `POST /login`. Tokens are HS256 JWTs signed with `SECRET_KEY`. Each token includes a unique `jti` claim; `POST /logout` revokes it server-side.

Default expiry: `ACCESS_TOKEN_EXPIRE_MINUTES` (60 minutes).

---

## Auth & Profile

### `POST /register`

Create a new user account.

**Body (JSON):**

```json
{
  "email": "student@school.edu",
  "password": "SecurePass123",
  "full_name": "Alex Morgan"
}
```

**Password rules:** min 8 chars, at least one letter and one digit.

**Response `201`:** `UserResponse` (no password fields).

**Errors:** `409` if email already exists.

---

### `POST /login`

Authenticate and receive a JWT.

**Body (JSON):**

```json
{
  "email": "student@school.edu",
  "password": "SecurePass123"
}
```

**Response `200`:**

```json
{
  "access_token": "eyJ...",
  "token_type": "bearer",
  "expires_in": 3600
}
```

**Errors:** `401` incorrect credentials, `403` inactive account.

---

### `POST /logout`

Revoke the current access token. **Requires auth.**

**Response `200`:**

```json
{
  "message": "Logged out successfully"
}
```

---

### `GET /profile`

Return the authenticated user's profile. **Requires auth.**

**Response `200`:** `UserResponse`

---

## Chat

### `POST /chat`

Send a message and receive a tutor reply. **Requires auth.**

Persists both user and assistant messages to `chat_history`. LangGraph orchestration lands in Module 4; Module 3 returns an interim educational response.

**Body (JSON):**

```json
{
  "message": "Explain photosynthesis simply.",
  "session_id": "optional-uuid-to-continue-a-thread"
}
```

**Response `200`:**

```json
{
  "session_id": "uuid",
  "user_message_id": "uuid",
  "assistant_message_id": "uuid",
  "reply": "…",
  "model_used": "jarvish-interim",
  "tokens_used": 42,
  "context_sources": []
}
```

---

### `GET /chat-history`

Paginated chat history for the current user. **Requires auth.**

**Query params:**

| Param | Default | Description |
|-------|---------|-------------|
| `page` | 1 | Page number |
| `page_size` | 50 | Items per page (max 100) |
| `session_id` | — | Filter by conversation thread |

**Response `200`:**

```json
{
  "total": 120,
  "page": 1,
  "page_size": 50,
  "items": [
    {
      "id": "uuid",
      "session_id": "uuid",
      "role": "user",
      "message": "Hello",
      "created_at": "2025-07-15T10:00:00Z"
    }
  ]
}
```

---

## Computer Vision

### `POST /emotion`

Detect emotion from an uploaded image frame. **Requires auth.**

**Content-Type:** `multipart/form-data`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `file` | file | Yes | JPEG/PNG image |
| `session_id` | UUID | No | Link to chat session |
| `source` | string | No | `webcam`, `upload`, or `face_recognition` |

**Response `200`:**

```json
{
  "id": "uuid",
  "emotion": "happy",
  "confidence": 0.87,
  "source": "webcam",
  "session_id": null,
  "raw_scores": { "happy": 87.0, "neutral": 8.0 },
  "face_detected": true,
  "detected_at": "2025-07-15T10:00:00Z"
}
```

Supported emotions: `happy`, `neutral`, `sad`, `angry`, `surprised`.

---

### `POST /face-recognition`

Recognize or enroll a face for the authenticated user. **Requires auth.**

**Content-Type:** `multipart/form-data`

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `file` | file | — | JPEG/PNG face image |
| `enroll` | bool | `false` | Save as reference face |
| `replace_existing` | bool | `true` | Overwrite prior enrollment |

**Response `200`:**

```json
{
  "recognized": true,
  "user_id": "uuid",
  "matched_user_email": "student@school.edu",
  "confidence": 0.92,
  "face_detected": true,
  "enrolled": true,
  "image_path": "./uploads/faces/enroll_....jpg",
  "message": "Face matched successfully."
}
```

---

## System

### `GET /`

Welcome payload.

### `GET /health`

Liveness / readiness probe. Returns `503` when PostgreSQL is unreachable.

---

## Example flow (curl)

```bash
# Register
curl -X POST http://localhost:8000/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@jarvish.ai","password":"Test1234!","full_name":"Test User"}'

# Login
TOKEN=$(curl -s -X POST http://localhost:8000/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@jarvish.ai","password":"Test1234!"}' | jq -r .access_token)

# Profile
curl http://localhost:8000/profile -H "Authorization: Bearer $TOKEN"

# Chat
curl -X POST http://localhost:8000/chat \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"message":"What is gravity?"}'

# Chat history
curl "http://localhost:8000/chat-history?page=1" \
  -H "Authorization: Bearer $TOKEN"

# Logout
curl -X POST http://localhost:8000/logout \
  -H "Authorization: Bearer $TOKEN"
```

---

## Knowledge Base (Module 4)

### `POST /knowledge/upload`

Upload a PDF into the authenticated user's RAG knowledge base.

**Content-Type:** `multipart/form-data`

| Field | Type | Required |
|-------|------|----------|
| `file` | PDF file | Yes |

**Response `201`:**

```json
{
  "document_id": "uuid",
  "filename": "notes.pdf",
  "chunks": 42,
  "characters": 28000,
  "path": "./uploads/pdfs/...",
  "message": "PDF ingested into knowledge base successfully"
}
```

---

### `GET /knowledge/documents`

List uploaded documents for the current user. **Requires auth.**

---

### `POST /knowledge/search`

Search knowledge chunks without sending a full chat turn. **Requires auth.**

```json
{ "query": "photosynthesis", "top_k": 4 }
```

---

### `DELETE /knowledge/documents/{document_id}`

Remove a document and its vectors. **Requires auth.**

---

## Chat (Module 4 update)

`POST /chat` now runs the LangGraph pipeline:

**Planner → Memory (PostgreSQL) → Knowledge Search (ChromaDB) → LLM → Final Response**

`context_sources` in the response lists retrieved PDF chunks used to ground the answer.

See [ai-knowledge.md](ai-knowledge.md) for architecture details.

---

*Voice and advanced CV endpoints are expanded in Module 5.*
