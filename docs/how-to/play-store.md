# Attago on Google Play

Attago is on Google Play: production build 36, version 0.1.0
(https://play.google.com/store/apps/details?id=work.westerweel.attago). The steps below are the
route it took, kept as the record of the texts and form answers; a later release follows the
[agent] steps in sections 5 and 6.
**A store release needs Mark's word** (AGENTS.md, Rules): nothing here uploads by itself, and an
agent submits nothing to Play without his yes for that version.

Who does what: steps marked **[Mark]** need Mark's Play Console login (the account, payments,
declarations). Steps marked **[agent]** an agent can do through the Play Developer API once the app
exists and the service account has access to it (step 2).

## 0. What is ready

- **The AAB** (Play takes only Android App Bundles): every CI run with the signing key builds one
  next to the APK, the artifact `attago-aab` of the run (a zip with `attago.aab` inside). Its version
  code is the CI run number, so every newer run is higher. CI never uploads it.
- **The upload key** is the Attago release key (docs/how-to/release.md, Signing):
  `~/.config/attago/attago-release.jks` on the agent host, alias `attago`, passwords in
  `~/.config/attago/keystore.env`, and the repo secrets `ATTAGO_KEYSTORE_B64`,
  `ATTAGO_KEYSTORE_PASSWORD`, `ATTAGO_KEY_PASSWORD`. Certificate SHA-256:
  `18:EA:DC:B9:D9:F1:81:5D:AC:87:A3:F3:4F:0A:32:DF:80:E8:D3:3B:56:A2:EF:49:57:24:F5:F2:D9:CB:FE:3D`.
- **Graphics** in `docs/store/`: `icon-512.png` (512x512), `feature-graphic-1024x500.png`, and
  phone screenshots at 1080x1920 in `docs/store/screenshots/nl/` and `docs/store/screenshots/en/`
  (four each). Regenerate: `node scripts/brand-assets.mjs` (icon, splash, feature graphic) and
  `bun run build && node scripts/store-screenshots.mjs` (screenshots).
- **Privacy policy:** https://attago.pages.dev/privacy (`public/privacy.html`, Dutch and
  English, shipped with every merge to main).
- **The texts** for the listing: section 4.

## 1. Create the app [Mark]

In the Play developer account that also has Bazibo (an organisation account, so no 12-tester
closed test is needed before production):

`play.google.com/console` → **Home** → **Create app**

| Field | Value |
|---|---|
| App name | `Attago` |
| Default language | `Nederlands – nl-NL` |
| App or game | `App` |
| Free or paid | `Free` (a free app can still sell an unlock later; a paid app can never become free) |
| Declarations | tick *Developer Program Policies* and *US export laws* |

→ **Create app**.

## 2. Give the service account access [Mark]

The service account in `~/.config/bubbels/play-service-account.json`
(`bazibo-release@bazibo-release.iam.gserviceaccount.com`) belongs to the same Play developer
account, so it can be given this app too:

`play.google.com/console` → **Users and permissions** → the row `bazibo-release@…` → **Manage** →
tab **App permissions** → **Add app** → tick `Attago` → **Apply** → tick *Release apps to testing
tracks*, *Release to production, exclude devices, and use Play App Signing*, *Manage testing tracks
and edit tester lists*, *Manage store presence* → **Apply** → **Save changes**.

(If the row already has those as *Account permissions*, it covers every app and nothing needs
adding.) From then on an agent can upload builds and store texts with the API; it still asks Mark
before each release.

## 3. App content: the declarations [Mark]

`play.google.com/console` → **Attago** → left menu **Policy and programs** → **App content**. Each
item → **Start** (or **Manage**) → answer → **Save**:

