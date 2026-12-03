# Member app (Expo / React Native)

The native member app. Package / bundle id (permanent): `best.gowell.app`.
This repository is self-contained for EAS: everything it needs is committed here.

## What is in here

- `App.tsx`, `src/` — the app: auth (sign-up with emailed code, login, reset),
  gyms and day booking, bookings and the entry pass (rotating QR + typed code),
  wallet and top-up, packages/plans, notifications, profile/company/support.
  All prices, capacity and eligibility come from the API; screens never compute them.
- `shared/` — **copies, never edit.** Design tokens, pure rules and the brand
  (`frontend/packages/...`), the API contract client (`backend/packages/api`),
  and the member string files (`frontend/packages/i18n`). Refresh them with
  `npm run sync:shared` from a workspace where `frontend/` and `backend/`
  sit beside this folder, then commit the result.
- `assets/brand-mark.png` — the brand mark every icon derives from (synced).
- Start URL of the data: `extra.apiBase` in `app.json` (staging today;
  production when it exists). Native auth: the shared client sends
  `X-Client: native`, the returned Bearer token is kept in the device keystore
  (`expo-secure-store`) and nowhere else.

## Develop

```sh
npm install
npx expo start        # scan with Expo Go
npm run sync:shared   # after design/core/i18n/api changes in their home repos
npx tsc --noEmit
```

## Build and ship (Android)

```sh
npx eas-cli@latest build -p android --profile production   # AAB, store distribution
```

Signing: **Play App Signing** holds the app key at Google. Our *upload* key is
`upload-keystore.jks`, used through `credentials.json` (both gitignored, never
commit them). The same upload key signs the rescue shell in
`../mobile/android-shell`, so either project's bundle is accepted by Play.
Back both files and their password up in the company password manager; the
SHA-256 of the upload certificate is printed by:

```sh
keytool -list -v -keystore upload-keystore.jks -alias upload
```

## Play Console (owner, one-time)

1. Create the app with package `best.gowell.app`, type App, Free (see the
   deadline notice in the account: also verify contact email + phone).
2. Upload the production AAB to **Internal testing** first.
3. The future native screens replace the web-backed flows surface by surface
   (plan WS10); the package name and signing never change.
