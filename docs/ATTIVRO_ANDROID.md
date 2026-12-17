# Attivro Android pilot (Capacitor)

Single APK includes **admin** and **employee** flows (same routes as the web app).

| Item | Value |
|------|--------|
| App name | Attivro |
| Package ID | `com.attivro.attendance` |
| Download page (web) | `/download` |

## Prerequisites (Windows)

1. [Android Studio](https://developer.android.com/studio) (SDK Platform 34+).
2. Set **JAVA_HOME** to Android Studio’s bundled JDK (17+).
3. Production API over **HTTPS** — set at build time (see env below).

## Configure API URL for the app

The mobile build bakes in `VITE_API_URL`. Use **`.env.production.local`** (not committed) — `npm run build:mobile` merges **production** env with optional `.env.mobile.local` overrides:

```env
VITE_API_URL=https://api.your-domain.com
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_APP_SIGNUP=1
```

Supabase **Redirect URLs** must include **`com.attivro.attendance://auth/callback`** (primary) and optionally `https://localhost/#/auth/callback` for Google login in the APK. Rebuild the APK after manifest changes (`npm run cap:sync` then Android Studio).

Deploy the **backend** with default `BLOCK_SELF_SERVE_BOOTSTRAP=false` so new Google/email users get a profile after Supabase sign-in. Set `BLOCK_SELF_SERVE_BOOTSTRAP=true` only to hard-block while tenant work is in progress.

**Safe area / status bar:** `capacitor.config.ts` uses `SystemBars.insetsHandling: 'css'` with `viewport-fit=cover`. Rebuild/sync after config changes (`npm run cap:sync`).

Backend **CORS** must include the Android WebView origin:

```env
CORS_ORIGIN=https://attendance.your-domain.com,https://localhost,capacitor://localhost
```

(`https://localhost` is the default Capacitor Android scheme.)

## Build & run (debug)

```bash
cd atd-frontend
npm ci
npm run android
```

This runs `build:mobile`, `cap sync android`, and opens Android Studio. Use **Run** on a device or emulator.

## Release APK (pilot sideload)

1. In Android Studio: **Build → Generate Signed App Bundle / APK → APK**.
2. Create or reuse a **keystore** — store passwords safely; you need the **same key** for Play Store later.
3. Copy the release APK to `public/releases/attivro-x.y.z.apk`.
4. Update `public/releases/attivro-release.json` (`version`, `versionCode`, `apkFileName`, `notes`).
5. Deploy the web app (Vercel) so **Download** page serves the new file.

Or from CLI after syncing:

```bash
cd android
./gradlew assembleRelease
```

(Configure signing in `android/app/build.gradle` — see Android docs.)

## Web download page

Users open your site → **Get the Android app** on login, or go to `/download`.

APK files are gitignored (large binaries). CI or manual upload adds them to hosting `public/releases/` on deploy.

## Scripts

| npm script | Action |
|------------|--------|
| `npm run build:mobile` | Typecheck + Vite build into `dist/` |
| `npm run cap:sync` | Build + `cap sync` |
| `npm run cap:android` | Sync + open Android Studio |
| `npm run android` | Alias for `cap:android` |

## Troubleshooting

- **Blank screen after login:** Check `VITE_API_URL` was set for the mobile build; API must be reachable from the phone.
- **CORS errors:** Add `https://localhost` to backend `CORS_ORIGIN`.
- **Routing 404 on refresh:** Native app uses **hash URLs** (`#/admin`); no extra config needed.
- **Cleartext HTTP:** Not enabled by default — use HTTPS for the API.
- **Android Studio: “Cannot find a Java installation … languageVersion=17”:**
  1. Android Studio → **Settings → Build, Execution, Deployment → Build Tools → Gradle**.
  2. **Gradle JDK** → pick **jbr-17** (JetBrains Runtime 17) or install JDK 17.
  3. Or download Temurin 17, set `JAVA_HOME`, then **File → Sync Project with Gradle Files**.
  4. Click **Install required toolchain** in the Build error banner if shown.