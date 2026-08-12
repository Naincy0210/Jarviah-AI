# AI Chat & Knowledge Base

Jarvish AI Module 4 implements a LangGraph tutoring pipeline and a PDF RAG knowledge base.

## LangGraph workflow

```
User Question
    ↓
Planner          — intent + whether knowledge retrieval is needed
    ↓
Memory           — recent turns from PostgreSQL (chat_history)
    ↓
Knowledge Search — ChromaDB vector retrieval (per-user PDFs)
    ↓
LLM              — OpenAI / Azure / Ollama (configurable)
    ↓
Final Response   — persisted as assistant message
```

### Files

| File | Role |
|------|------|
| `backend/app/ai/graph.py` | LangGraph StateGraph |
| `backend/app/ai/memory.py` | PostgreSQL memory loaders |
| `backend/app/ai/knowledge.py` | PDF ingest + Chroma retrieval |
| `backend/app/ai/llm.py` | Provider factory + fallback |
| `backend/app/services/chat_service.py` | Wires graph into `POST /chat` |

### Memory

Conversation memory is stored in `chat_history` and loaded by `session_id` before each LLM call. The last ~12 turns are included in the prompt.

### LLM providers

Set in `.env`:

```env
LLM_PROVIDER=openai          # openai | azure | ollama
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
```

If the API key is missing or the provider fails, Jarvish returns a **deterministic educational fallback** so chat still works.

---

## Knowledge base (RAG)

### Ingestion flow

1. Upload PDF via `POST /knowledge/upload`
2. Extract text (`pypdf`)
3. Split into overlapping chunks (~800 chars, 150 overlap)
4. Embed with the configured embedding model
5. Store vectors + metadata in **ChromaDB** (local persistent directory)

### Retrieval

Before answering, the Knowledge node queries Chroma with a filter on `user_id` so each learner only sees their own documents.

### API

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/knowledge/upload` | Upload PDF |
| `GET` | `/knowledge/documents` | List documents |
| `POST` | `/knowledge/search` | Manual chunk search |
| `DELETE` | `/knowledge/documents/{id}` | Delete document + vectors |

All knowledge routes require JWT auth.

### Storage

- PDFs: `backend/uploads/pdfs/`
- Vectors: `backend/chroma_data/` (or `CHROMA_PERSIST_DIRECTORY`)

---

## Try it

```bash
# Upload a PDF
curl -X POST http://localhost:8000/knowledge/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@notes.pdf"

# Ask a question grounded in your materials
curl -X POST http://localhost:8000/chat \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"message":"Summarize the main ideas from my notes"}'
```

The chat response includes `context_sources` with retrieved chunk snippets and scores.
