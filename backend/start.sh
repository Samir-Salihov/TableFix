#!/bin/sh
set -e

if [ "${RUN_MODE:-api}" = "celery" ]; then
  exec celery -A app.workers.celery_app worker --loglevel=info --concurrency=2
fi

exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}"
