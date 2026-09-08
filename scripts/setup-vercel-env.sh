#!/usr/bin/env sh
# Deprecated — use generate-secrets.sh + push-vercel-env.sh instead.
# Kept for compatibility; does not print secrets.
#
# Usage: ./scripts/setup-vercel-env.sh https://your-api.up.railway.app
set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
API_URL="${1:-}"
SECRETS="$ROOT/deploy/secrets/.env.production"

if [ -z "$API_URL" ]; then
  echo "Usage: $0 https://your-api.up.railway.app"
  echo "Prefer: edit deploy/secrets/.env.production then ./scripts/push-vercel-env.sh"
  exit 1
fi

if [ ! -f "$SECRETS" ]; then
  echo "Run ./scripts/generate-secrets.sh first"
  exit 1
fi

if sed --version >/dev/null 2>&1; then
  sed -i "s|^NEXT_PUBLIC_API_URL=.*|NEXT_PUBLIC_API_URL=${API_URL}|" "$SECRETS"
else
  sed -i '' "s|^NEXT_PUBLIC_API_URL=.*|NEXT_PUBLIC_API_URL=${API_URL}|" "$SECRETS"
fi

exec "$ROOT/scripts/push-vercel-env.sh"
