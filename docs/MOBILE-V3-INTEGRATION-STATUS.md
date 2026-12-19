# Mobile V3 integration status

Branch: `feature/mobile-v3-integration` (from approved `feature/mobile-ui-prototypes` @ `c1787b7`).

## Completed

| Area | Status |
|------|--------|
| V3 prototype baseline | Committed & pushed to `origin/feature/mobile-ui-prototypes` |
| Integration branch | `feature/mobile-v3-integration` |
| Native shell | `NativeMobileAppProvider`, `m3-tokens.css`, `data-mobile-v3` full-height |
| Admin layout | `AdminMobileLayout` — V3 bottom nav, More sheet, warehouse select |
| Employee layout | `EmployeeMobileLayout` — 5-tab nav (incl. Expenses & Requests) |
| Platform layout | `PlatformMobileLayout` — Overview / Companies / Users / More sheet |
| Auth (native) | `NativeLoginExperience` wrapped in M3 auth shell + form bridge CSS |
| Theme default | Comfortable density default on native (new installs) |
| Admin screens | **Dashboard**, **Attendance** — real APIs, M3 UI |

## In progress / remaining

Native routes still rendering **desktop page components** until each has a `*MobileContent` twin:

- Admin: Salary (+ detail), Employees (+ detail/edit), Reports, Settings hub, Appearance, Profile, Expenses (+ detail), Requests, Organization, Onboarding, Attendance settings
- Employee: Home, Attendance, Salary, Requests, Expenses, Settings subtree
- Platform: Dashboard, Companies, Users, Plans, Permissions, Audit, Settings
- Auth: Register, Forgot/reset password, onboarding (M3 chrome + existing forms)

## How to test

1. `npm run build` / Capacitor sync as usual for your Android workflow.
2. DEV desktop preview of native login: `/?nativeAuth=1` (unchanged).
3. Prototype gallery remains at `/dev/mobile-prototypes` (not used in production APK routes).

## Boundaries (unchanged)

No backend/RLS changes, no desktop web layout changes when not native, no version bump in this phase unless you request release packaging.