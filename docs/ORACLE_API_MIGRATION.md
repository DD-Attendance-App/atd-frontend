# Oracle API migration (web + Android)

**New API:** `https://attivro-api.fexo.in`  
**Legacy API:** `https://atd-backend-m1fl.onrender.com`

No app releases are required for the URL change alone — only rebuild/redeploy with `VITE_API_URL` pointing at Oracle.

## Client configuration (single variable)

| Platform | Mechanism |
|----------|-----------|
| **Vercel web** | Project env `VITE_API_URL` → rebuild |
| **Android** | `.env.production.local` (or GitHub `secrets.VITE_API_URL`) → `npm run build:mobile` |
| **Local web dev** | Empty `VITE_API_URL` + Vite proxy to `localhost:4000`, or set Oracle URL for integration tests |

All HTTP API traffic uses `src/lib/api.ts` (`VITE_API_URL`); Capacitor uses `https://localhost` origin (configured in `capacitor.config.ts`).

## Oracle CORS (server — verify before cutover)

`CORS_ORIGIN` on Oracle must include every browser origin that calls the API, comma-separated:

- `https://ddatd-app.vercel.app` (production web)
- `https://localhost` (Capacitor Android WebView)
- Any staging/custom Vercel preview hostnames you use

Auth (Google / Supabase) redirect URLs are unchanged; only the API host changes.

## Reverse proxy / rate limits

Nginx terminates TLS and proxies to `127.0.0.1:4000`. Fastify global rate limit (300/min) and auth route limits key off `request.ip`. Without proxy trust, every client appears as `127.0.0.1` on Oracle. At cutover set **`TRUST_PROXY_LOOPBACK=true`** in Oracle `production.env` only (loopback Nginx hops trust `X-Forwarded-For`; public clients cannot spoof). Leave unset/false on Render.

## Backward compatibility (installed APKs)

| APK | Render API | Oracle API |
|-----|------------|------------|
| **Baked `VITE_API_URL` = Render** | Works until Render stopped | Stops when Render is off |
| **2.1.0 / code 15** with **operation_key** on advances | v25/v26 backend | OK on Oracle (same Supabase) |
| **Older APKs** without advance `operation_key` | May work | `CLIENT_UPDATE_REQUIRED` on advance writes |

Existing PIN / employee JWT / Supabase admin tokens are unchanged (same Supabase project).

## Shortest safe production cutover

1. Confirm Oracle `/health` and `/health/ready` on `attivro-api.fexo.in`.
2. Confirm Oracle `CORS_ORIGIN` includes Vercel + `https://localhost`.
3. Set **Vercel** `VITE_API_URL=https://attivro-api.fexo.in` → deploy web (do not change until approved).
4. Build/sign APK with same `VITE_API_URL` when ready for field rollout.
5. Smoke: admin login, Google OAuth, employee PIN, attendance, payroll read, push (if enabled).
6. Scale down Render **after** web + critical APK paths verified (keep Render read-only briefly if needed for rollback).

Do **not** enable Oracle scheduler during API cutover (`SCHEDULER_ENABLED=false`).

## GitHub secrets (when rotating CI builds)

- `VITE_API_URL` → `https://attivro-api.fexo.in`
- `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` — unchanged unless Supabase project changes