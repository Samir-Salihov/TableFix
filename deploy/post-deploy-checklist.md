# Post-deploy checklist

Complete after Vercel and Railway are live.

## 1. CORS (Railway → API service)

Update `CORS_ORIGINS` with your real Vercel URLs (comma-separated, exact origins only):

```
CORS_ORIGINS=https://your-app.vercel.app,https://your-app-git-main.vercel.app
```

Add each preview branch URL you use, or production only if previews are not needed.

Also set:

```
FRONTEND_URL=https://your-app.vercel.app
```

Redeploy the API service after changing variables.

## 2. Google Cloud Console (Gmail OAuth)

1. Open [Google Cloud Console](https://console.cloud.google.com/) → APIs & Services → Credentials
2. Select your OAuth 2.0 Client ID
3. **Authorized redirect URIs** — add:
   ```
   https://<your-railway-api-domain>/api/v1/gmail/callback
   ```
4. On Railway, set matching `GOOGLE_REDIRECT_URI`
5. Redeploy API if env vars changed

## 3. Vercel environment

`AUTH_SECRET` is configured on Vercel (encrypted). Set `NEXT_PUBLIC_API_URL` after Railway:

```bash
# Edit deploy/secrets/.env.production
./scripts/push-vercel-env.sh
```

## 4. Smoke test

- [ ] `GET https://<api>/health` → `{"status":"ok"}`
- [ ] Open Vercel URL → `/ru/login`
- [ ] Register / login
- [ ] Upload `.xlsx` → status `processing` → `completed`
- [ ] Download cleaned file
- [ ] (Optional) Gmail connect for campaigns
