# Mobile V3 integration status

Branch: `feature/mobile-v3-integration` (post-completion from `940d42f`).

## Summary

Native Capacitor builds use **V3 M3 shell + dedicated `*MobileContent` components** gated by `NativePageSwitch` / `useNativeMobileV3()`. Desktop and browser layouts are unchanged when not native.

## Completed

| Area | Status |
|------|--------|
| Shell & layouts | Admin / Employee / Platform mobile layouts, chrome, More sheets |
| Admin operational | Dashboard, attendance, salary (+ detail), employees (+ detail), reports (export/share), expenses (+ detail with funds/lines sheets), requests, onboarding, settings hub, attendance types, **leave bonus (M3)**, appearance, profile, app updates |
| **Organization** | Team/sites tabs, KPIs, create/edit users, invite, site CRUD, assign members (`useAdminOrganization` + shared sheets) |
| Employee ESS | Home, attendance, salary, expenses, requests, settings subtree |
| Platform | Overview, companies, users (invite, enable/disable, make admin via shared `usePlatformUsers`), plans, permissions, audit list, settings |
| Auth | Login (`NativeLoginExperience`), register, forgot/reset password, check email, OAuth callback shell |
| Android debug | `com.attivro.attendance.debug`, launcher label **Attivro DEV**, production in-app update prompts skipped when package IDs differ |

## Remaining device-QA notes (not code gaps)

- **Expense detail mobile:** proof uploads and CSV export remain desktop-only on `ExpenseDetailPage` (mobile covers status, funds, spend lines).
- **Platform audit:** list-only on mobile (matches desktop).
- **OAuth redirect scheme:** manifest uses `com.attivro.attendance://` for Supabase callback (same as production app; required for registered redirect URL).
- **`/download`:** public web page linked from settings, not inside native shell.

## Quick test

1. `npm run build` / `npm run lint` / `npm test`
2. `cd atd-backend && npm test`
3. `npm run cap:sync` then `android/gradlew assembleDebug`
4. APK: `android/app/build/outputs/apk/debug/app-debug.apk`
5. Prototype gallery (dev): `/dev/mobile-prototypes`

## Boundaries

No backend/schema/RLS changes on this branch. No production release, version bump, or merge to `main` without explicit approval.