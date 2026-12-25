# ✦ Isorail — Metro Journey Planner for India

**Pick two stations in any of the 19 Indian cities with an open metro and see which train to take, where to change, how long it takes and what it costs. Read the trip on a street map, a line diagram or a WebGPU 3D model, then let live navigation follow you along it.**

[![Live Site](https://img.shields.io/badge/🚇_Live_Site-isorail.vercel.app-10295c?style=for-the-badge&logo=vercel&logoColor=white)](https://isorail.vercel.app/)
[![Next.js](https://img.shields.io/badge/Next.js-16.5-black?style=for-the-badge&logo=next.js)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19.3-blue?style=for-the-badge&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![TypeGPU](https://img.shields.io/badge/WebGPU-TypeGPU-7c3aed?style=for-the-badge)](https://docs.swmansion.com/TypeGPU/)

---

[![Isorail landing page](https://cdn.jsdelivr.net/gh/Priyanshu0007/CDN@8858d3a784e69673ebd65a46dcf80a86a3b1df0e/isorail/isorail-landing.png)](https://isorail.vercel.app/)

*Landing page — a working planner beside a line diagram that lights up the answer.*

---

## 📋 Table of Contents

- [Screenshots](#-screenshots)
- [Key Features](#-key-features)
- [Cities](#-cities)
- [Tech Stack](#️-tech-stack)
- [Architecture Overview](#️-architecture-overview)
- [Project Structure](#-project-structure)
- [Pages](#️-pages)
- [REST API](#-rest-api)
- [Getting Started](#-getting-started)
- [Add a City](#-add-a-city)
- [Design System](#-design-system)
- [Data and Honesty](#-data-and-honesty)

---

## 📸 Screenshots

### 🗺️ Journey Planner
[![Route on the street map](https://cdn.jsdelivr.net/gh/Priyanshu0007/CDN@8858d3a784e69673ebd65a46dcf80a86a3b1df0e/isorail/isorail-route.png)](https://isorail.vercel.app/delhi/map?from=airport&to=noida-electronic-city)

*The chosen route is redrawn in each line's own colour while the rest of the network fades. The panel gives time, fare, platforms and every change.*

### 🏛️ 3D City Model
[![3D model of Delhi with landmarks](https://cdn.jsdelivr.net/gh/Priyanshu0007/CDN@8858d3a784e69673ebd65a46dcf80a86a3b1df0e/isorail/isorail-3d-places.png)](https://isorail.vercel.app/delhi/map?view=3d)

*The network as a model on a table, drawn with TypeGPU. Zoom in and well-known places stand up beside their nearest stations.*

### 🧭 Live Navigation
[![Live navigation in 3D](https://cdn.jsdelivr.net/gh/Priyanshu0007/CDN@8858d3a784e69673ebd65a46dcf80a86a3b1df0e/isorail/isorail-navigation.png)](https://isorail.vercel.app/)

*One question at a time: what do I do next, and when do I get there? The card takes the colour of the line you are on.*

### 🚉 Line Diagram
[![Trip on the line diagram](https://cdn.jsdelivr.net/gh/Priyanshu0007/CDN@8858d3a784e69673ebd65a46dcf80a86a3b1df0e/isorail/isorail-diagram.png)](https://isorail.vercel.app/delhi/map?from=airport&to=noida-electronic-city&view=diagram)

*The same trip on a schematic of horizontals, verticals and 45° diagonals.*

### 🏙️ 19 Cities
[![City switcher](https://cdn.jsdelivr.net/gh/Priyanshu0007/CDN@8858d3a784e69673ebd65a46dcf80a86a3b1df0e/isorail/isorail-cities.png)](https://isorail.vercel.app/mumbai)

*The city switcher, with a landmark for each city.*

### 🌙 Dark Mode
[![Mumbai route in dark mode](https://cdn.jsdelivr.net/gh/Priyanshu0007/CDN@8858d3a784e69673ebd65a46dcf80a86a3b1df0e/isorail/isorail-dark.png)](https://isorail.vercel.app/mumbai/map?from=andheri-west&to=bandra-kurla-complex)

*The planner at night, on a Mumbai trip that needs two operators' tickets.*

### 📱 On a Phone

| Planning a trip | Following it |
| :---: | :---: |
| <img src="https://cdn.jsdelivr.net/gh/Priyanshu0007/CDN@8858d3a784e69673ebd65a46dcf80a86a3b1df0e/isorail/isorail-mobile.png" alt="Trip on a phone" width="300"> | <img src="https://cdn.jsdelivr.net/gh/Priyanshu0007/CDN@8858d3a784e69673ebd65a46dcf80a86a3b1df0e/isorail/isorail-mobile-navigation.png" alt="Live navigation on a phone" width="300"> |

---

## 🚀 Key Features

- **Three views of one network**: a MapLibre street map, an SVG line diagram and a WebGPU 3D model. Search, trips and picked lines carry over between them.
- **Fastest or fewest changes**: Dijkstra's algorithm over stations and lines, counting interchanges, walks between stations and through trains.
- **Live navigation**: matches the rider's location to the trip's track, notices when they board, and carries on by the timetable when the signal is lost underground.
- **Location stays on the device**: the nearest station and the rider's place on the trip are worked out in the browser and never sent to the server.
- **Fast station search**: by partial name or station code, fully usable from the keyboard.
- **Shareable addresses**: the trip, route mode, open line and view all live in the URL.
- **Honest numbers**: every fare and time says whether it is the operator's own or an estimate.
- **Installable**: a web app manifest and icons put it on a phone's home screen.

---

## 🌆 Cities

869 stations across every Indian city with a metro open to passengers in December 2026:

| City | Lines | Stations | City | Lines | Stations |
|------|:-----:|:--------:|------|:-----:|:--------:|
| Agra | 1 | 6 | Kolkata | 5 | 55 |
| Ahmedabad | 4 | 54 | Lucknow | 1 | 21 |
| Bengaluru | 4 | 88 | Meerut | 1 | 12 |
| Bhopal | 1 | 8 | Mumbai | 6 | 77 |
| Chennai | 3 | 52 | Nagpur | 2 | 37 |
| Delhi | 11 | 275 | Navi Mumbai | 1 | 11 |
| Hyderabad | 3 | 57 | Patna | 1 | 4 |
| Indore | 1 | 16 | Pune | 3 | 46 |
| Jaipur | 1 | 11 | Kochi | 1 | 25 |
| Kanpur | 1 | 14 | | | |

---

## 🛠️ Tech Stack

### Core Framework

| Technology | Version | Role |
|------------|---------|------|
| [Next.js](https://nextjs.org) | `16.5` | App Router, Cache Components, route handlers |
| [React](https://react.dev) | `19.3` | UI library |
| TypeScript | `5.x` | Strict typing |
| [Tailwind CSS](https://tailwindcss.com) | `4.3` | Styling, with tokens in CSS |

### Maps & Graphics

| Technology | Version | Role |
|------------|---------|------|
| [MapLibre GL](https://maplibre.org) | `6.22` | Street map |
| [OpenFreeMap](https://openfreemap.org) | — | Basemap tiles, light and dark |
| [TypeGPU](https://docs.swmansion.com/TypeGPU/) | `0.12` | WebGPU pipelines and shaders for the 3D view, in TypeScript |
| [wgpu-matrix](https://github.com/greggman/wgpu-matrix) | `3.4` | Camera maths |

### Data & UI

| Technology | Version | Role |
|------------|---------|------|
| [Zod](https://zod.dev) | `4.6` | Validation |
| [Lucide React](https://lucide.dev) | `1.91` | Icons |
| Google Fonts | — | `Geist` for the planner, `Anek Latin` for headlines, `Geist Mono` for station codes |

---

## 🏗️ Architecture Overview

```
              ┌──────────────────────────────────────────────┐
              │                   Browser                    │
              │   Street map   ·   Diagram   ·   3D model    │
              │   (MapLibre)       (SVG)         (WebGPU)    │
              │                                              │
              │   Live navigation: location stays in here    │
              └──────────────────────┬───────────────────────┘
                                     │  /api/{city}/…
                                     ▼
              ┌──────────────────────────────────────────────┐
              │            Next.js route handlers            │
              └──────────────────────┬───────────────────────┘
                                     ▼
              ┌──────────────────────────────────────────────┐
              │           Metro engine (src/lib/metro)       │
              │     routing · fares · search · diagrams      │
              └───────────┬──────────────────────┬───────────┘
                          │                      │ Delhi only,
                          │ always               │ when it answers
                          ▼                      ▼
              ┌───────────────────────┐  ┌───────────────────┐
              │  Bundled city data    │  │   DMRC's planner  │
              │  (one folder a city)  │  │  and line status  │
              └───────────────────────┘  └───────────────────┘
```

### Key Architectural Decisions

- **One folder per city**: stations, lines, fares, copy and an optional live source sit together in `src/lib/metro/cities/<id>/`. Nothing outside it names a city.
- **Data is checked at build time**: every city is validated and prerendered, so incomplete data fails `pnpm build` instead of reaching a rider.
- **Bundled network first**: trips are planned from the app's own dataset, so Isorail keeps working when an operator's site does not.
- **Live data is a bonus**: DMRC's backend often blocks servers. After a failure it is left alone for two minutes and answers fall back to labelled estimates.
- **Diagrams for free**: a city without a hand-drawn diagram gets one worked out from its coordinates.
- **WebGPU is optional**: 3D is offered only where the browser has a working adapter, and falls back to the diagram.

---

## 📁 Project Structure

```
Isorail/
├── src/
│   ├── app/
│   │   ├── [city]/
│   │   │   ├── (marketing)/      # The city's landing page
│   │   │   └── map/              # The journey planner
│   │   │       ├── _components/  # Maps, search, trip and navigation cards
│   │   │       └── _lib/
│   │   │           ├── model/    # 3D view: camera, meshes, shaders, renderer
│   │   │           └── nav/      # Live navigation: location, trip plan, guide
│   │   ├── api/                  # REST API
│   │   └── gpu/                  # WebGPU smoke test
│   ├── components/               # Shared by two or more routes
│   └── lib/
│       └── metro/                # Routing, fares, search, diagram layout
│           └── cities/           # One folder per city
├── scripts/                      # Icon generator, map worker copy
├── AGENTS.md                     # Conventions, and how to add a city
├── DESIGN.md                     # The visual system
└── PRODUCT.md                    # What the app does and where its data comes from
```

---

## 🗺️ Pages

| Route | Description |
|-------|-------------|
| `/` | Opens the city chosen last, or Delhi on a first visit |
| `/{city}` | The city's landing page, with a planner on a line diagram |
| `/{city}/map` | The journey planner |

The planner's address takes `from`, `to`, `mode`, `line` and `view` (`diagram` or `3d`), for example [`/delhi/map?from=airport&to=noida-electronic-city&view=3d`](https://isorail.vercel.app/delhi/map?from=airport&to=noida-electronic-city&view=3d).

---

## 🔌 REST API

`GET /api` lists the endpoints. The UI reads all its data through them.

| Endpoint | Returns |
|----------|---------|
| `/api/cities` | Every city, with its centre and the size of its network |
| `/api/{city}/network` | Operators, lines, stations, walks and the diagram |
| `/api/{city}/lines` | Every line with its colour, terminals and station count |
| `/api/{city}/lines/{id}` | One line with its stations in running order |
| `/api/{city}/stations?q=&line=&limit=` | Station search by name, town or code |
| `/api/{city}/stations/{id}` | One station with its lines and neighbours |
| `/api/{city}/stations/nearby?lat=&lng=&limit=` | Stations closest to a point |
| `/api/{city}/places` | Well-known places, each with its nearest station |
| `/api/{city}/journey?from=&to=&mode=&live=` | Route, time and fare; `source` says if they are official |
| `/api/{city}/status` | Live service status per line, where it is available |

```bash
curl "https://isorail.vercel.app/api/delhi/journey?from=rajiv-chowk&to=botanical-garden"
```

---

## 💻 Getting Started

### Prerequisites

- Node.js `22.22+` or `24.15+`
- [pnpm](https://pnpm.io) `11`

### Installation

```bash
# Clone the repository
git clone https://github.com/Priyanshu0007/Isorail.git
cd Isorail

# Install dependencies (this also copies MapLibre's worker into public/)
pnpm install

# Start the development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). There are no environment variables to set.

### Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start the development server |
| `pnpm build` | Check every city's data and build for production |
| `pnpm start` | Serve the production build |
| `pnpm lint` | Run ESLint |
| `pnpm typecheck` | Run the TypeScript compiler |

Before you finish a change, run `pnpm lint`, `pnpm typecheck` and `pnpm build`.

---

## ➕ Add a City

It takes one folder of data and one line of code:

1. Copy `src/lib/metro/cities/agra/` to a folder named after the new city.
2. Fill in its lines, stations, fares and copy.
3. Add it to `CITIES` in `src/lib/metro/cities/index.ts` and run `pnpm build`, which lists anything missing or wrong.

The pages, API, city list and all three maps follow by themselves. The full steps are under "Add a city" in [AGENTS.md](AGENTS.md).

---

## 🎨 Design System

- **Planner**: follows Google Maps conventions. The street map is quiet grey so the metro's line colours are the only strong colour on screen, with white floating sheets on top. Light by day and dark at night.
- **Landing page**: station signage. White ground, a deep blue band (`#10295c`), Anek Latin headlines and the real line colours.
- **Never by colour alone**: a line's colour is always paired with its name or code.
- **Reduced motion**: route drawing, camera glides and the train ride are skipped when the visitor asks for less motion.

[DESIGN.md](DESIGN.md) has every token and component.

---

## 📊 Data and Honesty

Isorail is not run by, or connected to, any metro operator.

- Delhi's stations come from DMRC; its fares, times and platforms are official whenever DMRC's planner answers.
- Fares for Ahmedabad, Jaipur, Chennai, Noida's Aqua Line and Mumbai's Line 3 are the operators' published ones.
- Elsewhere, stations and track lengths come from OpenStreetMap, checked against Wikipedia, and fares follow published slabs or fare guides. The app labels these as estimates.

[PRODUCT.md](PRODUCT.md) lists the source for each city.

---

**Built with ♥ by [Priyanshu Gupta](https://priyanshu0007.vercel.app)**

[![GitHub](https://img.shields.io/badge/GitHub-Priyanshu0007-181717?style=flat-square&logo=github)](https://github.com/Priyanshu0007)
[![Portfolio](https://img.shields.io/badge/Portfolio-Live-22c55e?style=flat-square&logo=vercel)](https://priyanshu0007.vercel.app)
