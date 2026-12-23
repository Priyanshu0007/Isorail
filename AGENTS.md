# Isorail

A Next.js App Router app (Next 16, React 19, Tailwind CSS v4, TypeGPU), managed with pnpm.

A change is done when `pnpm lint`, `pnpm typecheck` and `pnpm build` all pass.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

`next.config.ts` turns on `cacheComponents`. Before you fetch data or read request-time values (cookies, headers, params), read `node_modules/next/dist/docs/app/getting-started/caching.md`.

## Folder structure

```
src/
  app/                        routes only: page, layout, loading, error, route.ts
    [city]/                   every city's pages
      (marketing)/            route group: the city's home page; adds nothing to the URL
      map/                    the journey planner
    <route>/
      page.tsx
      _components/            components only this route uses
      actions.ts              Server Actions for this route
  components/                 components used by two or more routes
    ui/                       design-system primitives (Button, Card, Input)
  lib/                        plain TypeScript helpers and data access
  gpu/                        TypeGPU schemas, shaders and pipelines shared by routes
  types/                      ambient .d.ts files
```

- **Colocate first.** Code starts next to the route that uses it, under a `_private` folder, which Next never routes. Move it to `src/components` or `src/lib` when a second route imports it.
- **Routing files stay thin.** A `page.tsx` or `layout.tsx` fetches data and composes components. Put logic in `lib/` and markup in components.
- **Server Components by default.** Add `"use client"` to the smallest leaf that needs state, effects or browser APIs, and pass server data to it as props.
- **Keep server code on the server.** Put `import "server-only"` at the top of any `lib/` module that touches secrets or the database.
- **Every route segment that loads data gets its own `loading.tsx` and `error.tsx`.**
- **Import through the `@/` alias** (`@/components/ui/Button`) for anything outside the current folder.
- **File names:** components are `PascalCase.tsx`; every other file is `kebab-case.ts`; folders are `kebab-case`.
- `node_modules/next/dist/docs/app/getting-started/project-structure.md` lists every special file name (`template`, `not-found`, `@slot`, `(.)intercept`). Check it before you name a file inside `app/`.

## Cities, metro data and API

Every page and endpoint belongs to a city: `/{city}`, `/{city}/map`, `/api/{city}/…`. `/` redirects to the city in the `city` cookie, or to the first in the list.

- `src/lib/metro/cities/` holds one folder per city and `index.ts`, the list. Everything known about a city is in its folder; the rest of the code is generic. Never name a city, line or operator outside `cities/` (the old-link redirects in `next.config.ts` are the exception).
- `cities/define.ts` documents every field of a `CityDefinition`. `cities/check.ts` checks each city as it is built, so `pnpm build` fails with a list of what is missing or wrong.
- The rest of `src/lib/metro/` is the engine: offline routing, fares, search, the diagram layout.
- `cities/delhi/live/` wraps DMRC's undocumented backend. It sits behind Cloudflare and often blocks servers, so a `LiveSource` returns null instead of throwing and `service.ts` falls back to the bundled network.
- The UI reads data through the REST routes in `src/app/api/`; `GET /api` lists them. Client components import types from `src/lib/metro/types.ts`, never server modules.
- `PRODUCT.md` holds the product facts and `DESIGN.md` the visual system. Read both before UI work.

### Add a city

1. Copy `cities/agra/` to `cities/<id>/` and rename its export. The `id` is the city's place in the address.
2. Fill `network.ts`: lines with a `#rrggbb` colour and station ids in running order, and stations with coordinates. List only stations that are open, and note each source and the date you checked it.
   - `trackM` holds metres of track between stations. Without it, distances (and fares by the kilometre) are guessed from straight lines.
   - `runTimesS` holds the operator's own times. `through` lists where trains carry on from one line onto another.
3. Fill `index.ts`: an icon, operators with their fares, the example trip and the copy for the home page.
   - `icon` is a landmark riders know the city by, drawn in lines on a 32 × 32 grid and standing on y = 27.
   - Fares are slabs (`by: "km"` or `"stations"`) or a station-to-station chart, which goes in `fares.ts` (see `cities/chennai/`). A line with its own ticket gets its own operator.
   - `published` is `"all"` when fares and `runTimesS` are the operator's own, `"fares"` when only the fares are, and `"none"` otherwise. The app labels the rest as estimates.
4. Redo or remove the copied extras: `diagram.ts` (without one, `sketch-diagram.ts` lays the lines out at 45° by itself, which is enough for most networks) and `places.ts` for the 3D view (`places` can be an empty list). A city can also have `phoneView` for a network too big for a phone, and `live`.
5. Add it to `CITIES` in `cities/index.ts`, then run `pnpm build`. The pages, API, city list and maps follow by themselves.
6. Look at `/<id>` and all three views of `/<id>/map`, on a phone and a desktop.

## Styling

Tailwind v4 has no `tailwind.config`: design tokens live in the `@theme` block of `src/app/globals.css`. Add a color, font or radius there once, then use its utility class (`bg-background`). Components use tokens only, never raw hex values.

## Design work

Before you build, restyle or review UI, load the matching skill from `~/.claude/skills/`:

| Task | Skill |
| --- | --- |
| Design, redesign, critique, polish or audit any screen | `impeccable` |
| Landing, marketing or company pages | `design-taste-frontend` |
| Interaction feel: press and hover states, animation, popovers | `emil-design-eng` |
| Visual details: shadows, radii, type, icons, micro-interactions | `make-interfaces-feel-better` |
| Accessibility and UX review of finished UI | `web-design-guidelines` |

A UI task is done when its review skill (`impeccable` or `web-design-guidelines`) finds no open issues on the changed screens.

## TypeGPU (WebGPU)

- Read `node_modules/typegpu/skills/typegpu/SKILL.md` before writing GPU code. It matches the installed version and routes to its references.
- `babel.config.js` runs `unplugin-typegpu/babel`, which compiles `'use gpu'` functions into WGSL. Turbopack picks it up automatically. Keep the file. If you change it, restart `pnpm dev`.
- WebGPU exists only in the browser. GPU components are client components and render inside `<Root>` and `<ClientOnly>` from `@typegpu/react`.
- `/gpu` (`src/app/gpu/`) is the smoke test: a moving gradient means WebGPU and the build plugin both work.
