# Attivro mobile prototype — role screen coverage matrix (V3)

Source of truth: production routes in `src/App.tsx` and layouts. Prototype registry: `src/mobile/screens/prototypes/v3/registry.ts`.

| Production route / capability | Admin proto | Employee proto | Platform proto | Notes |
| --- | --- | --- | --- | --- |
| `/` login (admin + employee tabs) | — | — | — | `login-admin`, `login-employee`, validation, keyboard |
| `/register` (admin only; employee tab informational) | — | — | — | `register-admin`, `register-employee-hint` |
| `/auth/forgot-password`, `/auth/reset-password` | — | — | — | `forgot-password`, `reset-password` |
| `/admin/onboarding` | — | — | — | `onboarding` |
| `/admin` dashboard | `admin-dashboard` | — | — | Hybrid A+B, shared fixtures |
| `/admin/attendance` | `admin-attendance*` | — | — | Counts from `admin-fixtures.ts` |
| `/admin/settings/attendance` types | `admin-attendance-types` | — | — | |
| `/admin/salary`, `/admin/salary/:empId` | `admin-salary`, `admin-salary-detail` | — | — | No payroll math changes |
| `/admin/reports` | `admin-reports*` | — | — | Export states |
| `/admin/employees`, `/:id` | `admin-employees*`, edit, past | — | — | 6 active rows match count |
| `/admin/expenses`, `/admin/requests` | via `admin-more` | `employee-more`, `employee-requests` | — | |
| `/admin/organization`, appearance, settings | `admin-settings*`, `admin-appearance`, `admin-profile` | — | — | |
| `/employee` home | — | `employee-dashboard` | — | No company-wide data |
| `/employee/attendance` | — | `employee-attendance` | — | |
| `/employee/salary` | — | `employee-salary` | — | Self only |
| `/employee/expenses`, `/employee/requests` | — | `employee-more`, `employee-requests` | — | Production uses 5-tab nav; proto uses 4 + More |
| `/employee/settings/*` | — | `employee-more` | — | Profile, appearance, updates, about |
| `/platform` dashboard | — | — | `platform-dashboard` | |
| `/platform/companies` | — | — | `platform-companies*` | Suspend dialog |
| `/platform/users` | — | — | `platform-users` | |
| `/platform/plans`, `/permissions`, `/audit`, `/settings` | — | — | `platform-more` + dedicated screens | |
| Loading / empty / error / offline | `state-*` | `state-*` | `state-*` | |
| Sign out, app update, bulk mark sheet | `dialog-*`, `sheet-bulk-mark` | — | `dialog-suspend-company` | |

## Gaps / intentional limits

- **Expenses** and **organization** admin UIs are reachable via More only (no full expense ledger prototype in V3).
- **Platform settings** screen uses grouped list placeholder; desktop form density not fully replicated.
- **Salary breakdown** detail uses placeholder rows; links to existing desktop sheet behavior.
- **Screenshot automation** in agent CI may fail; use gallery `capture=1` URLs locally for visual sign-off.

## Validation checklist

- Widths: 320, 360, 393, 430 via gallery toggle.
- Themes: dark + light on every registry screen.
- TypeScript + production build via `npm run build`.