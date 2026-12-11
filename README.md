# atd-frontend

Vite + React + TypeScript SPA for DDW Attendance (Vercel).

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

`vercel.json` includes SPA rewrites for client routes.
