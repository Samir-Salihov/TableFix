#!/usr/bin/env sh
# Push env vars to Vercel from gitignored secrets file.
# Usage: ./scripts/push-vercel-env.sh
set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SECRETS_FILE="$ROOT/deploy/secrets/.env.production"

if [ ! -f "$SECRETS_FILE" ]; then
  echo "Run ./scripts/generate-secrets.sh first"
  exit 1
fi

# shellcheck disable=SC1090
. "$SECRETS_FILE"

if [ -z "$AUTH_SECRET" ] || [ -z "$NEXT_PUBLIC_API_URL" ]; then
  echo "AUTH_SECRET and NEXT_PUBLIC_API_URL must be set in deploy/secrets/.env.production"
  exit 1
fi

cd "$ROOT/frontend"

if ! npx vercel@latest whoami >/dev/null 2>&1; then
  echo "Run: cd frontend && npx vercel@latest login"
  exit 1
fi

add_env() {
  name="$1"
  value="$2"
  target="$3"
  printf '%s' "$value" | npx vercel@latest env add "$name" "$target" --yes 2>/dev/null || \
    printf '%s' "$value" | npx vercel@latest env add "$name" "$target" --force --yes
}

for target in production preview development; do
  add_env AUTH_SECRET "$AUTH_SECRET" "$target"
  add_env NEXT_PUBLIC_API_URL "$NEXT_PUBLIC_API_URL" "$target"
done

echo "Vercel env updated (production, preview, development)."
echo "Redeploying production..."
npx vercel@latest deploy --prod --yes
echo "Done."
