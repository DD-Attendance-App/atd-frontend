# Mobile V3 integration status

Branch: `feature/mobile-v3-integration` (baseline `9765a99`, prototypes `c1787b7`).

## Summary

Native Capacitor builds use **V3 M3 shell + dedicated `*MobileContent` components** gated by `NativePageSwitch` / `useNativeMobileV3()`. Desktop and browser layouts are unchanged when not native.

## Completed

| Area | Status |
|------|--------|
| Shell & layouts | Admin / Employee / Platform mobile layouts, chrome, More sheets |
| Admin operational | Dashboard, attendance, salary (+ detail), employees (+ detail), reports (export/share), expenses (+ detail), requests, onboarding, settings hub, attendance types + leave bonus, appearance, profile, app updates |
| Employee ESS | Home, attendance, salary, expenses, requests, settings subtree |
| Platform | Overview, companies (suspend/activate), users (enable/disable), plans, permissions, audit list, settings |
| Auth | Login (`NativeLoginExperience`), register, forgot/reset password, check email, OAuth callback shell |
| Android debug | `applicationIdSuffix ".debug"` → `com.attivro.attendance.debug`, local debug APK built |

## Known gaps (see report)

- **Organization (admin):** mobile shows live sites/members; create site / invite / assign flows remain desktop-first (no duplicate business logic yet).
- **Platform audit:** event list on mobile; no separate detail route (matches desktop list-only UX).
- **Employee record:** mobile detail emphasises history + navigation to salary; full bank/leave-bonus editors match desktop depth on profile/record sub-forms — verify on device.
- **Download / About:** `/download` remains shared web page (linked from settings).

## Quick test

1. `npm run build` / `npm run test` / `npm run cap:sync`
2. Debug APK: `android/app/build/outputs/apk/debug/app-debug.apk`
3. Prototype gallery (dev only): `/dev/mobile-prototypes`

## Boundaries

No backend/schema/RLS changes on this branch. No production release, version bump, or merge to `main` without explicit approval.