# Mobile V3 critical regression report

**Branch:** `feature/mobile-v3-integration`  
**Failed build under test:** `af70151` (Attivro DEV APK — manual Android rejection)  
**Corrected commit:** `feature/mobile-v3-integration` (this fix commit)  
**Report date:** 2025-12-19  
**Device QA status:** **Not claimed passed.** ADB / emulator were unavailable in this agent environment. Manual acceptance on a physical Android device is required.

---

## 1. Why the previous integration failed

The previous milestone treated TypeScript build success, unit tests, and the existence of `*MobileContent` components as proof of a working Android app.

On a real Capacitor WebView those signals were insufficient:

1. **Blank pages on every non-dashboard tab** were caused by a **React maximum-update-depth crash**, not missing routes.
2. **Status / gesture bar overlap** came from V3 chrome CSS that was designed for the prototype frame (fake status/gesture bars) and never consumed Capacitor `SystemBars` CSS inset variables in app mode.
3. **Auth clipping / duplicate Sign in** came from nesting full-viewport `AuthScreenShell` inside `MobileAuthShell` (double layout) plus a second Sign-in link inside `AdminRegisterForm`.

Dashboards appeared to “work” because **admin/employee home screens do not call `useMobileChrome({ … })`**. Almost every other route does — so they hit the crash path immediately after navigation.

---

## 2. Confirmed root causes

### P0 — Blank pages (`Maximum update depth exceeded`)

**File:** `src/mobile/integration/MobileChromeContext.tsx` (pre-fix)

```ts
useLayoutEffect(() => {
  if (!ctx || !patch) return
  ctx.setChrome(patch)
  return () => ctx.setChrome({ /* clear */ })
}, [ctx, patch?.title, patch?.subtitle, patch?.hideNav, patch?.stickyFooter])
```

**Mechanism:**

1. Child route calls `useMobileChrome({ title })`.
2. Effect calls `setChrome` → `chrome` state changes.
3. Context `value` is recreated (`useMemo(..., [chrome])`) → **`ctx` identity changes**.
4. Effect depends on `ctx` → cleanup clears chrome → effect sets chrome again → infinite loop.
5. React aborts with **Maximum update depth exceeded** → WebView content goes blank while the shell may still flash.

**Secondary chrome bug (same file):** Provider reset on `location.pathname` ran in a parent `useLayoutEffect` *after* child chrome effects, wiping titles on every navigation. Fixed by removing pathname reset and relying on consumer cleanup.

**Evidence pattern (manual device):** Dashboard OK → tap Attendance / Salary / Employees / Companies / etc. → blank content. Matches “only pages that publish chrome fail.”

**Expected console / logcat signature:**

```text
Error: Maximum update depth exceeded. This can happen when a component
repeatedly calls setState inside componentWillUpdate or componentDidUpdate.
…
```

Stack would point into `MobileChromeContext` / `useMobileChrome` / route `*MobileContent`.

> Note: This agent session did not capture live logcat (ADB not on PATH). The loop was reproduced with a Vitest provider-tree test that fails under the old dependency pattern and passes after the fix.

### P0 — Safe-area / system bar overlap

| Layer | Pre-V3 working behavior | Broken V3 behavior |
|-------|-------------------------|--------------------|
| Capacitor | `SystemBars.insetsHandling: 'css'` sets `--safe-area-inset-*` | Still configured correctly |
| App tokens | `:root --safe-top/bottom` → `.app-shell__top/bottom` | V3 `.m3-app-bar` / `.m3-bottom-nav` used **fixed prototype heights** (`--m3-status-h`, `--m3-gesture-h`) and hid fake bars in `mode="app"` |
| Auth | `auth-screen` padded with insets | Nested inside `.m3-body--auth` with `min-height: 100dvh` → clip + empty space |

**Fix:** Apply `var(--safe-top/bottom/left/right)` once on `.m3-app-bar`, `.m3-bottom-nav`, `.m3-sticky-foot`, `.m3-sheet`, and `.m3-body--auth`. Add `auth-screen--embedded` to disable duplicate viewport padding when nested in V3 auth shell. Keep `EdgeToEdge.enable` — do not disable edge-to-edge to hide the bug.

### P1 — Duplicate registration Sign in

`RegisterMobileContent` / login register tab used:

- `AuthScreenShell` footer: “Already have an account? Sign in”
- `AdminRegisterForm variant="screen"` also rendered the same link (`!compactSwitch && !gate`)

**Fix:** Suppress form switch for `variant="screen"`; pass `hideHeader` + `compactSwitch` from mobile shells that already own title/footer.

---

## 3. Why previous tests did not detect the failures

| Check that passed on `af70151` | Why it missed the bug |
|-------------------------------|------------------------|
| `tsc` / Vite build | Compile-time only; infinite effects are runtime |
| Existing Vitest suite | No provider tree exercising `useMobileChrome` + `NativePageSwitch` |
| “39 MobileContent components” | File existence ≠ route mount under Capacitor |
| Capacitor sync / assembleDebug | Packages whatever JS is built; does not open WebView |
| Backend 69 tests | Unrelated to React chrome |

---

## 4. Architectural corrections (changed files)

