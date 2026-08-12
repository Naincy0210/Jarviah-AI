# Deployment Guide

## Overview

Jarvish AI is designed to run as four containers:

1. **PostgreSQL** — relational data (users, chat, attendance, emotions)  
2. **ChromaDB** — vector embeddings for RAG  
3. **Backend** — FastAPI (Uvicorn)  
4. **Frontend** — Vite (dev) or Nginx-served static build (prod)

## Local / staging with Docker Compose

```bash
cp .env.example .env
# Set strong SECRET_KEY, DB password, OPENAI_API_KEY
docker compose up --build -d
```

Check:

```bash
docker compose ps
curl http://localhost:8000/health
```

## Production checklist

1. **Secrets**  
   - Generate a long random `SECRET_KEY`  
   - Never commit `.env`  
   - Use a secrets manager or CI/CD secret store  

2. **Database**  
   - Use managed PostgreSQL when possible  
   - Enable automated backups  
   - Run Alembic migrations (Module 2+) before traffic  

3. **Frontend production image**  
   Use the `production` stage in `frontend/Dockerfile`:

   ```bash
   docker build -f frontend/Dockerfile --target production \
     --build-arg VITE_API_BASE_URL=https://api.yourdomain.com \
     -t jarvish-frontend:prod ./frontend
   ```

4. **Backend**  
   - Run without `--reload`  
   - Put Uvicorn behind a reverse proxy (Nginx / Traefik / Caddy)  
   - Enable HTTPS at the proxy  

5. **CORS**  
   Set `CORS_ORIGINS` to your exact frontend origin(s).

6. **GPU (optional)**  
   Whisper / DeepFace benefit from GPU. Mount NVIDIA runtime or run CV/voice on a dedicated worker if scale requires it.

7. **Health checks**  
   Point orchestrator probes at `/health`.

## Environment matrix

| Variable | Dev | Prod |
|----------|-----|------|
| `APP_ENV` | `development` | `production` |
| `DEBUG` | `true` | `false` |
| `DATABASE_URL` | local / compose service | managed DB URL |
| `LLM_PROVIDER` | `openai` / `ollama` | `openai` or `azure` |

## Reverse proxy sketch (Nginx)

```nginx
server {
    listen 443 ssl;
    server_name app.yourdomain.com;
    # ssl_certificate …;

    location / {
        proxy_pass http://frontend:80;
    }
}

server {
    listen 443 ssl;
    server_name api.yourdomain.com;
    # ssl_certificate …;

    location / {
        proxy_pass http://backend:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 25m;
    }
}
```

## Scaling notes

- Stateless API workers can scale horizontally; share PostgreSQL + Chroma.  
- Face and Whisper inference are CPU/GPU heavy — consider a separate async worker queue for production load.  
- ChromaDB persistence volume must be durable across restarts.

---

*Expanded hardening steps land in Module 7.*
