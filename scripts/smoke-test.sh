#!/usr/bin/env sh
# Local smoke test for docker-compose production stack.
# Usage: ./scripts/smoke-test.sh [API_BASE_URL]
set -e

API="${1:-http://localhost:8001}"

echo "==> Health check"
health=$(curl -sf "$API/health")
echo "$health" | grep -q '"status":"ok"' && echo "OK: /health"

echo "==> Register (idempotent — may return 409 if user exists)"
register_status=$(curl -s -o /tmp/tf-register.json -w "%{http_code}" -X POST "$API/api/v1/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"email":"smoke-test@example.com","password":"smokepass123","name":"Smoke Test"}')
echo "Register HTTP $register_status"
cat /tmp/tf-register.json
echo ""

echo "==> Celery worker (docker)"
if docker ps --format '{{.Names}}' 2>/dev/null | grep -q celery-worker; then
  docker logs "$(docker ps --format '{{.Names}}' | grep celery-worker | head -1)" 2>&1 | tail -1
  echo "OK: celery-worker container running"
else
  echo "SKIP: celery-worker not running (start with: docker compose up -d)"
fi

echo ""
echo "Smoke test complete. For full E2E (upload/download), approve smoke-test@example.com in admin and login via UI."
