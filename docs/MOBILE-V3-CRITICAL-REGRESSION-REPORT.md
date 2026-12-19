# Mobile V3 critical regression report

**Branch:** `feature/mobile-v3-integration`  
**Rejected builds:** `af70151`, then `6c6f1a6` / `c7e146a` (error boundary showed React **#185** on Attendance)  
**Corrected commit:** `d2a69e5`  
**Report date:** 2026-12-19  
**Device QA status:** **Not claimed passed.** ADB is installed but no device was attached during this session. Manual acceptance required.

---

## 0. APK freshness (previous rejected build)

| Check | Result |
|-------|--------|
| Git at investigation start | `c7e146a` |
| Previous APK mtime | **2026-12-19T13:26:06+05:30** (report “2025-12-19” was a **year typo**, not a stale 2025 artifact) |
| Previous APK SHA-256 | `73D2662AAFE5C117012AAE831D382450FD2222E2DBCE118170594C4767A9FBDC` |
| Capacitor asset then | `index-DhX9Jf-G.js` from the `6c6f1a6` tree |
| Conclusion | Device **did** run the prior “fix”. That fix was **incomplete**; #185 remained. |

### Debug build identity (this APK)

- Settings → native build line: `Build: commit <short> · <ISO time> · mobile`
- Employee About shows the same line when native.
- Vite injects `VITE_GIT_COMMIT` + `VITE_BUILD_TIME` at `cap:sync` / mobile build.

### ADB location

```text
C:\Users\gurja\AppData\Local\Android\Sdk\platform-tools\adb.exe
```

(`android/local.properties` → `sdk.dir`). Not on PATH by default.  
`adb devices` during this session: **no devices/emulators attached**.

---

## 1. Why `6c6f1a6` still crashed (React #185)

Device screenshot: Attendance tab active, error boundary text **Minified React error #185** = **Maximum update depth exceeded**.

### Root cause A — `stickyFooter` in effect deps (primary)

**File:** `src/mobile/integration/MobileChromeContext.tsx` (pre-fix, lines ~62–68)

```ts
}, [setChrome, patch?.title, patch?.subtitle, patch?.hideNav, patch?.stickyFooter])
```

**Attendance** (`AttendanceMobileContent.tsx`):

- `onSave = useCallback(() => saveMut.mutate(), [saveMut])` — `saveMut` object identity changes every render.
- `stickyFooter` `useMemo` depended on `onSave` → **new React element every render**.
- Effect saw new `stickyFooter` → cleanup `setChrome(clear)` → `setChrome(footer)` → layout re-render → repeat → **#185**.

Stabilizing `setChrome` alone could not stop this.

### Root cause B — publisher subscribed to chrome state (secondary)

Pages calling `useMobileChrome({…})` also read context `value` that included `chrome`. After `setMeta`, the **same page re-rendered**, which is fatal when subtitle/footer are derived per render.

### Confirmed reproduction (dev / Vitest)

Test file: `src/mobile/integration/mobile-chrome-loop.runtime.test.tsx`

- Mounts provider + shell + page with **intentionally un-memoized** stickyFooter JSX every render.
- Navigates Home → Attendance → Salary → Settings → Profile.
- Asserts no Maximum update depth / #185 and render count stays bounded.

Also: `role-routes.runtime.test.tsx` walks primary admin routes under `NativePageSwitch` + error boundary.

---

## 2. Architectural correction

| Change | Detail |
|--------|--------|
| Split contexts | **API** (stable `setMeta` / footer publish) vs **Read** (`chrome` meta for layouts only) |
| `useMobileChrome(patch)` | Publishes via API context **only** — does not subscribe to meta state |
| `useMobileChromeState()` | Layouts read title / subtitle / hideNav |
| Sticky footer | **External store** + `useSyncExternalStore` in `MobileChromeStickySlot` — JSX identity cannot feed React state loops |
| `MobileShell` (app mode) | Renders `MobileChromeStickySlot` instead of `chrome.stickyFooter` from state |
| Attendance | Stable `mutate` / `isPending` deps for memoized footer (defense in depth) |

Approved V3 visuals unchanged.

---

## 3. Regression tests

| File | Guards |
|------|--------|
| `mobile-chrome-loop.runtime.test.tsx` | Unstable stickyFooter + multi-route nav without #185 |
| `role-routes.runtime.test.tsx` | Admin primary routes + NativePageSwitch + no error boundary |
| `mobile-chrome.runtime.test.tsx` | Meta publish, error boundary, NativePageSwitch |
| `auth-footer.runtime.test.tsx` | Single Sign in |
| `m3-safe-area.runtime.test.ts` | `--safe-*` on chrome |

Frontend: **42** Vitest + **4** release script tests. Backend: **69**.

---

## 4. Runtime verification (this session)

| Method | Result |
|--------|--------|
| Vitest provider-tree loop test | **Pass** |
| Vitest admin route smoke | **Pass** |
| Connected phone / emulator WebView | **Not run** (ADB present, **0 devices**) |
| Manual device acceptance | **Pending you** |

Do **not** treat this as device QA passed.

### Manual checklist (required)

Confirm Settings shows a **new** `Build: commit …` line matching the pushed short SHA. Then open Attendance, Salary, Employees, Settings, Profile — content must render with **no** error boundary.

---

## 5. Corrected debug APK

| Item | Value |
|------|--------|
| Package | `com.attivro.attendance.debug` |
| Label | Attivro DEV |
| Path | `d:\ATD\atd-frontend\android\app\build\outputs\apk\debug\app-debug.apk` |
| SHA-256 | `D21BD92C880F0559C63F9C0DDE124B6358D826344AE287E059A6A6F3C0E8C584` |
| Timestamp | 2026-12-19T15:16:37+05:30 |
| Size | ~5.23 MB |
| Embedded commit | `d2a69e5` (`VITE_GIT_COMMIT` in mobile bundle) |
| Production signing | Unchanged |
| Merge / publish | Not done |

```text
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r d:\ATD\atd-frontend\android\app\build\outputs\apk\debug\app-debug.apk
```

---

## 6. Remaining limitations

1. Physical device retest required.  
2. Expense proof upload still desktop-weight.  
3. Primary tabs that set `title` still use sub-page chrome (functional).  
4. No live logcat from your phone in this agent session — #185 diagnosis from screenshot + Vitest reproduction of the same minified error class.

---

## Bottom line

The previous fix addressed unstable **context object** deps but left **stickyFooter React-element identity** and **publisher re-subscription** in the loop. Those are fixed by splitting chrome API/read contexts and moving sticky footers to an external store. **Reinstall the new APK and confirm the Build line before accepting.**

---

## Round 2 follow-up (2026-12-19)

Device QA after `d2a69e5` confirmed #185 is gone; Round 2 UI/functional corrections are documented in `MOBILE-V3-QA-ROUND2-REPORT.md` (calendar CSS, settings IA, About & updates, connection boot, More cleanup). MobileChrome architecture from this report is **preserved**.

| Round 2 APK | Value |
|-------------|--------|
| Commit | `17522f2` |
| Path | `android/app/build/outputs/apk/debug/app-debug.apk` |
| SHA-256 | `75044B39F6E32D416636914301D1AEC2C8F1F60E11BC091DF19F29DD68C03D84` |
| Timestamp | 2026-12-19T17:06:22+05:30 |
