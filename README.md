# atd-frontend

Vite + React + TypeScript for **Attivro** (attendance, salary, expenses). Web on Vercel; **Android pilot** via Capacitor.

Repo: `DD-Attendance-App/atd-frontend`  
SSH (this machine): `git@github-ddattendance:DD-Attendance-App/atd-frontend.git`

## Setup

```bash
cp .env.example .env.local
npm ci
npm run dev
```

Set `VITE_API_URL` to your backend (local default often via Vite proxy or `http://localhost:4000`).

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite dev |
| `npm run build` | Production build |
| `npm run preview` | Preview build |
| `npm run android` | Build web assets, sync Capacitor, open Android Studio |

**Android APK pilot:** see [docs/ATTIVRO_ANDROID.md](docs/ATTIVRO_ANDROID.md). Web download: `/download`.

`vercel.json` includes SPA rewrites for client routes.
