# TableFix — Deployment Guide

Hybrid deployment: **Vercel** (frontend) + **Railway** (API, Celery, Postgres, Redis).

## Prerequisites

- GitHub repository connected to Railway and Vercel
- [Railway CLI](https://docs.railway.com/guides/cli) (optional): `npm i -g @railway/cli`
- [Vercel CLI](https://vercel.com/docs/cli) (optional): `npm i -g vercel`

## 1. Local production-like stack

```bash
docker compose up -d --build
curl http://localhost:8001/health   # {"status":"ok"}
```

API: `http://localhost:8001` · Postgres: `localhost:5433` · Redis: `6379`

Run migrations locally:

```bash
cd backend && alembic upgrade head
```

## 2. Railway (backend)

Create one Railway project and add these services:

| Service | Type | Config |
|---------|------|--------|
| `postgres` | PostgreSQL plugin | — |
| `redis` | Redis plugin | — |
| `api` | GitHub repo | Root: `backend/`, Dockerfile, port `$PORT` |
| `celery-worker` | Same repo | Root: `backend/`, start: `celery -A app.workers.celery_app worker --loglevel=info` |
| Volume | Mount on `api` + `celery-worker` | Path: `/app/uploads` |

### API environment variables

Copy from [`backend/.env.example`](backend/.env.example). Key production values:

```
DATABASE_URL=postgresql+asyncpg://...   # from Railway Postgres (use asyncpg driver)
REDIS_URL=redis://...                   # from Railway Redis
SECRET_KEY=<random 32+ chars>
CORS_ORIGINS=https://your-app.vercel.app
UPLOAD_DIR=uploads
FRONTEND_URL=https://your-app.vercel.app
GOOGLE_REDIRECT_URI=https://<api-host>/api/v1/gmail/callback
```

Reference templates: [`deploy/railway.env.example`](deploy/railway.env.example), [`deploy/vercel.env.example`](deploy/vercel.env.example)

### Run migrations (once)

```bash
railway link
railway run --service api alembic upgrade head
# or: ./scripts/migrate.sh via Railway shell
```

### Public API URL

Railway → `api` service → Settings → Generate Domain.  
Use this URL as `NEXT_PUBLIC_API_URL` on Vercel.

## Security

Never commit secrets. Generated values live in `deploy/secrets/.env.production` (gitignored, mode 600).

```bash
./scripts/generate-secrets.sh https://your-app.vercel.app   # once — creates local secrets file
./scripts/push-vercel-env.sh                                # after NEXT_PUBLIC_API_URL is set
```

## 3. Vercel (frontend)

1. Import repo at [vercel.com/new](https://vercel.com/new)
2. **Root Directory:** `frontend` (or use root [`vercel.json`](vercel.json))
3. `AUTH_SECRET` — set via `./scripts/push-vercel-env.sh` (encrypted on Vercel)
4. `NEXT_PUBLIC_API_URL` — set after Railway API domain is ready

**Production URL:** see Vercel dashboard (do not commit deployment URLs with tokens).

```bash
cd frontend && npx vercel deploy --prod
```

After Railway API is ready:

```bash
# Edit deploy/secrets/.env.production → NEXT_PUBLIC_API_URL=https://your-api.up.railway.app
./scripts/push-vercel-env.sh
```

## 4. Post-deploy

1. Add Vercel URL to Railway `CORS_ORIGINS`
2. In Google Cloud Console, add production `GOOGLE_REDIRECT_URI` for Gmail OAuth
3. Smoke test: login → upload xlsx → wait for `completed` → download

## Architecture

```
User → Vercel (Next.js) → Railway API (FastAPI)
                              ↓
                    Redis ← Celery worker
                              ↓
                         PostgreSQL
                         uploads volume
```
