# Mobile V3 integration report

**Branch:** `feature/mobile-v3-integration`  
**Date:** 2025-12-19  
**Baseline:** `940d42f` → final pre–device-QA completion  
**Scope:** End-to-end native integration of approved V3 UI (no production deploy).

## Route coverage matrix

| Route | Role | Native V3 content | Notes |
|-------|------|-------------------|--------|
| `/` | Auth | `NativeLoginExperience` | M3 auth shell when native |
| `/register` | Auth | `RegisterMobileContent` | |
| `/auth/forgot-password` | Auth | `ForgotPasswordMobileContent` | |
| `/auth/reset-password` | Auth | `ResetPasswordMobileContent` | Deep link via Capacitor `App` URL |
| `/auth/check-email` | Auth | `CheckEmailMobileContent` | |
| `/auth/callback` | Auth | `NativeAuthV3Shell` + existing flow | Google OAuth / session bootstrap |
| `/admin` | Admin | `DashboardMobileContent` | |
| `/admin/onboarding` | Admin | `OnboardingMobileContent` | |
| `/admin/attendance` | Admin | `AttendanceMobileContent` | |
| `/admin/salary` | Admin | `SalaryMobileContent` | |
| `/admin/salary/:empId` | Admin | `SalaryDetailMobileContent` | |
| `/admin/employees` | Admin | `EmployeesMobileContent` | Shared `useAdminEmployeesPage` |
| `/admin/employees/:id` | Admin | `EmployeeDetailMobileContent` | |
| `/admin/expenses` | Admin | `ExpensesMobileContent` | |
| `/admin/expenses/:id` | Admin | `ExpenseDetailMobileContent` | Funds, lines, status (`useAdminExpenseDetail`) |
| `/admin/requests` | Admin | `RequestsMobileContent` | |
| `/admin/reports` | Admin | `ReportsMobileContent` | Save + native share |
| `/admin/organization` | Admin | `OrganizationMobileContent` | Full team/site CRUD + assign (`useAdminOrganization`) |
| `/admin/settings` | Admin | `SettingsHubMobileContent` | Role hub; sign-out; no Help |
| `/admin/settings/attendance` | Admin | `SettingsAttendanceMobileContent` | Types CRUD only (mobile) |
| `/admin/settings/leave-bonus` | Admin | `LeaveBonusSettingsMobileContent` | Separate destination |
| `/admin/settings/about` | Admin | `AboutAndUpdatesMobileContent` | Combined About & updates |
| `/admin/settings/updates` | Admin | → redirect | Navigates to `/admin/settings/about` |
| `/admin/settings/profile` | Admin | `AdminProfileMobileContent` | |
| `/admin/appearance` | Admin | `AppearanceMobileContent` | |
| `/employee` | Employee | `EmployeeHomeMobileContent` | |
| `/employee/attendance` | Employee | `EmployeeAttendanceMobileContent` | |
| `/employee/salary` | Employee | `EmployeeSalaryMobileContent` | |
| `/employee/expenses` | Employee | `EmployeeExpensesMobileContent` | |
| `/employee/requests` | Employee | `EmployeeRequestsMobileContent` | |
| `/employee/settings` | Employee | `EmployeeSettingsMobileContent` | Avatar + Settings quick action |
| `/employee/settings/profile` | Employee | `EmployeeProfileMobileContent` | |
| `/employee/settings/appearance` | Employee | `EmployeeAppearanceMobileContent` | |
| `/employee/settings/updates` | Employee | → redirect | Navigates to about |
| `/employee/settings/about` | Employee | `AboutAndUpdatesMobileContent` | Combined About & updates |
| `/platform` | Platform | `PlatformDashboardMobileContent` | |
| `/platform/companies` | Platform | `PlatformCompaniesMobileContent` | |
| `/platform/users` | Platform | `PlatformUsersMobileContent` | Invite + roles (`usePlatformUsers`) |
| `/platform/plans` | Platform | `PlatformPlansMobileContent` | |
| `/platform/permissions` | Platform | `PlatformPermissionsMobileContent` | Read-only matrix |
| `/platform/audit` | Platform | `PlatformAuditMobileContent` | |
| `/platform/settings` | Platform | `PlatformSettingsMobileContent` | Platform flags + Appearance + About |
| `/platform/appearance` | Platform | `AppearanceMobileContent` | Shared theme panel |
| `/platform/settings/about` | Platform | `AboutAndUpdatesMobileContent` | |
| `/download` | Public | Desktop page | Website download only; not native About |