| Area | Files |
|------|--------|
| Chrome loop + equality | `src/mobile/integration/MobileChromeContext.tsx` |
| Route error UI | `src/mobile/integration/MobileRouteErrorBoundary.tsx` |
| Layouts wrap Outlet | `AdminMobileLayout.tsx`, `EmployeeMobileLayout.tsx`, `PlatformMobileLayout.tsx` |
| Safe-area CSS | `src/mobile/styles/m3-tokens.css`, `src/styles/auth-screen.css` |
| Auth embed + duplicate footer | `AuthScreenShell.tsx`, `AdminRegisterForm.tsx`, `NativeLoginExperience.tsx`, auth `*MobileContent`, `AuthCallbackPage.tsx`, `RegisterPage.tsx` |
| Sticky footer stability | `SalaryDetailMobileContent.tsx` |
| Platform overview chrome | Removed erroneous `useMobileChrome` from `PlatformDashboardMobileContent.tsx` (kept brand header) |
| New regressions | `mobile-chrome.runtime.test.tsx`, `auth-footer.runtime.test.tsx`, `m3-safe-area.runtime.test.ts` |

---

## 5. Route-by-route runtime verification

### Lab evidence (this session)

| Method | Result |
|--------|--------|
| Vitest: chrome publish without max-depth | **Pass** |
| Vitest: salary/attendance chrome routes | **Pass** |
| Vitest: error boundary instead of blank | **Pass** |
| Vitest: NativePageSwitch mobile branch | **Pass** |
| Vitest: single Sign in on register pattern | **Pass** |
| Vitest: safe-area CSS tokens present | **Pass** |
| Connected Android device / emulator WebView | **Unavailable** (`adb` not installed on agent host) |

### Manual checklist for device QA (required)

Mark each only after observing real content (not an empty body):

**Administrator:** Dashboard · Attendance · Salary · Salary detail · Employees · Employee detail · Reports · Expenses · Expense detail · Requests · Organization · Settings hub · Attendance types / leave bonus · Appearance · Profile  

**Employee:** Home · Attendance · Salary · Expenses · Requests · Settings · Profile · Appearance · About · Updates  

**Platform:** Overview · Companies · Users · Plans · Permissions · Audit · Settings · More sheet  

**Auth:** Login · Register (one Sign in) · Forgot / Reset · OAuth callback shell  

**Chrome:** Header clears status icons · Bottom nav clears gesture / 3-button bar · Keyboard does not permanently hide primary actions  

---

## 6. Safe-area verification

| Requirement | Implementation |
|-------------|----------------|
| Single source of truth | Capacitor CSS vars → `:root --safe-*` → V3 chrome |
| No content under status icons | `.m3-app-bar { padding-top: var(--safe-top) }` |
| No content under gesture bar | `.m3-bottom-nav` / sticky foot / sheets use `max(..., var(--safe-bottom))` |
| Auth no double padding | `auth-screen--embedded` + `.m3-body--auth` insets |
| Edge-to-edge retained | `MainActivity` still calls `EdgeToEdge.enable` |
| No hardcoded status height | No device-specific px for status bar |

---

## 7. Before / after screenshots

User-provided rejection screenshots (device) showed blank bodies and status-bar collision on `af70151`.

This session has **no new device screenshots** (no ADB). After installing the corrected APK, capture:

1. Admin Attendance with list visible  
2. Login with logo + “Welcome back” fully on-screen  
3. Register with a single Sign in link  
4. Bottom nav above system gesture inset  

---

## 8. Newly added regression tests

| File | What it guards |
|------|----------------|
| `src/mobile/integration/mobile-chrome.runtime.test.tsx` | No max-update-depth; chrome titles publish; error boundary; NativePageSwitch |
| `src/mobile/integration/auth-footer.runtime.test.tsx` | Exactly one Sign in link for screen + shell pattern |
| `src/mobile/styles/m3-safe-area.runtime.test.ts` | `--safe-*` wired into app bar, bottom nav, auth body |

Frontend runtime suite: **39 tests passing** (was 30 + release scripts).

---

## 9. Remaining limitations

1. **Manual Android acceptance still required** — this report does not claim device QA passed.  
2. Expense detail **proof upload / heavy export** remains desktop-weight on the full page; mobile covers funds, lines, status.  
3. Primary tab routes that still publish `useMobileChrome({ title })` show **sub-page chrome** (back + title) instead of the brand app bar — functional, may need product polish for prototype parity.  
4. Visual pixel parity vs `/dev/mobile-prototypes` not re-audited on device in this pass.  
5. OAuth redirect scheme remains `com.attivro.attendance://` (shared with production) for Supabase.

---

## 10. Corrected debug APK details

| Item | Value |
|------|--------|
| Package | `com.attivro.attendance.debug` |
| Launcher label | **Attivro DEV** |
| APK path | `d:\ATD\atd-frontend\android\app\build\outputs\apk\debug\app-debug.apk` (~5.46 MB) |
| Build timestamp | 2025-12-19T13:26:06+05:30 (local assembleDebug) |
| Production signing / release config | **Unchanged** |
| Merge to main / production publish | **Not done** |

### Regression commands re-run

| Check | Result |
|-------|--------|
| `npm run build` | Pass |
| `npm run lint` | Pass (warnings only) |
| `npm test` (frontend) | Pass — 39 Vitest + 4 release script |
| `npm test` (backend) | Pass — 69 |
| `npm run cap:sync` | Pass |
| `assembleDebug` | Pass |

### Install

```text
adb install -r d:\ATD\atd-frontend\android\app\build\outputs\apk\debug\app-debug.apk
```

---

## Bottom line

The integration failed because a **shared chrome context bug crashed nearly all non-home routes at runtime**, while safe-area and auth nesting issues produced the visible system-bar and registration defects. Those failures are fixed in architecture and covered by new runtime tests. **Ship readiness still depends on your manual Attivro DEV acceptance pass.**
