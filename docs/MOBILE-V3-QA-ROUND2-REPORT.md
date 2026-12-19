# Mobile V3 — Device QA Round 2 resolution

**Branch:** `feature/mobile-v3-integration`  
**Baseline:** `d2a69e5` (#185 fix) / `b1d4846` docs  
**Report date:** 2026-12-19  
**Device QA status:** Corrected debug APK ready for your next manual Android round. ADB device testing was not available in this session.

---

## Issue-by-issue resolution

| # | Issue | Resolution |
|---|--------|------------|
| 1 | Protect MobileChrome architecture | Unchanged split API/Read contexts + sticky footer store; #185 loop tests still pass |
| 2 | Connection / wake-up UX | Shared `WorkspacePreparing` + `probeBackendConnection` (`/health`), branded copy, bounded retries, no artificial delay; dashboard uses realistic skeletons for normal loads |
| 3 | Settings hubs | Role-aware Account / Workspace / Preferences / Application; sign-out with confirm; Help removed |
| 4 | Attendance types vs Leave bonus | Separate routes `/admin/settings/attendance` and `/admin/settings/leave-bonus`; desktop legacy combined page preserved |
| 5 | About & updates | Combined page; settings no longer open `/download`; DEV package skip is `skipped_channel` (not misleading up-to-date) |
| 6 | Help | Removed from native/desktop settings hubs |
| 7 | Employee calendar | Shared `MonthAttendanceCalendar` + `.m3-cal-grid` CSS (7 columns); status in separate node |
| 8 | Dashboard month strip | Compact mini-cal; Settings icon fixed; ring denominator = days elapsed so far |
| 9 | Employee avatar / settings | `profileHref` wired on employee/platform headers; Settings quick action → `/employee/settings` |
| 10 | More menus | Admin More drops Appearance; platform More unchanged (modules only) |
| 11 | Safe areas | Existing `--safe-*` source of truth preserved; boot/sheet styles respect reduced motion |
| 12 | Tests | Calendar, settings IA, connection, DEV update skip, #185 / role-route regressions |

---

## Regression results

| Suite | Result |
|-------|--------|
| Frontend lint (`oxlint`) | Pass (warnings only) |
| Frontend build | Pass |
| Frontend tests | **55** Vitest + **4** release scripts |
| Backend tests | **69** pass |
| Capacitor sync | **Pass** |
| `assembleDebug` | **Pass** |
| ADB devices | **None attached** |

---

## Debug APK

| Item | Value |
|------|--------|
| Package | `com.attivro.attendance.debug` |
| Label | Attivro DEV |
| Path | `d:\ATD\atd-frontend\android\app\build\outputs\apk\debug\app-debug.apk` |
| SHA-256 | `75044B39F6E32D416636914301D1AEC2C8F1F60E11BC091DF19F29DD68C03D84` |
| Timestamp | 2026-12-19T17:06:22+05:30 |
| Size | ~5.24 MB |
| Embedded commit | `17522f2` (`VITE_GIT_COMMIT` from mobile build) |
| Production signing / merge / publish | Not done |

```text
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r d:\ATD\atd-frontend\android\app\build\outputs\apk\debug\app-debug.apk
```

---

## Remaining limitations

1. Physical device / emulator retest required (no ADB device attached here).  
2. Desktop Settings attendance page still includes leave-bonus panel for legacy links (`#leave-bonus`).  
3. Website `/download` remains the public download landing (including “Already in the app” when opened inside the APK) — native About & updates is separate.  
4. Expense proof upload still desktop-weight.  