**Mobile content inventory:** 38 `*MobileContent.tsx` under `src/mobile/app/` plus `NativeLoginExperience` for native login (39 native surfaces).

**Legacy fallback audit:** No in-app admin/employee/platform business routes render desktop `PageStack` when `useNativeMobileV3()` is true. No `m3-desktop-bridge` usage remains under `src/mobile/app/`.

## Role-wise status

| Role | Status |
|------|--------|
| Company administrator | **Ready for device QA** — organization + leave bonus mobile-complete |
| Employee | **Functional** five-tab nav |
| Platform super admin | **Functional** four-tab nav + More |
| Authentication | **Functional** M3-wrapped flows |

## Shared hooks (business logic reuse)

- Prior hooks: `useAdminSalaryList`, `useAdminReports`, `useAdminEmployeesPage`, `useAttendanceSettingsAdmin`, `useAdminRequests`, `useAdminExpensesList`, `useAdminOnboarding`, `useEmployeeDashboard`, …
- **Added this completion:** `useAdminOrganization`, `useLeaveBonusRules`, `usePlatformUsers`, `useAdminExpenseDetail` (+ matching `*AdminSheets` for modal/sheet UI shared with desktop).

## Regression results (executed 2025-12-19)

| Check | Result |
|-------|--------|
| `npm run build` (frontend) | **Pass** |
| `npm run lint` (oxlint) | **Pass** (warnings only) |
| `npm test` (frontend) | **Pass** — 30 Vitest + 4 release script tests |
| `npm test` (atd-backend) | **Pass** — 69 tests |
| `npm run cap:sync` | **Pass** |
| `assembleDebug` (Gradle) | **Pass** |

**Not executed in CI here:** on-device manual QA (back gesture, themes, 320–430px), visual pixel diff vs prototype gallery.

## Android debug build

| Item | Value |
|------|--------|
| Debug application ID | `com.attivro.attendance.debug` |
| Production application ID | `com.attivro.attendance` (unchanged) |
| Launcher name (debug) | **Attivro DEV** (`android/app/src/debug/res/values/strings.xml`) |
| APK path | `d:\ATD\atd-frontend\android\app\build\outputs\apk\debug\app-debug.apk` (~5.46 MB) |

### Debug verification

| Check | Result |
|-------|--------|
| Side-by-side with production | Different `applicationId` — installs as separate app |
| Backend / Supabase | Same mobile build env as production debug workflow (`vite build --mode mobile`); uses project `.env` / Vite mobile mode — verify tenant URLs on device |
| Google OAuth callback | Intent filter `com.attivro.attendance://auth/callback` (production scheme; matches Supabase redirect registration for both builds) |
| Password reset deep links | HTTPS/app URL handling via existing Capacitor `App` listeners + `/auth/reset-password` native shell |
| FileProvider | `${applicationId}.fileprovider` → `com.attivro.attendance.debug.fileprovider` on debug |
| Report download/share | Unchanged Capacitor Share + document export plugins |
| Production APK over debug | **Mitigated:** `AttivroAppUpdate.getAppVersion()` returns `packageName`; `checkForAppUpdate` skips prompting when installed package ≠ manifest `packageName` (`com.attivro.attendance`) |

### Debug-specific limitations

1. In-app update UI will show “up to date” / skip production APK offers on the DEV package (by design).
2. OAuth redirect scheme does not include `.debug` suffix — ensure Supabase allows the shared custom scheme (already required for production).
3. Expense trip **proof attachments** and bulk export on detail remain desktop-weight features.

### Install

```text
adb install -r d:\ATD\atd-frontend\android\app\build\outputs\apk\debug\app-debug.apk
```

## Production release readiness

**Not ready to merge to `main` or ship production APK** until manual Android device QA passes. Functional V3 scope for organization, leave bonus, platform users, and expense detail is implemented; remaining items are parity niceties and QA sign-off.

## Changed areas (high level)

- `src/mobile/app/**` — organization, leave bonus, expense detail, platform users
- `src/pages/admin/organization/**`, `settings/useLeaveBonusRules.ts`, `platform/usePlatformUsers.ts`, `expenses/useAdminExpenseDetail.ts`
- `src/lib/releases/update-service.ts`, `AttivroAppUpdatePlugin.java`, `AppVersionInfo`
- `android/app/src/debug/res/values/strings.xml`
- `docs/MOBILE-V3-INTEGRATION-*.md`