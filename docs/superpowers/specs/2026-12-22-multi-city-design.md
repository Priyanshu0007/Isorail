# Multi-city Isorail

**Why:** Isorail only knew Delhi. It should serve metros across India, and adding one should be cheap.

**Now:** Delhi (with Noida's Aqua Line), Jaipur (Pink Line, 11 stations) and Agra (Yellow Line, 6 stations).

## What riders get

- Every city has a home page (`/jaipur`) and a planner (`/jaipur/map`). `/` opens the last city picked in the switcher, Delhi the first time. Old links (`/map?…`, `/?from=…`) still open Delhi.
- A city switcher sits in the landing header and in the planner's search card.
- Search, trips and "nearest station" stay inside one city. Someone near another city's metro is told so.
- Street map, diagram and 3D view work in every city.

## How it is built

- One folder per city in `src/lib/metro/cities/`, holding a `CityDefinition`: stations, lines, operators with fare tables, diagram, places, copy, and an optional live source. One list in `cities/index.ts`.
- Nothing outside a city's folder names a city. Pages and API routes take `[city]`.
- `defineCity` data is checked when it loads. `pnpm build` prerenders every city, so incomplete data fails the build.
- A city without a hand-drawn diagram gets one sketched from its coordinates, so it works from day one.

## Approaches considered

1. **A folder per city behind one interface (chosen).** All of a city in one place, checked at build time.
2. **City checks in the existing code.** Quicker for two cities, harder with each one after.
3. **A database.** More than a few small networks that rarely change need.

## Honesty rules

An operator is `published` only when both its fares and run times are its own tables (NMRC, JMRC). Everything else is labelled as an estimate (UPMRC, and DMRC when its planner doesn't answer). Only open stations are listed.

## Checks

- 505 Delhi trips, taken before the refactor, give the same answers after it.
- `pnpm lint`, `pnpm typecheck` and `pnpm build` pass.
- Each city's pages and views are looked at on a phone and a desktop.