| Item | Answer |
|---|---|
| Privacy policy | `https://attago.pages.dev/privacy` |
| App access | *All or some functionality is restricted*: "The first 7 days are free. After that, starting a workout needs the one-time purchase `full_unlock`; no login." |
| Ads | *No, my app does not contain ads* |
| Content rating | email `mark@westerweel.work`, category *All other app types*; every question *No* (no violence, sexual content, bad language, drugs, gambling; users cannot talk to each other or share content; no location sharing), except *digital purchases*: **Yes** (the €1 unlock) → **Submit**. Expected: PEGI 3 / Everyone |
| Target audience and content | age group *18 and over* only; *Does your app unintentionally appeal to children?* *No* |
| News app | *No* |
| Data safety | *Does your app collect or share any of the required user data types?* **No**. (Everything stays on the device in `localStorage`, the app itself makes no network requests, there is no account; Google Play handles the payment, which Google does not count as data the app collects; Play does not count data that never leaves the device as collected.) Then **Next** → **Save** |
| Government app | *No* |
| Financial features | *My app doesn't provide any financial features* |
| Health apps | tick *Activity and fitness* (exercise plans and a workout timer); nothing else; no Health Connect |
| Advertising ID | *No* (no advertising ID; the app has no ad or analytics SDK and only the INTERNET and BILLING permissions) |

Why the Data safety answer is "No": `src/` stores the profile, the figure, language, theme,
reminder settings, visit count and the feedback form in `localStorage` only; the feedback form does
not send anything; `mailto:` links open the user's own mail app; the smoke test fails on any request
outside the app; the APK asks for INTERNET and BILLING only and has `allowBackup="false"`. If the app ever sends
anything (an AI feature, counting devices per code), this answer and `public/privacy.html` change first.

## 4. The store listing [Mark, or agent once step 2 is done]

`play.google.com/console` → **Attago** → **Grow users** → **Store presence** → **Store settings**:
category `Health & Fitness`, contact email `mark@westerweel.work` → **Save**.

`play.google.com/console` → **Attago** → **Grow users** → **Store presence** → **Main store
listing** (Dutch, the default language):

**App name** (max 30): `Attago: dagelijkse workout`

**Short description** (max 80):
`Elke dag een korte workout met je eigen lichaamsgewicht. Geen account, geen ads.`

**Full description** (max 4000):

```
Zin om fit te worden? Attago geeft je elke dag een korte training met je eigen lichaamsgewicht, afgestemd op hoe jij leeft.

• Een plan voor vandaag: kies hoe intensief, hoe lang en op welk niveau. Zit je veel, sta je de hele dag of ben je vaak onderweg? Het plan houdt er rekening mee, met extra aandacht voor houding, rug en mobiliteit.
• Elke oefening in beeld: als bewegende figuur, videoclip of 3D-atleet, met de spieren die je gebruikt. Kies zelf hoe je sporter eruitziet.
• Een begeleide workout: druk op GO en de timer neemt je door elke set, met korte aanwijzingen voor de juiste houding.
• Lichaamsgewicht of kettlebell: train zonder spullen, of voeg een kettlebell toe.
• Nederlands en Engels, licht en donker thema.

De eerste 7 dagen zijn gratis. Daarna start je je workouts met één eenmalige aankoop: geen abonnement.

Privacy voorop: geen account, geen advertenties, geen tracking. Je plan en je instellingen blijven op je telefoon.

Attago geeft algemene oefeningen en is geen medisch advies. Heb je klachten of een blessure, overleg dan eerst met een arts of fysiotherapeut.
```

Graphics on the same page: **App icon** `docs/store/icon-512.png`, **Feature graphic**
`docs/store/feature-graphic-1024x500.png`, **Phone screenshots** the four files in
`docs/store/screenshots/nl/` (in order 1 to 4) → **Save**.

English: on the same page **Manage translations** → **Add your own translations** →
`English (United Kingdom) – en-GB` → **Apply**, then switch the listing language to en-GB:

**App name**: `Attago: daily workout`

**Short description**: `A short bodyweight workout every day. No account, no ads, no tracking.`

**Full description**:

```
Need to get in shape? Attago gives you a short bodyweight workout every day, fitted to the way you live.

• A plan for today: choose how hard, how long and at what level. Do you sit a lot, stand all day or travel often? The plan takes it into account, with extra attention for posture, back and mobility.
• Every exercise shown: as an animated figure, a video clip or a 3D athlete, with the muscles you use. Choose how your athlete looks.
• A guided workout: tap GO and the timer takes you through every set, with short cues for good form.
• Bodyweight or kettlebell: train with no gear, or add a kettlebell.
• Dutch and English, light and dark theme.

The first 7 days are free. After that, one single purchase keeps your workouts going: no subscription.

Privacy first: no account, no ads, no tracking. Your plan and your settings stay on your phone.

Attago gives general exercises and is not medical advice. If you have pain or an injury, check with a doctor or physiotherapist first.
```

