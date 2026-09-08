#!/usr/bin/env sh
# Full Railway backend deploy. Requires: railway login
# Secrets: deploy/secrets/.env.production (from generate-secrets.sh)
set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SECRETS="$ROOT/deploy/secrets/.env.production"
BACKEND="$ROOT/backend"

if ! railway whoami >/dev/null 2>&1; then
  echo "Run: railway login"
  exit 1
fi

if [ ! -f "$SECRETS" ]; then
  echo "Run: ./scripts/generate-secrets.sh [https://your-app.vercel.app]"
  exit 1
fi

# shellcheck disable=SC1090
. "$SECRETS"

if [ -z "$FRONTEND_URL" ] || [ -z "$CORS_ORIGINS" ]; then
  echo "FRONTEND_URL and CORS_ORIGINS must be set in deploy/secrets/.env.production"
  echo "Use your Vercel production URL, e.g.:"
  echo "  ./scripts/generate-secrets.sh https://your-app.vercel.app"
  echo "Or edit deploy/secrets/.env.production manually."
  exit 1
fi

echo "==> Initializing Railway project (if needed)"
cd "$BACKEND"
if [ ! -f .railway/config.json ] 2>/dev/null && [ ! -f "$ROOT/.railway/config.json" ] 2>/dev/null; then
  railway init --name tablefix 2>/dev/null || railway init
fi

echo "==> Add Postgres and Redis from Railway dashboard if not present:"
echo "    railway add --database postgres"
echo "    railway add --database redis"
echo ""
echo "==> Link DATABASE_URL and REDIS_URL from Railway plugins, then re-run."
echo "    Or set them in deploy/secrets/.env.production"

if [ -z "$DATABASE_URL" ] || [ -z "$REDIS_URL" ]; then
  echo ""
  echo "DATABASE_URL or REDIS_URL empty in secrets file. Fetch from Railway:"
  echo "  railway variables --json  (copy DATABASE_URL, REDIS_URL into deploy/secrets/.env.production)"
  exit 1
fi

echo "==> Setting Railway variables (values not shown)"
railway variables set \
  "DATABASE_URL=${DATABASE_URL}" \
  "REDIS_URL=${REDIS_URL}" \
  "SECRET_KEY=${SECRET_KEY}" \
  "CORS_ORIGINS=${CORS_ORIGINS}" \
  "FRONTEND_URL=${FRONTEND_URL}" \
  "UPLOAD_DIR=uploads" \
  "MAX_UPLOAD_SIZE_MB=10" \
  --skip-deploys 2>/dev/null || true

if [ -n "$GOOGLE_CLIENT_ID" ]; then
  railway variables set \
    "GOOGLE_CLIENT_ID=${GOOGLE_CLIENT_ID}" \
    "GOOGLE_CLIENT_SECRET=${GOOGLE_CLIENT_SECRET}" \
    "GOOGLE_REDIRECT_URI=${GOOGLE_REDIRECT_URI}" \
    --skip-deploys 2>/dev/null || true
fi

echo "==> Deploying API"
railway up --detach

echo "==> Generate domain: railway domain"
echo "==> Migrations: railway run alembic upgrade head"
echo "==> Celery: create 2nd service with start command:"
echo "    celery -A app.workers.celery_app worker --loglevel=info"
echo "==> Update deploy/secrets/.env.production NEXT_PUBLIC_API_URL, then:"
echo "    ./scripts/push-vercel-env.sh"
