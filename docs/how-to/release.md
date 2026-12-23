# How to release Attago

There is no release step to run by hand: **every merge to main publishes** the web demo and a new
APK, once the tests pass. Store releases (Google Play) are not part of this and need Mark's word.

## What the pipeline does (`.github/workflows/ci.yml`)

On every PR and every push to main:

1. **web**: `bun install --frozen-lockfile` (when an AI Studio sync broke `bun.lock`: regenerated
   from `package.json` in the run, with a warning; JPEGs over 300 KB are recompressed in the run
   the same way, README.md "Working with AI Studio"), the typecheck (`bun run lint`), the build (`dist/`),
   a check that no API key is in `dist/`, a check for GoFundMe in `dist/` and for images over 300 KB,
   and the Playwright smoke test (`tests/smoke.mjs`: the app loads on a Pixel 7, a 360 px phone and
   a desktop, the tabs and the Menu drawer open, an exercise and the workout start, the landing page
   `#site` loads; any script error or request outside the app fails it). Screenshots: the run's artifact `smoke-screenshots`.
2. **android**: the same `dist/` copied into `android/` (`cap sync`), then `assembleRelease` signed
   with the Attago key (a debug build when the signing secrets are missing, as in PRs from forks).
   CI checks the package name, target SDK 36, the signature and that INTERNET and Google Play's BILLING are the only permissions.
   The APK is the run's artifact `attago-apk`; the same build as an Android App Bundle for Google
   Play is the artifact `attago-aab` (signed builds only; never uploaded by CI: play-store.md).

On a PR also:

3. **preview**: `dist/` to Cloudflare Pages under the branch's alias (`https://<branch>.attago.pages.dev`,
   lowercased and shortened by Cloudflare), linked in a PR comment together with the run that holds
   the PR's APK. A PR's APK is signed with the same key and has a higher version code than the last
   main build, so after installing one, the `latest` link installs again only after the next merge.

On a push to main also:

4. **publish**: `dist/` to **https://attago.pages.dev**, and the APK to a GitHub Release
   `build-<run number>`, marked latest. Then it checks that both links serve this build and that
   the site sends `X-Robots-Tag: noindex`. The newest 15 build releases are kept.

## The links

- Web demo: `https://attago.pages.dev` (any phone or desktop browser; not indexed).
- Newest APK, always: `https://github.com/MWest2020/attago/releases/latest/download/attago.apk`
- All builds: `https://github.com/MWest2020/attago/releases`

## Install the APK on an Android phone

1. Open the APK link above on the phone (or scan a QR code of it) and download `attago.apk`.
2. Open the download. Android asks to allow installing apps from this source (the browser or the
   Files app): allow it, go back, tap **Install**.
3. Play Protect may warn about an unknown developer: tap **More details** → **Install anyway**.
4. A newer build installs over the old one the same way; progress stays (same key, higher version
   code: the CI run number).

## Roll back

- **Web:** Cloudflare dashboard → Workers & Pages → attago → Deployments → an earlier production
  deployment → **Rollback to this deployment** (instant, no CI). Or revert the commit on main.
- **APK:** revert the commit on main: CI builds a new, higher build with the old code, which
  installs over the current one and keeps the data on the phone (about 5 minutes). Installing an
  older `attago.apk` from the releases page directly needs an uninstall first (Android refuses a
  lower version code), which clears the app's data on the phone: a known gap, fine for a demo.

## Signing

The release keystore was generated on 8 Dec 2026 and lives at `~/.config/attago/attago-release.jks`
on the agent host (passwords in `~/.config/attago/keystore.env`, alias `attago`, valid 10 000 days),
and in the repo secrets `ATTAGO_KEYSTORE_B64` (the file, base64), `ATTAGO_KEYSTORE_PASSWORD` and
`ATTAGO_KEY_PASSWORD` (the alias `attago` is set in the workflow: as a secret it would mask the
word attago in every log). CI checks that a signed APK carries this certificate. Certificate SHA-256:
`18:EA:DC:B9:D9:F1:81:5D:AC:87:A3:F3:4F:0A:32:DF:80:E8:D3:3B:56:A2:EF:49:57:24:F5:F2:D9:CB:FE:3D`.

`android/app/build.gradle` signs only when all four `ATTAGO_*` variables are set (a partial set
stops the build). To sign by hand:

```
set -a; . ~/.config/attago/keystore.env; set +a
export ATTAGO_KEYSTORE=~/.config/attago/attago-release.jks
bun run android && cd android && ./gradlew assembleRelease -PattagoVersionCode=<higher than the last>
```

For Google Play this key is the upload key (Play App Signing; Google keeps the app signing key):
[play-store.md](play-store.md).

## Cloudflare

Pages project `attago` (production branch `main`) in Mark's account; the repo secrets
`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` deploy to it. Without them the Pages steps skip
and the APK still builds.

`attago.nl` (registered 23 December 2026, DNS at Cloudflare) is meant as a custom domain on this same
project: Cloudflare dashboard → Workers & Pages → attago → Custom domains. Every publish then reaches
both addresses. Keep `attago.pages.dev` working: the CI checks it and the Play listing links its
`/privacy`.
