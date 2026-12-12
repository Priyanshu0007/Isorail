# AGENTS.md

Expo SDK 58 app (Expo Router, React Native 0.88, React 19, React Compiler, TypeScript) for iOS, Android and the web, inside the Isorail pnpm monorepo. This file is the single source of truth for how the app is organised and written. `CLAUDE.md` imports it; put new rules here so every agent sees them.

## Keep this file current

Updating this file is part of every change. A task is done only when nothing in this file has become stale because of it. Before finishing, check each trigger and edit the matching section **in the same change**:

| Your change                                                                       | Update                                    |
| --------------------------------------------------------------------------------- | ----------------------------------------- |
| Adds, moves, renames or deletes a route, screen, folder or key file under `src/` or `test/` | [Current tree](#current-tree)   |
| Adds a shared component, hook, slice, storage instance or query helper            | The tree, plus the section that covers it |
| Adds or removes a library that changes _how_ something is done                    | [Stack rules](#stack-rules)               |
| Adds or changes a package script                                                  | [Commands](#commands)                     |
| Settles a new convention with the user                                            | The section it belongs to                 |

Edit in place, and delete lines that are no longer true instead of adding notes next to them. Keep each rule in one place.

## Expo has changed: do not trust your training data

Expo ships breaking changes every SDK release. Before writing code that touches an Expo, EAS or React Native API, read the `expo` major in `package.json`, then fetch the matching docs (`https://docs.expo.dev/versions/v<major>.0.0/`) or the index at https://docs.expo.dev/llms.txt. For a third-party library, read its source in `node_modules` rather than recalling its API.

## Commands

Run from `apps/mobile` (or `pnpm --filter @isorail/mobile <script>` from the root).

| Task                                     | Command                                         |
| ---------------------------------------- | ----------------------------------------------- |
| Metro / dev server                       | `pnpm start` (root: `pnpm dev:mobile`)          |
| Local API the app talks to (port 8787)   | `pnpm dev:api` from the repo root               |
| Dev build on a device                    | `pnpm ios` / `pnpm android` (`expo run:*`)      |
| Web                                      | `pnpm web`; static export `pnpm export:web`     |
| All tests                                | `pnpm test`                                     |
| One file or folder                       | `pnpm test src/screens/Map`                     |
| Tests for uncommitted changes            | `pnpm test:changed`                             |
| Watch mode                               | `pnpm test:watch`                               |
| Coverage report (`coverage/`)            | `pnpm test:coverage`                            |
| CI run                                   | `pnpm test:ci`                                  |
| Lint                                     | `pnpm lint` (`expo lint`, ESLint 9 flat config) |
| Type-check                               | `pnpm typecheck`                                |
| Lint + type-check + tests                | `pnpm validate`                                 |
| Add a dependency                         | `npx expo install <pkg>` (never plain `pnpm add` for anything with native code or an Expo SDK version) |
| Diagnose dependencies                    | `npx expo-doctor`                               |

**Done** means `pnpm validate` passes and the change ships with tests.

Native folders are generated (Continuous Native Generation): `ios/` and `android/` are gitignored; never edit them by hand. Configure native behaviour in `app.json` and config plugins. After adding a library with native code, rebuild the dev client (`pnpm ios` / `pnpm android`); Expo Go cannot run this app (MMKV/Nitro, Pulsar and the bottom sheet are native). If `pod install` crashes with an `Encoding::CompatibilityError`, export `LANG=en_US.UTF-8` first. Android builds need `ANDROID_HOME` (usually `$HOME/Library/Android/sdk`); without it Gradle fails with "SDK location not found".

App ids for device tooling: iOS `com.anonymous.isorail`, Android `com.anonymous.isorail`.

## Folder structure

**This structure is mandatory.** Put every new file where the rules below say. If something does not fit, ask the user, then record the decision here.

Routes live in `src/app/` (Expo Router: every file is a route, `_layout.tsx` files are navigators). A route file is a one-line re-export of a screen; everything else is organised **by screen**: each screen owns its components, hooks, API calls, types and tests under `src/screens/<ScreenName>/`. Code shared by two or more screens lives in `src/common/`, and app-wide infrastructure in `src/service/`.

### Top-level layout

```
src/
├── app/           # Expo Router routes only: thin re-exports of screens, plus _layout.tsx
├── screens/       # One folder per screen (screen UI and screen-local code)
├── common/        # Reusable building blocks used by 2+ screens; knows no screen
├── service/       # App infrastructure: api, di, haptics, logger, navigation, providers, query, redux, storage
└── global.css     # Web-only CSS variables (fonts)
assets/            # Images and icons (aliased as @/assets/*)
test/              # Jest setup, shared test utils, mocks
```

### Screen template

Every screen follows this shape. Create a subfolder only when the screen needs it; do not scaffold empty ones.

```
src/screens/<ScreenName>/
├── index.tsx                   # The screen (default export)
├── types.ts                    # Screen-only types (domain types come from @isorail/shared)
├── constants.ts                # Screen constants
├── components/                 # Components used by this screen only
│   └── <Component>/
│       ├── index.tsx
│       └── __tests__/
├── hooks/                      # Hooks used by this screen only
├── api/                        # Server data via TanStack Query
│   ├── keys.ts                 # Query key factory
│   ├── mappers.ts              # Response → domain model (see Data fetching)
│   ├── queries.ts              # queryOptions + use<Thing>Query hooks
│   ├── mutations.ts            # use<Action>Mutation hooks
│   └── __tests__/
├── utils/                      # Pure functions for this screen
└── __tests__/
    └── <ScreenName>.test.tsx
```

### Current tree

```
.
├── app.json                      # Expo config (plugins, bundle ids, typed routes, React Compiler)
├── metro.config.js               # Resolves @isorail/* to TypeScript source
├── jest.config.js                # jest-expo preset, ESM packages to transform, @isorail/source condition
├── eslint.config.js              # expo flat config + import boundaries for wrapped libraries, no-console
├── src/
│   ├── app/
│   │   ├── _layout.tsx           # AppProviders → ThemeProvider → AppTabs; route ErrorBoundary (logs + ErrorState)
│   │   ├── index.tsx             # → screens/Map
│   │   └── 3d.tsx                # → screens/ThreeD
│   ├── screens/
│   │   ├── Map/                  # 2D metro map + trip planner
│   │   │   ├── index.tsx         # QueryBoundary around the network map; TripPlanner (map, RoutePanel, haptics)
│   │   │   ├── constants.ts      # DEFAULT_NETWORK_ID
│   │   │   ├── api/              # networkKeys; mappers (zod schemas from @isorail/shared); network map (persisted) + route queries
│   │   │   ├── hooks/            # useTripSelection: tap start → destination → start over
│   │   │   ├── components/       # MetroMap2D (SVG), RoutePanel (mode chips, result legs), LineBadge
│   │   │   └── __tests__/        # Map.test.tsx (fake API end to end) + fixtures.ts
│   │   └── ThreeD/               # Placeholder for the 3D view
│   ├── common/
│   │   ├── components/
│   │   │   ├── index.ts          # Barrel: every shared component is exported here
│   │   │   ├── ThemedText/       # Text with theme color + type scale
│   │   │   ├── ThemedView/       # View with a theme background
│   │   │   ├── Button/           # primary / secondary / text, loading, disabled
│   │   │   ├── BottomSheet/      # AppBottomSheet + useBottomSheet (Software Mansion ModalBottomSheet)
│   │   │   ├── Loader/           # Full-area spinner (role progressbar)
│   │   │   ├── ErrorState/       # Full-area error + "Try again"; wording from describeError
│   │   │   ├── EmptyState/       # Full-area "nothing here" + optional action
│   │   │   └── QueryBoundary/    # Loading / error / empty / data for one query
│   │   ├── hooks/                # index.ts barrel; useTheme, useColorScheme (+ .web), useHaptics
│   │   ├── helpers/              # describeError: error → { title, message }
│   │   └── utils/theme.ts        # Colors (light/dark), Fonts, Spacing, Radius, layout insets
│   └── service/
│       ├── api/                  # axios client: api.*, ApiError/toApiError, parseResponse, config (API_URL), configureApiAuth, request logging
│       ├── di/                   # AppDependencies, appDependencies, createDependencies, DependenciesProvider, useDependencies
│       ├── haptics/              # Pulsar presets behind a Haptics interface; index.web.ts is no-ops
│       ├── logger/               # createLogger / logger.child, levels, swappable sink
│       ├── navigation/AppTabs/   # Native tabs (index.tsx) and the web tab bar (index.web.tsx)
│       ├── providers/            # AppProviders: DI → Redux → PersistGate → Query → BottomSheetProvider
│       ├── query/                # queryClient (logs failures, retry policy), withCache, MMKV persister, QueryProvider, clearQueryCache, register.d.ts
│       ├── redux/                # store (persisted), rootReducer, hooks (+ createAppAsyncThunk), middleware.ts (createTestStore), migrations.ts, slices/appSlice.ts
│       └── storage/              # createStorage (MMKV / in-memory on the server), typed helpers, static/ instances + persist engines
└── test/
    ├── setup.ts                  # Mocks (Nitro, Pulsar, safe area), silent logger, per-test query cleanup
    ├── utils/renderWithProviders.tsx  # Render inside DI + Redux + Query + sheet providers
    ├── utils/fakeAdapter.ts      # fakeApi(): fake the network at the axios adapter
    └── mocks/style.js            # Stub for .css imports
```

### Placement rules

1. **Start in the narrowest scope, promote on the second user.** Code used by one screen lives in that screen's folder. When a second screen needs it, move it to `src/common/`. Move it; never copy it.
2. **Dependencies point one way:** `app → screens → common → service`.
   - `common/` never imports from `screens/`.
   - `service/` never imports from `screens/`, and from `common/` only in `service/navigation` (tab bar UI uses shared components and theme tokens).
3. **Screens do not import each other's internals.** Never reach into another screen's `components/`, `hooks/` or `api/`. If two screens share code, move it to `common/`.
4. **Routes stay thin.** A file in `src/app/` re-exports a screen (`export { default } from '@/screens/Map'`). Only `_layout.tsx` files hold code.
5. **Split large files.** A file past ~250 lines, or holding more than one exported component, becomes a folder.
6. **Platform files**: use `.web.ts(x)` / `.ios.ts(x)` / `.android.ts(x)` only when a native module has no web build (e.g. `haptics/index.web.ts`) or the UI really differs (e.g. `AppTabs`).

### Naming

| Item                      | Convention                                    | Example                                   |
| ------------------------- | --------------------------------------------- | ----------------------------------------- |
| Route file                | kebab/lowercase, as the URL                   | `src/app/index.tsx`, `src/app/3d.tsx`     |
| Screen / component folder | PascalCase with `index.tsx`                   | `Map/index.tsx`, `RoutePanel/index.tsx`   |
| Hook                      | `use<Thing>.ts`                               | `useTripSelection.ts`                     |
| Query / mutation hook     | `use<Thing>Query`, `use<Action>Mutation`      | `useRouteQuery`                           |
| Redux slice               | `<name>Slice.ts`                              | `appSlice.ts`                             |
| Test                      | `__tests__/<Name>.test.ts(x)` beside the code | `__tests__/Map.test.tsx`                  |

### Where new code goes

| Adding                          | Location                                                                         |
| ------------------------------- | -------------------------------------------------------------------------------- |
| Screen                          | `src/screens/<Name>/index.tsx` + a route file in `src/app/` (see [Navigation](#navigation)) |
| Component for one screen        | `src/screens/<Screen>/components/<Name>/`                                        |
| Component for 2+ screens        | `src/common/components/<Name>/`, exported from `src/common/components/index.ts`  |
| Server data hook                | `src/screens/<Screen>/api/queries.ts` or `mutations.ts` (promote to `src/common/` if shared) |
| Redux state                     | `src/service/redux/slices/<name>Slice.ts`                                        |
| Pure helper                     | `src/screens/<Screen>/utils/`, or `src/common/utils/` once shared                |
| Color, spacing, radius token    | `src/common/utils/theme.ts`                                                      |
| Images                          | `assets/images/`                                                                 |

Imports use the `@/` alias (`@/common/...`, `@/service/...`, `@/assets/...`); relative imports only inside one feature folder.

## Stack rules

These are hard rules. Reach for the "Use" column every time. ESLint enforces the import boundaries marked †.

| Need                                 | Use                                                                         | Instead of                                                          |
| ------------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Any server data (read or write)      | TanStack Query + `api.*` from `src/service/api`                             | `useEffect` + fetch, axios in components †, server data in Redux    |
| Response shapes                      | Zod schemas from `@isorail/shared` via `parseResponse` in `api/mappers.ts`  | `as Thing` casts, hand-written response types                       |
| Complex or cross-screen client state | Redux Toolkit slice                                                         | React Context stores, prop drilling across screens                  |
| State owned by one component         | `useState` / `useReducer`                                                   | Redux                                                               |
| Services in components, hooks, thunks| `useDependencies()`; `extra` in `createAppAsyncThunk`                       | Importing `api` / `staticStorage` / `logger` straight into screen code |
| Persisting state                     | Redux `whitelist` in `store.ts`, `withCache('persist')` for queries         | AsyncStorage, hand-written save/restore code                        |
| Simple key-value storage             | `useDependencies().storage` (typed MMKV helpers)                            | `react-native-mmkv` directly †, new MMKV instances outside `src/service/storage` |
| Haptics                              | `useHaptics()` from `src/common/hooks`                                      | `react-native-pulsar` directly †, `expo-haptics`                    |
| Bottom sheets                        | `AppBottomSheet` + `useBottomSheet` from `src/common/components`            | `@swmansion/react-native-bottom-sheet` directly †, `Modal` sheets   |
| Loading, error and empty screens     | `QueryBoundary`, or `Loader` / `ErrorState` / `EmptyState`                  | Hand-written spinners and error views per screen                    |
| Buttons                              | `Button` (`primary` / `secondary` / `text`)                                 | Styling a `Pressable` as a button in each screen                    |
| Text and surfaces                    | `ThemedText` (`type`, `themeColor`), `ThemedView` (`type`)                  | Raw `Text` / `View` with hard-coded colors                          |
| Colors, spacing, radii               | `Colors` via `useTheme()`, `Spacing`, `Radius` from `src/common/utils/theme`| Hex literals and magic numbers in components                        |
| Navigation                           | Expo Router (`Link`, `router`, `useLocalSearchParams` from `expo-router`)   | React Navigation APIs directly                                      |
| Logging                              | `logger.child('<area>')` from `src/service/logger` (or `useDependencies().logger`) | `console.*` †                                                |
| Animation                            | `react-native-reanimated` (v4)                                              | `Animated` and `LayoutAnimation` from `react-native`                |
| Gestures beyond a tap                | `react-native-gesture-handler`                                              | `PanResponder`, `onResponder*` props                                |
| Tests                                | Jest (`jest-expo`) + `@testing-library/react-native` v14                    | `react-test-renderer`, snapshot-only tests                          |

React Compiler is on (`experiments.reactCompiler`): don't add `useMemo` / `useCallback` / `memo` for performance unless profiling shows a need.

## Data fetching (TanStack Query)

Every request goes through TanStack Query, and every query/mutation function calls `api.*`. Reference implementation: `src/screens/Map/api/`.

- **`api` is injected.** Query option factories take `api: ApiClient` first; the `use<Thing>Query` hook gets it from `useDependencies()`.
- **Map every response** in the `queryFn` with a mapper built on `parseResponse(Schema, data)` and the shared zod schemas. The cache and the UI only hold validated domain models. A mismatch throws `ApiError` kind `parse`.
- **Cache mode on every query**: spread `withCache('none' | 'memory' | 'persist')`. `persist` writes the query to MMKV and survives restarts. Bump `PERSIST_BUSTER` in `cachePolicy.ts` when a persisted response shape or key changes.
- **Pass `signal`** so leaving a screen cancels the request.
- **Dependent queries** use `skipToken` (see `routeQuery`), not `enabled` plus non-null assertions.
- **Errors are `ApiError`** (typed globally in `register.d.ts`): read `error.kind` (`network | timeout | http | cancelled | parse | unknown`), `status`, `code`; word them with `describeError`. Never re-wrap.
- **Retries**: queries retry only `isRetryable` errors (no answer, or 5xx) up to twice; mutations never retry.
- **Mutations**: invalidate affected keys (from `keys.ts`) in `onSuccess`.
- **Query keys** come only from the key factory in `keys.ts` and start with the resource name.
- **Logout**: call `clearQueryCache()` (memory + MMKV) and `clearStaticStorage()`.
- **Auth**: call `configureApiAuth({ getAccessToken, onUnauthorized })` once at startup; the client adds `Authorization: Bearer` and reports 401s.
- React Native has no window focus: `QueryProvider` maps `AppState` to `focusManager`, so stale queries refetch when the app returns to the foreground.

```ts
// src/screens/Orders/api/queries.ts
export const orderQuery = (api: ApiClient, id: string) =>
  queryOptions({
    queryKey: orderKeys.detail(id),
    queryFn: ({ signal }) => api.get(`/orders/${id}`, { signal }).then(toOrder),
    ...withCache('memory'),
  });

export const useOrderQuery = (id: string) => {
  const { api } = useDependencies();
  return useQuery(orderQuery(api, id));
};
```

**Pointing at a backend**: in development the app calls the API on the dev server's host, port 8787 (`src/service/api/config.ts`). Set `EXPO_PUBLIC_API_URL` (see `.env.example`) for builds and the deployed web app.

## Redux (complex client state)

Redux holds client state that is shared across screens, has many transitions, or must persist (preferences, onboarding, session flags). Server data stays in TanStack Query; never copy it into a slice.

To add a slice:

1. Create it with `createSlice` (typed `initialState`, `selectors`) in `src/service/redux/slices/<name>Slice.ts`.
2. Add it to `combineSlices` in `src/service/redux/rootReducer.ts`.
3. Decide persistence: add its name to `whitelist` in `store.ts` to save it to MMKV. When a persisted slice's shape changes, bump `PERSIST_VERSION` and add its entry to `migrations` (both in `migrations.ts`), with a test.
4. Read and write with `useAppSelector` / `useAppDispatch` only.
5. Async work uses `createAppAsyncThunk`; take services from its `extra` argument, never by import.

## Dependency injection

`src/service/di` holds `AppDependencies` (`api`, `storage`, `logger`, `haptics`) and the real instances in `appDependencies`, the app's composition root. They reach code two ways: `useDependencies()` in components and hooks, and `extra` in thunks (wired by `middlewareOptions` in `src/service/redux/middleware.ts`). A new app-wide service is added to the `AppDependencies` interface and to `appDependencies`, nowhere else. Tests replace services with `renderWithProviders(ui, { dependencies: { haptics: fake } })` or `createTestStore(state, createDependencies({ api: fake }))`.

## Logging and errors

- Each module logs through its own scope: `const log = logger.child('orders')`. Levels: `debug` for flow (requests are already logged), `info` for user actions that matter, `warn` for recoverable failures, `error` for failures that reach the user. Pass ids and the caught error as the context object.
- Development logs everything; release builds log `warn` and up. `setLogSink` is the hook for a crash reporter.
- Already logged centrally, so do not log them again: every request and failed response (api client), every failed query and mutation (`queryClient.ts`), every render crash (the route `ErrorBoundary` in `src/app/_layout.tsx`).
- Screens show load errors with `QueryBoundary` / `ErrorState` and action errors inline with `describeError`.

## Storage (MMKV v4 on Nitro Modules)

- All instances are created in `src/service/storage` with `createStorage(id)`: MMKV on iOS/Android, `localStorage` on the web, and an in-memory store during the web static export (Node has no `localStorage`).
- `staticStorage` (typed helpers: `getString`, `setObject`, …) for plain key-value data, reached in screen code as `useDependencies().storage`.
- Redux and TanStack Query persist through `reduxPersistStorage` and `queryPersistStorage`, each on its own MMKV instance; use those paths, not new ones. `clearStaticStorage()` wipes all three.
- Tokens and secrets need an encrypted store (MMKV `encryptionKey`, with the key in `expo-secure-store`), which does not exist yet. Never store them in `staticStorage`; ask before adding one.

## Haptics (Pulsar)

`useHaptics()` returns `selection()`, `impact(strength)`, `success()`, `warning()`, `error()`. It returns no-ops when the user turned haptics off (`app.hapticsEnabled`, persisted) and on the web (Pulsar has no web module). Use `selection` for picking things, `impact` for commits and snaps, the notification trio for outcomes. Only `src/service/haptics` imports `react-native-pulsar`.

## Bottom sheet

Use `AppBottomSheet` with `useBottomSheet()` from `src/common/components`. It is a content-sized modal sheet that closes on drag, scrim tap, Back and Escape, and mounts its content only while open. Only `BottomSheet/index.tsx`, `src/service/providers` and `test/utils/renderWithProviders.tsx` import `@swmansion/react-native-bottom-sheet`. If a sheet needs something `AppBottomSheet` lacks, add a prop to it (and a test) instead of using the library directly.

```tsx
const sheet = useBottomSheet();
<AppBottomSheet visible={sheet.visible} onClose={sheet.close} title="Filters">
  …
</AppBottomSheet>
```

## Styling

- Light and dark mode: colors come from `useTheme()` (`Colors.light` / `Colors.dark`). A new color goes into both palettes in `theme.ts`, never into a component.
- `StyleSheet.create` at the bottom of the file, using `Spacing` / `Radius`; dynamic values (theme colors, insets) go in an inline array next to the static style.
- Shadows use `boxShadow`, one value for both platforms.
- Accessibility: use `role` and `aria-*` on interactive and heading elements (and `accessible` on a `View` that carries a role). Tests query by role, so this is required. `react-native-svg` drops `role`, so SVG hit targets get an `accessibilityLabel` and tests find them by label.

## Navigation

Expo Router. Adding a screen:

1. Create `src/screens/<Name>/index.tsx` with a default-exported component.
2. Add a route file in `src/app/` that re-exports it (`export { default } from '@/screens/<Name>'`). Typed routes are on, so `href`s are checked.
3. For a new tab, add a `NativeTabs.Trigger` in `src/service/navigation/AppTabs/index.tsx` **and** a `TabTrigger` in `index.web.tsx`.

## Testing (Jest + React Native Testing Library)

Every new screen, component, hook, query/mutation hook, slice and helper ships with tests in a `__tests__/` folder beside it. Test behaviour the user sees, not implementation details.

- RNTL v14: `render`, `renderHook`, `renderWithProviders` and `act` are **async**; always `await` them.
- Render through `renderWithProviders` (`test/utils/`): it gives a fresh Redux store and QueryClient (no retries) per test and returns `{ store, queryClient, dependencies }`. Seed state with `preloadedState`, swap services with `dependencies`.
- Query with `screen.getByRole(role, { name })` first, then `getByLabelText` / `getByText`; assert with `toBeOnTheScreen()`. Use `findBy*` for async results.
- Interact with `const user = userEvent.setup(); await user.press(...)`.
- Fake the network with `fakeApi(route)` from `test/utils/fakeAdapter.ts` (it swaps the axios adapter, so the real client, interceptors and error mapping run); call `restore()` in `afterEach`. Never mock `api` or TanStack Query. Pattern: `src/screens/Map/__tests__/Map.test.tsx`.
- Tests import Redux helpers from `src/service/redux/hooks`, `middleware` or `slices/*`, not the `redux` barrel (it creates the persisted store).
- `test/setup.ts` mocks Nitro (MMKV then uses its built-in in-memory mock), Pulsar and safe-area, silences the logger, and clears test QueryClients after each test (persisted queries have a 7-day gc timer that would keep Jest alive). A test that asserts on logs sets `setLogLevel` / `setLogSink` and restores both in `afterEach`.
- A new ESM-only package that Jest fails to parse goes into `transformedPackages` in `jest.config.js`.
- Only `*.test.ts(x)` files run; helpers (like `fixtures.ts`) can sit beside them in `__tests__/`.

## Device work with Argent

Use the Argent MCP tools and skills to run, inspect, test and profile the app on a simulator/emulator. Load the matching skill **before** the first device action:

| Task                                                              | Skill                                  |
| ----------------------------------------------------------------- | -------------------------------------- |
| Build/run the app, Metro problems, build failures, runtime errors | `argent-react-native-app-workflow`     |
| Boot or connect a device                                          | `argent-ios-simulator-setup` / `argent-android-emulator-setup` |
| Tap, swipe, type, screenshot, check what is on screen             | `argent-device-interact`               |
| Verify a UI change or flow works on device                        | `argent-test-ui-flow`                  |
| Save a repeatable e2e test (load before launching; recording is not retroactive) | `argent-create-e2e`     |
| E2E test from acceptance criteria / a ticket                      | `argent-qa-e2e`                        |
| JS logs, component tree, evaluate JS, React-level debugging       | `argent-metro-debugger`                |
| Slow screen, jank, re-renders, startup time (start here)          | `argent-react-native-optimization`     |
| Measure React renders / Hermes CPU                                | `argent-react-native-profiler`         |
| Native CPU, hangs, memory                                         | `argent-native-profiler`               |
| Visual before/after comparison                                    | `argent-screenshot-diff`               |
| Record a video of a flow                                          | `argent-screen-recording`              |
| Grant/deny/reset runtime permissions                              | `argent-settings-permissions`          |
| Offer the user several visual design options                      | `argent-lens`                          |

Prefer a device that `list-devices` shows already running; launch the app with `launch-app` using the app ids under [Commands](#commands). Leave simulator servers and a user-started Metro running when you finish.

## Building with EAS

`npx eas-cli@latest build` / `submit` / `update` for cloud builds, store submissions and OTA updates. Set `EXPO_PUBLIC_API_URL` in the EAS environment. Docs: https://docs.expo.dev/eas/index.md
