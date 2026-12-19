# Mobile redesign — root-cause investigation (Dec 2025)

## Evidence from device screenshots vs repository

| Signal in your screenshots | What it implies |
|----------------------------|-----------------|
| Appearance subtitle: *"Theme, density, **text size**, and motion on this device"* | `AppearancePage.tsx` **non-native** copy. On `release/1.0.7`, native subtitle is *"Theme, density, and motion"*. |
| Appearance uses nested `THEME` / `DENSITY` glass cards with `appearance-choice` rows | Renders `AppearanceSettingsPanel`, not `NativeAppearancePanel` (`m-pref-segment`). |
| Reports: centered icon cards + `FILTERS` panel | Pre-1.0.7 `report-tile--card` layout. 1.0.7 uses `m-report-list` / `m-report-row` when `isNativeApp()` is true. |
| Dashboard shows full salary technical paragraph | Hidden only via `html[data-native="true"] .dash-period-hint` in `mobile-native.css`. |

**Conclusion:** The APK you tested was almost certainly packaged with the **1.0.6-era frontend** (`main` at `d808e43`), not `release/1.0.7` (`cbb6037`).

## Git / release state

- `release/1.0.7` contains mobile-native work and **versionCode 9 / versionName 1.0.7**.
- `main` was **not** merged with `release/1.0.7` at investigation time.
- Android bundled web assets are **not** committed under `android/app/src/main/assets/`; CI runs `npm run build:mobile` + `npx cap sync android` before `assembleRelease`.

If the verify workflow ran on branch `release/1.0.6` with pin `1.0.6` / `8`, the artifact cannot include 1.0.7 JS/CSS.

## Build pipeline verification (local)

- `npm run build` output CSS contains **152** `data-native` selector occurrences (`mobile-native.css` bundled).
- `Capacitor.isNativePlatform()` sets `data-native="true"` synchronously in `initNativeShell()` before splash hide.
- No `server.url` remote loading in `capacitor.config.ts` — APK uses packaged `dist/`.

## Why the 1.0.7 approach still failed product goals

Even when installed correctly, the redesign was:

1. **Mostly CSS overrides** on the same desktop DOM (panels, glass cards, large headers).
2. **Few structural branches** — only Appearance, Reports, Settings hub class names.
3. **Competing global styles** — `index.css`, `app-polish.css`, `mobile-admin.css` unchanged for desktop but still apply on native without replacing layout.

So the app could ship 1.0.7 code and still **look** like the screenshots, with only minor padding changes.

## Verify on device (still required)

Before closing the packaging hypothesis:

1. On the phone: **Settings → App updates** (or About) — note **versionName** and **versionCode**.
2. Compare to the GitHub verify workflow inputs (**branch** + `pin_version` / `pin_version_code`).
3. Optional: unzip the APK and inspect `assets/public/assets/index-*.js` for strings such as `m-report-row` (1.0.7) vs only `report-tile--card` (1.0.6).

## Recommended path

1. Dedicated `src/mobile/` presentation layer (not CSS patches on desktop DOM).
2. **Prototype V2** at `/dev/mobile-prototypes` (iframe 393×852) — approval before production wiring.
3. No APK / main merge until explicit visual sign-off.