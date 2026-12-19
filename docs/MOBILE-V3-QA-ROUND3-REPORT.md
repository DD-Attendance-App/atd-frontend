# Mobile V3 — Device QA Round 3

**Branch (frontend):** `feature/mobile-v3-integration`  
**Branch (backend):** `feature/mobile-v3-team-user-p1-c07`  
**Baseline APK tested:** `17522f2` / docs `bfdd10f`  
**Report date:** 2026-12-19  
**Device QA status:** Corrected DEV APK prepared — **not** claimed passed. No ADB device attached in this session.

---

## Root causes

### 1. Duplicate Google OAuth loading
`AuthCallbackPage` nested `WorkspacePreparing` (logo + “Signing you in…”) inside `AuthScreenShell` (brand + “Signing you in” title). Result: two logos, multiple status lines, nested card, scrollbar.

### 2. Sparse page loading
Most mobile routes used a minimal 2–3 bar `MobileLoadingBlock` or ad-hoc skeletons that left large blank content areas under a stable chrome.

### 3. Create team user — P1-C07 (P1 blocker)
DB trigger `enforce_warehouse_member_same_company` requires an **active `company_members` row** for the warehouse’s company before `warehouse_members` insert.

`POST /api/admin/team/users` created Auth + `user_profiles`, then upserted `warehouse_members` **without** inserting `company_members`. The authenticated admin was not the failing identity — the **new user** lacked company membership.

Frontend then flashed the raw trigger text behind the modal; success-color heuristics did not treat `P1-C07` / `denied` as errors (green text).

---

## Implementation summary

| Area | Change |
|------|--------|
| OAuth | Single `MobileBootBlock` in `.auth-callback-boot`; no nested AuthScreenShell brand while loading |
| Skeletons | Content-aware `MobileDashboardSkeleton`, `MobileListSkeleton`, `MobileCalendarSkeleton`, `MobileDetailSkeleton`, `MobileSettingsSkeleton` across admin/employee/platform routes |
| Backend team create | `ensureActiveCompanyMembership` **before** warehouse assign; company/warehouse ownership checks; cleanup on partial failure; same ordering for `POST /api/admin/team` assign |
| Modal UX | `userModalError` inside sheet; humanized messages; duplicate-submit guard; error styling |

**P1-C07 / RLS / tenant isolation were not weakened** — membership is established correctly so the trigger can succeed for authorized creates.

---

## Backend deploy dependency

The P1-C07 fix lives in **backend** branch `feature/mobile-v3-team-user-p1-c07`.  
The DEV APK will still fail Create user against a production/staging API that has not been updated with this backend.

**Safe non-production approach:** deploy the backend feature branch to a DEV API (or local `atd-backend`) pointed by the APK’s `VITE_API_URL`, then retest Create user. Do **not** deploy to production from this work.

---

## Regression results

| Suite | Result |
|-------|--------|
| Frontend lint | Pass (warnings only) |
| Frontend build | Pass |
| Frontend tests | **62** Vitest + **4** release |
| Backend tests | **70** pass |
| Capacitor sync / assembleDebug | See APK section |
| ADB devices | None |

---

## Debug APK

| Item | Value |
|------|--------|
| Package | `com.attivro.attendance.debug` |
| Path | `d:\ATD\atd-frontend\android\app\build\outputs\apk\debug\app-debug.apk` |
| SHA-256 | `213CDC91F252AFF7CB79AF028BC33860B3B4F9AF749D7EC92F111691930F1CA0` |
| Timestamp | 2026-12-19T17:47:13+05:30 |
| Size | ~5.24 MB |
| Embedded commit | `3c352ad` |

```text
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r d:\ATD\atd-frontend\android\app\build\outputs\apk\debug\app-debug.apk
```

---

## Remaining risks / limitations

1. Backend must be deployed to a non-prod environment before Create user can succeed on device against a remote API.  
2. Orphaned Auth accounts from **prior** failed creates (if any) may remain in Supabase Auth — remediate via Admin Auth UI / scripted cleanup of emails that never received company membership; this session did not modify production user data.  
3. Desktop Organization attendance of leave-bonus on the combined settings page is unchanged.  
4. Physical device retest required for OAuth UI and skeletons.

---

## Commits

| Repo | Commit | Notes |
|------|--------|-------|
| atd-frontend | `3c352ad` | Round 3 UI + modal + tests (+ docs follow-up) |
| atd-backend | `6093960` | P1-C07 team user ordering |