Screenshots: the four in `docs/store/screenshots/en/` → **Save**.

## 5. Internal testing first [Mark: the first upload]

1. Download the AAB: the newest green run of `ci` on main
   (https://github.com/MWest2020/attago/actions/workflows/ci.yml?query=branch%3Amain) → artifact
   **attago-aab** → unzip → `attago.aab`.
2. `play.google.com/console` → **Attago** → **Test and release** → **Testing** → **Internal
   testing** → tab **Testers** → **Create email list** → name `Attago testers`, add the Google
   account(s) of the phones → **Save changes**.
3. Same page, tab **Releases** → **Create new release**. Under **App signing** Play asks to choose
   the signing key: **Use Google-generated key** (Play App Signing; Google keeps the app signing
   key, our Attago key becomes the upload key the moment the first AAB is uploaded).
4. **Upload** → `attago.aab` → release name stays as filled in (`<build> (0.1.0)`) → release notes
   (`<nl-NL>Eerste testversie.</nl-NL>`) → **Next** → **Save and publish**.
5. Tab **Testers** → **Copy link** under *How testers join your test*. Open it on the phone with
   that Google account → **Accept invite** → **Download it on Google Play**.
   The sideloaded APK (signed with the Attago key) and the Play version (signed by Google) differ,
   so **uninstall the sideloaded Attago first**; Android refuses to install over it otherwise.

Later internal builds [agent, with Mark's yes per build]: upload the next `attago.aab` to the
internal track with the API (`edits.bundles.upload` + `edits.tracks.update` track `internal`), as
Bazibo's fastlane lane `android internal` does.

## 6. Production [Mark]

Only after internal testing looks good and Mark says go:

`play.google.com/console` → **Attago** → **Test and release** → **Production** → tab
**Countries / regions** → **Add countries / regions** → `Netherlands`, `Belgium` (or all) →
**Add** → tab **Releases** → **Create new release** → **Add from library** → the build tested in
internal testing → **Add to release** → release notes → **Next** → **Save** → left menu
**Publishing overview** → **Send changes for review**.

Review of a new app usually takes a few days. Promoting a later build [agent, with Mark's yes] is
`edits.tracks.update` on track `production` with that version code (staged rollout possible).

Before production, the €1 unlock (section 7) has to work on a phone from the internal track.

## 7. The €1 unlock [Mark]

The app sells one product through Google Play (`src/access/playBilling.ts`, the same way as Bazibo
and Cortibo). Play Console allows products only after a build with the BILLING permission has been
uploaded, so do step 5 first.

1. `play.google.com/console` → **Attago** → **Monetise with Play** → **Products** → **One-time
   products** → **Create one-time product**: product ID `full_unlock` (exactly; it can never be
   changed), name `Volledige versie`, description `Alle begeleide workouts, één keer betalen.`,
   purchase option type **Buy**, price `€ 1,00` → **Activate**.
2. Console home → **Settings** → **License testing** → add the testers' list from step 5 → **Save
   changes**. Testers pay with a test card and are not charged.
3. Install Attago from the internal test link (not the APK from GitHub: Google Play sells nothing to
   that one) and buy the full version from the Menu. Then uninstall, install again and check that the
   app is open without paying.

What to know:

- The 7 free days are counted on the phone; clearing the app's data starts them again.
- A phone where Google Play never offered the product (the APK from GitHub) is not locked after the
  7 days: there would be no way to pay.
- A refund in Play Console locks the app again the next time it reaches Google Play.
- A `BZB1.` code from Bazibo or Cortibo opens Attago too, checked on the phone. Devices are not
  counted yet: `api.westerweel.work` must first know the app (`attago` in `NETNL_BAZIBO_APP_LIMITS`,
  MWest2020/internetnl-cli docs/reference/bazibo-store-claim.md), and then `public/privacy.html` and
  Data safety change before the app sends anything. The same page lists what is needed to give an
  Attago buyer a code for the other apps.
