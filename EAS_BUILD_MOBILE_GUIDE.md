# Getting Your EAS Build — Mobile Phone Guide

## Why the token keeps failing
EAS Build uses a personal access token from your Expo account.
The token must be copied **in full** — it's typically 60–80 characters long.
On mobile, partial copies are the most common cause of "invalid token".

---

## Step 1 — Create a free Expo account (if you don't have one)

Open this URL in your mobile browser:
**https://expo.dev/signup**

Fill in username, email, password → Create account.

---

## Step 2 — Generate an access token

Open this URL (replace YOUR_USERNAME with your actual Expo username):
**https://expo.dev/accounts/YOUR_USERNAME/settings/access-tokens**

Or navigate there manually:
1. Log in at expo.dev
2. Tap your profile picture / avatar (top right)
3. Tap **Account settings**
4. Scroll down to **Access tokens**
5. Tap **Create token**
6. Name it anything (e.g. "replit")
7. Tap **Create**
8. **IMPORTANT**: Tap the token to select ALL of it, then Copy

The token looks like this (example format):
```
B5xKp2mNqR8vTwYdJfLs3HgUeAcOiZnX7Q4kVb6yDhEjCpW9rMuFlT1
```
It is one continuous string with NO spaces, about 60 characters.

---

## Step 3 — Paste it in Replit

Go back to Replit and when the secret form appears, paste the full token.

**Tip for mobile**: After pasting, scroll the text field to check both
the start and end of the pasted value are there (not cut off).

---

## Alternative: Build on your computer later

If you can't get the token to work on mobile, the app code is 100% ready.
When you get access to a computer:

```bash
cd artifacts/myanmar-karen-translator
npm install -g eas-cli
eas login          # enter your expo.dev email + password
eas init           # link to your account (one-time)
eas build --platform android --profile production
```

The build takes ~15 min and gives you a download link to the .aab file.
Upload that .aab to Google Play Console → Internal Testing.

---

## What's already done ✅

- `eas.json` configured with production profile (outputs .aab)
- `app.json` configured for Play Store (package name, permissions, SDK versions)  
- App version: 1.0.0, versionCode: 1
- Package: com.myanmarkaren.translator
- 38,268 offline phrases bundled
- Sci-Fi UI with Search, Scam Scan, Live Translate, Upload File features

The app is fully ready — only the EAS authentication step remains.
