# Isorail

Metro maps in 2D and 3D for iOS, Android and the web, backed by a TypeScript API.
Delhi Metro first, with every API route scoped by network so more cities can be added.

## Layout

```
apps/
  api/        Hono API, deployed to Vercel           → @isorail/api
  mobile/     Expo app (iOS, Android, web)           → @isorail/mobile
packages/
  shared/     Zod schemas, types, geo + routing      → @isorail/shared
  data/       Network data (Delhi seed subset)       → @isorail/data
```

`shared` is used by both the API and the app. The app can also run `findRoute`
locally, for example for offline routing.

## Requirements

- Node.js 22+ and pnpm 11 (`corepack enable`)
- Xcode with an iOS Simulator and/or Android Studio with an emulator, or Expo Go on a phone

## Develop

```sh
pnpm install
pnpm dev:api      # API on http://localhost:8787
pnpm dev:mobile   # Expo dev server; press i (iOS), a (Android) or w (web)
```

In development the app reaches the API through the Expo dev server's host IP, so a
phone on the same Wi-Fi works too. To point it somewhere else, set
`EXPO_PUBLIC_API_URL` (see `apps/mobile/.env.example`).

```sh
pnpm typecheck
pnpm test
pnpm build        # builds packages/* to dist/ (the API on Vercel uses these)
```

Workspace packages export their TypeScript source under the custom
`@isorail/source` condition. Metro, tsx, vitest and tsc all resolve it, so
development needs no build step. Plain Node (Vercel) uses the built `dist/`.

## API

| Endpoint | |
| --- | --- |
| `GET /v1/networks` | Networks and their sizes |
| `GET /v1/networks/:id/map` | Lines, stations (lat/lng + platform elevation), segments, bounds |
| `GET /v1/networks/:id/stations` | All stations |
| `GET /v1/networks/:id/stations/nearby?lat=&lng=&limit=` | Closest stations |
| `GET /v1/networks/:id/stations/:stationId` | One station |
| `GET /v1/networks/:id/route?from=&to=&mode=fastest\|least-interchanges` | Route with legs and interchanges |

Responses are cached at the edge (`s-maxage`). Network data only changes on deploy.

## Deploy

**API → Vercel.** New project from this repo, Root Directory `apps/api`. Vercel
detects Hono (`src/index.ts`) and Turborepo, and builds the workspace packages first.

**Web → Vercel.** A second project from the same repo, Root Directory `apps/mobile`.
`apps/mobile/vercel.json` runs `expo export --platform web` and serves `dist/`. Set
`EXPO_PUBLIC_API_URL` to the API's URL.

**iOS / Android → EAS.** From `apps/mobile`: `npx eas-cli@latest build:configure`, then
`eas build` / `eas submit`. Set `EXPO_PUBLIC_API_URL` in the EAS environment.

## Data

`packages/data/src/networks/delhi-dmrc.ts` is a **seed subset**: 4 lines and 38
central stations, with approximate coordinates and typical platform depths. Replace it
with an import from OpenStreetMap or DMRC GTFS before launch. `buildNetworkMap`
validates every network, and the tests run it.

## Next

- 3D view with `@react-three/fiber` (expo-gl on native, WebGL on web), using
  `projectToMeters` + `elevationM`
- Pan and zoom on the 2D map
- Full Delhi dataset import, then a database (Postgres + Drizzle) behind `NetworkRepository`
