# Google Play Store — Publishing Guide
## Myanmar Karen Translator

Everything in this guide is done **outside Replit** on your own computer (or any machine with Node.js installed), except Step 0 which stays in Replit.

---

## ✅ What's already configured (done for you in Replit)

| Item | Value |
|---|---|
| Package name | `com.myanmarkaren.translator` |
| Version name | `1.0.0` |
| Version code | `1` |
| Min Android SDK | 24 (Android 7.0+) |
| Target SDK | 35 (Android 15) |
| Permissions | INTERNET, ACCESS_NETWORK_STATE |
| Adaptive icon | ✅ |
| Splash screen | ✅ |
| `eas.json` profiles | development / preview / production |

---

## Step 0 — Download the project to your computer

In Replit, use the **three-dot menu → Download as zip**, then unzip it.  
Or clone via Git if you have a GitHub connection set up.

---

## Step 1 — Install tools on your computer

```bash
# Node.js 18+ required. Then:
npm install -g eas-cli
# or: pnpm add -g eas-cli
```

Verify: `eas --version`

---

## Step 2 — Create a free Expo account

1. Go to **https://expo.dev** → Sign up (free)
2. On your computer, log in:

```bash
eas login
# Enter your Expo email + password
```

---

## Step 3 — Link the project to your Expo account

Navigate into the Expo app folder:

```bash
cd artifacts/myanmar-karen-translator
eas init
# Choose "Create a new project" → name it "Myanmar Karen Translator"
# This writes an "extra.eas.projectId" into app.json automatically
```

---

## Step 4 — Build the Android App Bundle (.aab)

```bash
# Still inside artifacts/myanmar-karen-translator/
eas build --platform android --profile production
```

**What happens:**
- EAS uploads your code to Expo's cloud build servers (free tier available)
- Expo generates a **keystore** for you automatically and stores it securely — you don't need to manage it manually
- Build takes ~10–20 minutes
- You get a download link to the `.aab` file when done

> **Tip:** First build will ask *"Generate a new Android Keystore?"* — say **Yes**. Expo stores it; if you ever need to sign manually later, run `eas credentials`.

---

## Step 5 — Create a Google Play Developer account

1. Go to **https://play.google.com/console**
2. Pay the one-time **$25 USD** registration fee
3. Complete identity verification (takes 1–2 days)

---

## Step 6 — Create the app on Google Play Console

1. Click **"Create app"**
2. Fill in:
   - **App name:** Myanmar Karen Translator
   - **Default language:** Burmese (my) or English
   - **App or game:** App
   - **Free or paid:** Free
3. Agree to policies → **Create app**

---

## Step 7 — Fill in the Store Listing

Go to **Main store listing** and fill in:

| Field | Suggested content |
|---|---|
| Short description (80 chars) | Offline Myanmar ↔ West Pwo Karen dictionary with 38,000+ phrases |
| Full description (4000 chars) | See template below |
| App icon | Upload `assets/images/icon.png` (1024×1024) |
| Feature graphic | Create a 1024×500 banner (Canva works well) |
| Screenshots | Take 2–8 screenshots from Expo Go on a phone |
| Category | Education → Language & Dictionaries |
| Tags | translator, myanmar, karen, pwo, dictionary, offline |
| Email address | Your contact email (required) |

**Full description template:**
```
Myanmar Karen Translator is a free offline dictionary and translator app for Myanmar (Burmese) and West Pwo Karen languages.

🔤 38,000+ translation phrases — works fully offline, no internet needed
📖 Dictionary lookup in both directions (Myanmar → Karen and Karen → Myanmar)
🕐 Translation history saved on your device
✨ Optional AI translation powered by GPT-4o mini for phrases not in the dictionary
🌙 Light and dark mode

Built to support Karen language preservation and to help Myanmar and Karen communities communicate.

No account required. No data collected. Your API key (if used) stays on your device only.
```

---

## Step 8 — Upload the .aab file

1. Go to **Testing → Internal testing → Create new release**
2. Click **Upload** → select the `.aab` file downloaded from EAS
3. Fill in release notes (e.g. "Initial release")
4. Click **Save → Review release → Start rollout**

> Internal testing lets you install and test the real Play Store build on up to 100 testers before going public.

---

## Step 9 — Complete required Play Console sections

Before publishing to Production, Google requires:

- **App content** → complete the questionnaire (select: no ads, no user data collected, no sensitive permissions)
- **Data safety** → declare what data you collect (answer: none collected or shared, except "Other app activity" for local history which is not shared)
- **Target audience** → All ages (or 13+ if you prefer)
- **Content rating** → fill out the IARC questionnaire (takes 5 minutes, will rate it "Everyone")

---

## Step 10 — Publish to Production

Once internal testing passes:

1. Go to **Production → Create new release**
2. Promote your tested release
3. Set rollout to **20%** first, then increase to 100% after a few days

---

## Future updates — how to bump the version

When you add new dictionary words or fix bugs:

1. In `app.json`, increment **both**:
   - `"version": "1.0.1"` (user-visible)
   - `"versionCode": 2` (must be higher than previous, integers only)
2. Run `eas build --platform android --profile production` again
3. Upload the new `.aab` to Play Console → create a new release

---

## Quick reference — EAS commands

```bash
eas login                                          # log in to Expo
eas build --platform android --profile production  # build .aab for Play Store
eas build --platform android --profile preview     # build .apk for sideloading/testing
eas credentials                                    # manage your Android keystore
eas submit --platform android                      # submit directly to Play Store (optional)
eas build:list                                     # see all your past builds
```

---

## Common issues

| Problem | Fix |
|---|---|
| `eas: command not found` | Run `npm install -g eas-cli` |
| Build fails: workspace dependency error | Run `eas build` from inside `artifacts/myanmar-karen-translator/` not the root |
| "Package name already taken" on Play Console | The package `com.myanmarkaren.translator` is first-come — if taken, change `android.package` in `app.json` and `ios.bundleIdentifier`, then rebuild |
| Keystore lost | Run `eas credentials` to download a backup — do this before publishing |

---

*Guide generated for Myanmar Karen Translator v1.0.0 — July 2026*
