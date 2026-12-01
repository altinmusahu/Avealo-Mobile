# Avealo-Mobile

Avealo Home runs on iOS, Android, and the web with Expo SDK 58, Expo Router, and TypeScript.

## Run with Expo Go

Use Node.js 22.13 or newer on the Node 22 LTS line, or Node.js 24.3 or newer on the Node 24 LTS line. Install a build of [Expo Go that supports SDK 58](https://expo.dev/go?sdkVersion=58) on your phone.

```sh
npm ci
npm start
```

Keep your computer and phone on the same Wi-Fi network. Scan the terminal QR code with Expo Go on Android or with the Camera app on iOS. On a physical iPhone, sign in to the same Expo account in Expo Go and in the CLI (`npx expo login`). If your network blocks connections between devices, run `npm run start:tunnel` and scan its QR code. The tunnel URL is reachable over the internet while the server runs.

## Run and build for the web

From the project folder, install dependencies with `npm ci`, then run:

```sh
npm run web
```

Open the localhost URL printed by Expo. You can also press `w` in an existing interactive Expo terminal to open the web app.

Run `npm run build:web` to export the production site to `dist/`. Run `npx expo serve` to preview that build locally.

## Project structure

- `src/app/` contains file-based routes and the root layout. `src/app/api/[...path]+api.ts` forwards the web build's API calls to avealo.com (no CORS in the browser).
- `src/features/<feature>/` holds each feature's screens, `components/`, `viewModels/` (hooks with the screen's state and actions) and `lib/` (pure helpers): `auth`, `home`, `destinations`, `checkout`, `esims`.
- `src/services/` calls the API, one folder per area (`api`, `auth`, `catalogue`, `checkout`, `account`). Screens never call `fetch` themselves: page → viewModel → service.
- The API URL lives in `app.json` → `expo.extra.apiUrl`.
- Use component state for screen-local behavior and extract shared code when another feature needs it.

Run `npm run lint` and `npm run typecheck` before committing.
