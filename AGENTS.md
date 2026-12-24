# AGENTS.md

**What this is:** Attago ("need to get in shape?"), a calisthenics app for adults: a daily
bodyweight plan, exercises shown by an animated figure, a guided workout timer. Mark builds it in
the open; it started in Google AI Studio (Gemini), and AI Studio may keep pushing to this repo.
The app is called Attago everywhere a user sees it (AI Studio's sync of 10 Dec renamed the header
and the page title; a few code comments still say "Combat Calisthenics").

## Layout

- `src/` is the app: React 19 + TypeScript + Tailwind 4, built by Vite into `dist/`.
  `src/App.tsx` (state, layout), `src/components/` (screens, modals, the exercise animator),
  `src/config/workoutProgram.ts` (the plan), `src/data/translations.ts` (Dutch and English text).
  Images in `src/assets/images/` are copied unbundled into `dist/src/assets/` (`vite.config.ts`).
- `android/` is the Android app that ships: Capacitor 8 wrapping `dist/` (`capacitor.config.ts`,
  app id `work.westerweel.attago`, name Attago). `bun run android` builds and copies the web app in.
- `app/`, `build.gradle.kts`, `settings.gradle.kts`, `gradle/` at the root are **AI Studio's own
  Android template** (a "Hello Android" Compose stub with Firebase). The pipeline does not build it;
  leave it alone so AI Studio keeps working, and never put the app's code there.
- `tests/smoke.mjs` is the Playwright smoke test of `dist/`.
- Phones: below Tailwind's `sm` (640 px) the app is full screen (`sm:` classes in
  `src/components/PhoneFrame.tsx` and `src/App.tsx`: a compact header with a hamburger button that
  opens Menu as a drawer, Daily Plan and My Life as two tabs in a bottom bar and by swiping);
  from `sm` up it is the phone mock-up showcase. `safe-pad` (`src/index.css`) keeps content clear
  of the system bars in the APK. The smoke test checks the tabs and the hamburger on a 412 and a
  360 px phone (visible, on screen, not covered) and opens the drawer.
- `src/components/LandingSite.tsx` is a landing page inside the same build, shown at `#site`
  (the Website button in the Menu drawer); the APK always starts in the app.
- Exercises show as the animated figure (default), a clip (`src/assets/videos/`, one per exercise,
  sex and body type) or the 3D athlete. Captions on the clips: `src/utils/clipPhases.ts`.
- Images: the avatars in `src/assets/images/` are recoloured in a canvas
  (`src/utils/recolorStudioImage.ts`). They ship in the APK, so keep them small: JPEG quality ~82,
  under 300 KB each. AI Studio's originals are 10x larger: CI recompresses any JPEG over 300 KB in
  its own run (with a warning) and fails only if one stays above; recompress them in the repo too.
- Branding: `scripts/brand-assets.mjs` renders the launcher icons and splash screens in
  `android/app/src/main/res/` and the Play graphics in `docs/store/` from the wordmark (Barlow
  Condensed, `#0B0C0A`, `#EA580C`); `scripts/store-screenshots.mjs` the Play screenshots from
  `dist/`. Google Play route, texts and form answers: `docs/how-to/play-store.md`.
- `public/privacy.html` is the privacy policy (attago.pages.dev/privacy, the Play listing
  links it). Change it before the app starts to collect or send anything.
- `README.md` is for people: what Attago is, the links, install, and the AI Studio route
  (AI Studio syncs to the branch `studio`; `.github/workflows/studio-pr.yml` opens the PR).
- `.github/workflows/ci.yml` is the whole pipeline; `docs/how-to/release.md` explains it.
- Roadmap: `docs/reference/roadmap.yml` (shown on westerweel.work/nu/; mark an item done only with
  evidence, in the same PR).

## Commands

Package manager is **bun** (`bun.lock` is the lockfile AI Studio keeps too; CI runs
`bun install --frozen-lockfile`, so add dependencies with `bun add`, never npm). AI Studio
rewrites `bun.lock` from its own dependency list and drops ours (Capacitor, `@fontsource`,
Playwright). CI then regenerates `bun.lock` from `package.json` in its run (warning, artifact
`bun-lock`) and builds on; the repo still needs `bun.lock` restored from main and `bun install`. On a host without
bun: `npx --yes bun@1.4.5 <args>`.

```
bun install
bun run dev        # http://localhost:3000
bun run lint       # tsc --noEmit (the typecheck)
bun run build      # dist/
bun run smoke      # Playwright smoke test of dist/ (build first)
bun run android    # build + copy into android/; then: cd android && ./gradlew assembleDebug
```

The smoke test starts one headless Chromium with a capped JS heap. On the shared agent host, run
it in a memory-capped scope (`systemd-run --user --scope -p MemoryMax=1500M bun run smoke`), one
browser at a time. Capacitor 8's CLI needs Node 22 (`npx -p node@22 node node_modules/@capacitor/cli/bin/capacitor sync android`).
The APK needs JDK 21 and the Android SDK; CI has both, the agent host does not.

## Rules

- **Secrets.** Nothing secret ships: the web build and the APK are public. No API key in `src/`,
  `.env` values are never baked in (no `define`/`import.meta.env` with a key). CI fails on a
  Google/Gemini key pattern in `dist/`. A future AI feature calls Gemini through a small server
  proxy that holds the key, never from the client (issue labelled `waiting-on-mark`).
- **Privacy.** Adults, fitness data stays on the device (`localStorage`). No analytics, tracking or
  ad SDKs, no Firebase in the shipped app, no third-party requests: the fonts are bundled
  (`@fontsource/*`, imported in `src/main.tsx`). The smoke test fails on any request outside the app. If an AI Studio push brings the Google Fonts
  `<link>` back into `index.html`, the build drops it (`strip-google-fonts` in `vite.config.ts`).
  The APK asks for INTERNET and Google Play's BILLING only (CI checks the permissions) and has `allowBackup="false"`.
- **GoFundMe only on Instagram,** never in the app; the only payment in the app is the €1 unlock.
- **The €1 unlock** (`src/access/`, Mark 22 Dec 2026) works like Bazibo's: Google Play Billing, product
  `full_unlock`, no receipt server, plus a `BZB1.` code checked offline. 7 free days, then starting a
  workout needs it. Only Google Play or a code with a valid signature opens it; never fake it. In the
  app the price comes from Google Play, and no text, link or button points to another way to pay (so
  the `#site` page, which says €1, does not open there). The web demo is open and sells nothing.
- **No store submission** without Mark asking for it. Sideloaded APKs and the demo site only.
- **Public sites:** only `attago.pages.dev` (and its PR previews) and `attago.nl`, the custom domain on
  the same Pages project that Mark asked for on 23 December 2026. Both `noindex` via
  `public/_headers` until Mark says search engines may show them. No other domain or public site
  without Mark's explicit "mag openbaar".
- **Signing:** the release key lives outside the repo (`~/.config/attago/` on the agent host) and in
  the repo secrets `ATTAGO_KEYSTORE_B64`, `ATTAGO_KEYSTORE_PASSWORD`, `ATTAGO_KEY_PASSWORD`
  (alias `attago`, set in the workflow). Never commit a `.jks`/`.keystore` (`.gitignore` refuses them). Losing the
  key means every phone has to uninstall once before the next APK installs.
- Work in a branch and a PR; CI must be green; squash-merge. The one exception: the AI Studio PR
  `studio` → `main` is merged with a merge commit, so `studio` stays in main's history.
