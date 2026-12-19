# Mobile Prototype V3 — visual review guide

## Open the gallery (dev only)

```text
npm run dev
```

Browse to `/dev/mobile-prototypes`.

## What changed from V2

- **Comfortable** density default; improved contrast on secondary text and chips.
- **Hybrid dashboard** (attendance ring + payroll + metric cards + 4 quick actions).
- **Consistent fixtures** for attendance (5/6 marked) and employees (6 list = 6 active).
- **Three roles** in sidebar: Administrator, Employee, Platform Super Admin, plus Shared auth/states.
- **Missing flows**: employee login/dashboard, forgot/reset, onboarding, More menus, attendance types, employee CRUD surfaces, salary detail, dialogs/sheets, loading/empty/error/offline.
- **Login**: stronger Administrator/Employee segment; validation and keyboard layouts.

## Capture URLs

Use the URL shown in the gallery sidebar. Append `&capture=1` for a fixed-size frame (width from `width=` query, default 393×852).

## Before / after

| Area | V2 issue | V3 |
| --- | --- | --- |
| Dashboard | Split A/B concepts; wrong attendance counts | Single hybrid; counts from `attendanceSummary()` |
| Attendance header | 2/6 vs 5 marked in list | All 5/6 |
| Employees subtitle | 6 active, 4 rows | 6 rows |
| Payroll outstanding | Always red | Neutral primary unless warning |
| Gallery | Admin-only | Role selector + 50+ screens |
| Employee / Platform | Not prototyped | Dedicated nav shells |

## Boundaries (unchanged)

No production route integration, no desktop changes, no backend/RLS/payroll changes, no merge to `main`, no version bump, no APK.

## Approval gate

Stop here for **explicit visual approval** before Capacitor/production wiring.