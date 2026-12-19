# Mobile V3 integration report

**Branch:** `feature/mobile-v3-integration`  
**Date:** 2025-12-19  
**Scope:** End-to-end native integration of approved V3 UI (no production deploy).

## Route coverage matrix

| Route | Role | Native V3 content | Notes |
|-------|------|-------------------|--------|
| `/` | Auth | `NativeLoginExperience` | M3 auth shell when native |
| `/register` | Auth | `RegisterMobileContent` | |
| `/auth/forgot-password` | Auth | `ForgotPasswordMobileContent` | |
| `/auth/reset-password` | Auth | `ResetPasswordMobileContent` | |
| `/auth/check-email` | Auth | `CheckEmailMobileContent` | |
| `/auth/callback` | Auth | `NativeAuthV3Shell` + existing flow | Google OAuth / session bootstrap |
| `/admin` | Admin | `DashboardMobileContent` | |
| `/admin/onboarding` | Admin | `OnboardingMobileContent` | |
| `/admin/attendance` | Admin | `AttendanceMobileContent` | |
| `/admin/salary` | Admin | `SalaryMobileContent` | |
| `/admin/salary/:empId` | Admin | `SalaryDetailMobileContent` | Payments, advances, adjustments |
| `/admin/employees` | Admin | `EmployeesMobileContent` | Add, edit, archive, past list (shared hook) |
| `/admin/employees/:id` | Admin | `EmployeeDetailMobileContent` | History, salary link |
| `/admin/expenses` | Admin | `ExpensesMobileContent` | |
| `/admin/expenses/:id` | Admin | `ExpenseDetailMobileContent` | |
| `/admin/requests` | Admin | `RequestsMobileContent` | |
| `/admin/reports` | Admin | `ReportsMobileContent` | Save + native share |
| `/admin/organization` | Admin | `OrganizationMobileContent` | **Read-only roster** (see gaps) |
| `/admin/settings` | Admin | `SettingsHubMobileContent` | |
| `/admin/settings/attendance` | Admin | `SettingsAttendanceMobileContent` | Types CRUD + `LeaveBonusRulesPanel` |
| `/admin/settings/profile` | Admin | `AdminProfileMobileContent` | |
| `/admin/settings/updates` | Admin | `AppUpdatesMobileContent` | |
| `/admin/appearance` | Admin | `AppearanceMobileContent` | |
| `/employee` | Employee | `EmployeeHomeMobileContent` | |
| `/employee/attendance` | Employee | `EmployeeAttendanceMobileContent` | |
| `/employee/salary` | Employee | `EmployeeSalaryMobileContent` | |
| `/employee/expenses` | Employee | `EmployeeExpensesMobileContent` | |
| `/employee/requests` | Employee | `EmployeeRequestsMobileContent` | |
| `/employee/settings` | Employee | `EmployeeSettingsMobileContent` | |
| `/employee/settings/profile` | Employee | `EmployeeProfileMobileContent` | |
| `/employee/settings/appearance` | Employee | `EmployeeAppearanceMobileContent` | Shared appearance UI |
| `/employee/settings/updates` | Employee | `AppUpdatesMobileContent` | |
| `/employee/settings/about` | Employee | `EmployeeAboutMobileContent` | |
| `/platform` | Platform | `PlatformDashboardMobileContent` | |
| `/platform/companies` | Platform | `PlatformCompaniesMobileContent` | Suspend / activate |
| `/platform/users` | Platform | `PlatformUsersMobileContent` | Enable / disable |
| `/platform/plans` | Platform | `PlatformPlansMobileContent` | |
| `/platform/permissions` | Platform | `PlatformPermissionsMobileContent` | |
| `/platform/audit` | Platform | `PlatformAuditMobileContent` | |
| `/platform/settings` | Platform | `PlatformSettingsMobileContent` | |
| `/download` | Public | Desktop page | Linked from settings; not in-app shell |

**Legacy fallback audit:** No in-app admin/employee/platform **business routes** render desktop `PageStack` when `useNativeMobileV3()` is true. Global styles `mobile-native.css` may still apply to bridged panels (e.g. leave bonus) inside `.attivro-mobile-app .m3-desktop-bridge`.

## Role-wise status

| Role | Status |
|------|--------|
| Company administrator | **Functional** on device; organization write paths deferred |
| Employee | **Functional** five-tab nav |
| Platform super admin | **Functional** four-tab nav + More |
| Authentication | **Functional** M3-wrapped flows |

## Shared hooks (business logic reuse)

- `useAdminSalaryList`, `useAdminReports`, `useAdminEmployeesPage`, `useAttendanceSettingsAdmin`, `useAdminRequests`, `useAdminExpensesList`, `useAdminOnboarding`, `useEmployeeDashboard`, and related salary/detail hooks where extracted.

## Regression results (executed)

| Check | Result |
|-------|--------|
| `npm run build` (frontend) | **Pass** |
| `npm run lint` (oxlint) | **Pass** (warnings only, pre-existing patterns) |
| `npm test` (frontend) | **Pass** — 30 runtime + 4 release script tests |
| `npm test` (backend) | **Pass** — 69 tests |
| `npm run cap:sync` | **Pass** |
| `assembleDebug` (Gradle) | **Pass** |

**Not executed in CI here:** on-device manual QA (back gesture, themes, 320–430px), visual pixel diff vs prototype gallery.

## Android build

| Item | Value |
|------|--------|
| Debug application ID | `com.attivro.attendance.debug` |
| Production application ID | `com.attivro.attendance` (unchanged) |
| APK path | `d:\ATD\atd-frontend\android\app\build\outputs\apk\debug\app-debug.apk` (~5.2 MB) |

### Install (side-by-side with production)

```text
adb install -r d:\ATD\atd-frontend\android\app\build\outputs\apk\debug\app-debug.apk
```

Or copy the APK to the phone and allow install from unknown sources. The debug icon/package name differs from the Play Store / production Attivro app.

## Known limitations & blockers

1. **Organization management on mobile** — view sites/members; create/edit site and invite flows not yet ported to M3 sheets (desktop remains authoritative).
2. **Leave bonus panel** — reuses existing `LeaveBonusRulesPanel` markup with form-bridge styling (not a full M3 rewrite).
3. **Manual QA** — required on a physical Android device before production release approval.

## Production release readiness

**Not ready to merge to `main` or ship production APK** until manual device QA passes and organization mobile write flows are accepted or explicitly deferred for v1.

## Changed areas (high level)

- `src/mobile/app/**` — role-specific mobile content
- `src/mobile/integration/NativePageSwitch.tsx`, `NativeAuthV3Shell.tsx`
- `src/pages/**` — `NativePageSwitch` gates + shared hooks under `src/pages/admin/**`, `src/pages/employee/home/`
- `android/app/build.gradle` — debug `applicationIdSuffix`
- `docs/MOBILE-V3-INTEGRATION-*.md`