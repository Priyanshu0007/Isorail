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
    (marketing)/              route group: shares a layout, adds nothing to the URL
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

## Metro data and API

- `src/lib/metro/` holds the Delhi Metro network (`data/delhi-dmrc.ts`) and NMRC's Aqua Line (`data/nmrc-aqua.ts`), offline routing, fares, and `dmrc/`, the wrapper around DMRC's undocumented backend. That backend sits behind Cloudflare and often blocks servers, so every DMRC call must have a fallback to the bundled network (`service.ts`).
- The UI reads data only through the REST routes in `src/app/api/`; `GET /api` lists them. Client components import types from `src/lib/metro/types.ts`, never server modules.
- `PRODUCT.md` holds the product facts and `DESIGN.md` the visual system. Read both before UI work.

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
