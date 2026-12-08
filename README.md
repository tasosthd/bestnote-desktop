# BestNote Desktop

Electron client for the BestNote web app (Windows + macOS). Plain JS ES modules, no bundler.
The renderer is the web UI (`web/`, vendored from `tasosthd/bestnote` `public/`), copied and patched into `app/renderer` at build time.

## Setup / run
```
npm install
npm start          # copies web UI, launches Electron
npm run lint
npm test           # Playwright-for-Electron (needs a display; on Linux: xvfb-run -a npm test)
npm run web:update # re-vendor the web UI from GitHub
npm run api:probe -- https://your-host   # re-check API.md against a live backend
```
Env overrides: `BESTNOTE_API` (backend), `BESTNOTE_USER_DATA`, `BN_NO_UPDATE=1`, `BN_DEBUG=1`.

## Build
```
npm run dist       # current OS (mac: dmg+zip universal; win: NSIS x64+arm64)
npm run dist:mac | dist:win | dist:mas   # dist:mas sets BN_MAS=1 (hides purchase UI)
```
dmg must be built on macOS, NSIS on Windows (or Linux with wine). Use CI.

## Sign and notarize
- macOS: `CSC_LINK`, `CSC_KEY_PASSWORD`, plus `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `TEAM_ID`. Notarization (`build/notarize.cjs`) is skipped when these are absent.
- Windows: `WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD`.

## Release
Automatic: every push to `main` (except `*.md` only changes, or a `[skip ci]` commit) runs lint, picks the next patch version from the latest tag, builds on macOS and Windows, and publishes a GitHub Release. The in-app updater offers it right away and installs it silently. Nothing to tag by hand. To start one manually, use Actions → release → Run workflow. Set the signing secrets as repo secrets (`MAC_CSC_LINK`, `MAC_CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `TEAM_ID`, `WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD`). Note there is no review gate: a broken commit on `main` ships.

## Architecture
- Main owns windows, menus, tray, updater, deep links (`bestnote://`), secure storage, and the sync gateway.
- Renderer loads `app://bestnote`; `/api/*` is proxied through main (persistent partition, correct Origin, `sid` cookie). Silent re-login from safeStorage on 401.
- Durable outbox with backoff; notes are never dropped locally before the server confirms. Sync on launch, focus and every 60 s.
- Locked notes keep the web format (`LOCK1:` PBKDF2 250k + AES-256-GCM); the server only sees ciphertext.
- Security: sandbox, contextIsolation, no nodeIntegration, strict CSP, navigation/`window.open` blocked, https-only external links, single instance.

## Done
Window state, native menus, tray, dock menu, jump list, quick-note global shortcut (Ctrl/Cmd+Shift+Space), launch at login, print to PDF, drag-in attach, Alt-drag export, spellcheck context menu, Stripe Checkout/portal via system browser with plan refresh on focus or `bestnote://billing/return`, Touch ID (mac) and Windows Hello (via WinRT through PowerShell), offline mirror + attachment cache, sync indicator, MAS flag.

## Deferred / risks (honest list)
- Unsigned Windows builds trigger SmartScreen; macOS builds must be notarized or Gatekeeper blocks them.
- Windows Hello is implemented via PowerShell/WinRT and was **not tested on real Windows**; failure falls back to the note password.
- Vibrancy, Mica, traffic lights, titleBarOverlay, Touch ID, dmg/NSIS builds and the updater were **not verifiable in the Linux build sandbox**; test on real machines.
- The live Railway host was unreachable from the sandbox; API.md was captured from a local run of the real `server.js`. Run `npm run api:probe` to confirm.
- Windows has no native share sheet in Electron: it gets a Copy / Email / Save menu.
- Native menus are English only. Offline attachment upload is deferred (attachments need a connection).
- Optional server tweak: have the Stripe success/cancel URL redirect to `bestnote://billing/return` for instant refresh; otherwise the plan refreshes on window focus.
