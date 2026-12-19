# Mobile prototype V2 — review guide

## Preview (dev only)

```bash
cd atd-frontend
npm run dev
```

| URL | Purpose |
|-----|---------|
| http://127.0.0.1:5173/dev/mobile-prototypes | Gallery + **iframe-isolated** 393×852 frame |
| http://127.0.0.1:5173/dev/mobile-preview?screen=login&theme=dark | Standalone screen (no sidebar) |
| Add `&capture=1` | Exact 393×852 root for OS screenshots |

## Screen query values

`login`, `login-empty`, `register`, `dashboard-a`, `dashboard-b`, `attendance`, `salary`, `reports`, `employees`, `settings`, `appearance`, `profile`

## V2 fixes vs V1

- **No `position: fixed`** on bottom nav — flex column inside `.attivro-mobile-app` (iframe-safe).
- **Attivro teal** tokens (`#14B8A6` dark / `#0D9488` light) — semantic colors for status only.
- **Reports**: document rows with icon actions (no repeated full-width Save buttons).
- **Dashboard**: two concepts **A** (attendance ring hero) and **B** (progress strip layout).
- **Settings**: full hub list including Leave bonus, About, Support.
- Mock credentials use `admin@example.com` only.

## Capture clean screenshots (Windows)

1. Open standalone URL with `capture=1` in Chrome/Edge.
2. DevTools → device toolbar → **393 × 852**, DPR 2.0 optional.
3. `Ctrl+Shift+P` → “Capture screenshot” (full size).
4. Repeat per screen and theme.

No production routes, APK, or deploy until explicit approval.