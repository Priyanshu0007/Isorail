---
version: 1
slug: "src-app-map-page-tsx"
primary_target: "src/app/[city]/map/page.tsx"
related_targets: ["src/app/[city]/map/_components"]
---

# Journey planner (`/{city}/map`)

Mode: Operate. Daily commuters in Delhi, Jaipur and Agra plan a metro trip on a phone: pick start and destination, read line, direction, changes, time and fare.

Constraints: data comes only from `/api/*`; estimated fare and time are labelled; line colour always paired with the line name or code.

## Direction contract

THESIS: The map is the app. A full-bleed city map with the metro drawn on it, and one floating search card, as in Google Maps. It refuses the schematic-diagram-plus-form journey planner that DMRC ships.

OWN-WORLD: Quiet grey street map (OpenFreeMap Positron, Dark at night) so DMRC's line colours carry all the colour. White floating sheets, 16px radius, one soft offset shadow, Geist Sans with tabular figures, ink-blue accent for focus and the start marker only.

STORY: A commuter sees the whole network, types two partial names, and reads the answer (time, fare, changes, which train, which direction) without leaving the map. They swap, switch to fewest changes, or tap a station on the map to start or end there.

FIRST VIEWPORT: Phone: search card pinned at the top (start and destination fields, swap, route-mode chips), map filling the screen, route details in a bottom sheet. Desktop: the same card at top-left, 400px wide, with details stacked below it in one left column. The primary action is the destination field.

FORM: Google Maps directions layout, pinned by the brief. seed: none (pinned) "ui should be like google map where at top left corner their should be search bar kind of for destination and arrival station". Signature move: the chosen route redrawn on the map in each line's own colour while the rest of the network fades, mirrored in the panel as a vertical rail per leg in that line's colour, with a stop at every station.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
