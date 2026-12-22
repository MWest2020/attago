# Attago

Attago ("need to get in shape?") is a calisthenics app for adults: a daily bodyweight plan,
every exercise shown by an animated figure, a video clip or a 3D athlete, and a guided workout timer, in
Dutch and English. Mark builds it in the open: it started in Google AI Studio (Gemini), and every
merge to `main` turns into a new Android APK and a new web demo. Google Play is being prepared:
[docs/how-to/play-store.md](docs/how-to/play-store.md).

## Try it

- **Android APK (always the newest build):**
  https://github.com/MWest2020/attago/releases/latest/download/attago.apk
- **Web demo (any phone or desktop browser):** https://attago.pages.dev
  (the landing page is at https://attago.pages.dev/#site)
- All builds: https://github.com/MWest2020/attago/releases

## Install the APK on Android

1. Open the APK link above on the phone and download `attago.apk`.
2. Open the download. Android asks to allow installing apps from this source (the browser or the
   Files app): allow it, go back and tap **Install**.
3. If Play Protect warns about an unknown developer: **More details** → **Install anyway**.
4. A newer build installs over the old one the same way, and your progress stays.

## Run it locally

Needs [bun](https://bun.sh) (or `npx --yes bun@1.4.5 <args>` on a host without it).

```
bun install
bun run dev        # http://localhost:3000
bun run lint       # typecheck
bun run build      # dist/
bun run smoke      # Playwright smoke test of dist/ (after a build)
```

Build the APK yourself (needs JDK 21, the Android SDK and Node 22 for the Capacitor CLI):

```
bun run android                     # builds dist/ and copies it into android/
cd android && ./gradlew assembleDebug
# the APK: android/app/build/outputs/apk/debug/app-debug.apk
```

A debug APK is signed with a different key than the released one, so it does not install over the
release build (uninstall first). Release signing is in
[docs/how-to/release.md](docs/how-to/release.md#signing).

## The pipeline, in short

`.github/workflows/ci.yml` runs on every PR and every push to `main`: install with the frozen
lockfile, typecheck, build, a check that no API key ships, a Playwright smoke test on a phone and a
desktop, and the APK. A PR also gets a preview at `https://<branch>.attago.pages.dev`. A merge to
`main` publishes https://attago.pages.dev and a new APK release. There is no manual release step.
The details, rollback and signing: [docs/how-to/release.md](docs/how-to/release.md).

## Working with AI Studio

AI Studio may keep building the app, but **it syncs to the branch `studio`, never to `main`**:

1. In AI Studio, sync (push) to this repository on the branch **`studio`**.
2. The workflow `.github/workflows/studio-pr.yml` opens a PR `studio` → `main` (or keeps the
   open one up to date) and CI runs on it. Until the repo setting *Settings → Actions → General →
   Allow GitHub Actions to create and approve pull requests* is on, the workflow cannot open the
   PR itself: it still starts CI and its run shows the link to open the PR
   (https://github.com/MWest2020/attago/compare/main...studio?expand=1).
3. Merge only when CI is green, with **Create a merge commit** (for `studio` only; other PRs are
   squashed). That keeps `studio` in `main`'s history, so the next PR shows only the new sync.
   Never force-push over `main`.
4. Every AI Studio sync so far (8 and 10 Dec) broke the same two things, so **CI now repairs
   them in its own run** and still builds the APK and the demo, with a yellow warning on the run:
   - `bun.lock`: AI Studio rewrites it and drops the pipeline's dependencies (Capacitor, the
     bundled fonts, Playwright). CI regenerates it from `package.json` (artifact `bun-lock`).
   - images: AI Studio's photos arrive at 600+ KB each. CI recompresses every JPEG over 300 KB to
     quality 82.
   The warning means the repo still holds the broken files: in a PR, restore `bun.lock` from
   `main` (keep `package.json`), run `bun install`, recompress the images, and push. If
   `capacitor.config.ts`, `android/` or `.github/` changed, restore them from `main` too; CI does
   not repair those.
5. CI fails on GoFundMe in the app (it belongs on Instagram only) and on an image that stays over
   300 KB after the recompression.

After a merge, the next AI Studio sync should start from the new `main`, so the two do not drift.
The `app/`, `build.gradle.kts`, `settings.gradle.kts` and `gradle/` at the root are AI Studio's own
Android template; the pipeline does not build them (the app that ships is in `android/`).

## Privacy

- No analytics, tracking or ad SDKs. Your plan and progress stay on the device (`localStorage`).
- The app makes no requests outside itself: the fonts and images are bundled, and the smoke test
  fails on any outside request.
- The privacy policy (Dutch and English): https://attago.pages.dev/privacy
  (`public/privacy.html`).
- No API keys in the client: the web build and the APK are public, and CI refuses a Google/Gemini
  key in them.
  A future AI feature would go through a small server that holds the key.

## Contributing and rules

How the code is laid out and the rules for changes (for people and coding agents):
[AGENTS.md](AGENTS.md).

## Licence

To be decided: the repository has no licence yet, so all rights are reserved for now.
