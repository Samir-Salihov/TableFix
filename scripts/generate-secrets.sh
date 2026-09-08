#!/usr/bin/env sh
# Generate production secrets into gitignored deploy/secrets/.env.production
# Values are NOT printed to stdout.
#
# Usage:
#   ./scripts/generate-secrets.sh
#   ./scripts/generate-secrets.sh https://your-app.vercel.app
set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SECRETS_DIR="$ROOT/deploy/secrets"
SECRETS_FILE="$SECRETS_DIR/.env.production"

VERCEL_URL="${1:-}"

mkdir -p "$SECRETS_DIR"

if [ -f "$SECRETS_FILE" ]; then
  echo "Secrets file already exists: deploy/secrets/.env.production"
  echo "Delete it first to regenerate."
  exit 1
fi

SECRET_KEY=$(openssl rand -hex 32)
AUTH_SECRET=$(openssl rand -base64 32)

if [ -n "$VERCEL_URL" ]; then
  CORS_ORIGINS="$VERCEL_URL"
  FRONTEND_URL="$VERCEL_URL"
else
  CORS_ORIGINS=""
  FRONTEND_URL=""
fi

cat > "$SECRETS_FILE" <<EOF
# Auto-generated — DO NOT COMMIT (gitignored)
# Fill in empty values after Railway / Vercel setup.

SECRET_KEY=${SECRET_KEY}
AUTH_SECRET=${AUTH_SECRET}

# Railway (set after provisioning)
DATABASE_URL=
REDIS_URL=
CORS_ORIGINS=${CORS_ORIGINS}
FRONTEND_URL=${FRONTEND_URL}
UPLOAD_DIR=uploads
MAX_UPLOAD_SIZE_MB=10
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=

# Vercel (set after Railway API domain is ready)
NEXT_PUBLIC_API_URL=
EOF

chmod 600 "$SECRETS_FILE"
echo "Created deploy/secrets/.env.production (mode 600)."
if [ -z "$VERCEL_URL" ]; then
  echo "Edit FRONTEND_URL / CORS_ORIGINS after first Vercel deploy, then re-run railway-deploy.sh."
else
  echo "Vercel URL preset: $VERCEL_URL"
fi
echo "Edit DATABASE_URL, REDIS_URL, NEXT_PUBLIC_API_URL after Railway setup."
