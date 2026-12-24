# Design

The visual system of Isorail, as built. Tokens live in `src/app/globals.css`. There are two worlds that share token names:

- **The planner** (`/{city}/map`, `src/app/[city]/map/_components/`): everything below up to "Landing page".
- **The landing page** (`/{city}`, `src/app/[city]/(marketing)/_components/`) and the "not found" page: station signage, described in "Landing page".

`LineBadge`, `StationField` and `CitySwitcher` serve both and live in `src/components/`.

## Principle

A Google-Maps-style tool: the map fills the screen and white floating sheets sit on it. The street map is quiet grey so that the metro's line colours are the only strong colour on screen. Brand lives in precision, not decoration.

## Colour

Light by day and dark at night, following the system setting. Every token is redefined under `prefers-color-scheme: dark`.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `bg` | `#e9ecef` | `#0e1114` | Behind the map while tiles load |
| `diagram` | `#ffffff` | `#0e1114` | Ground of the diagram view |
| `surface` | `#ffffff` | `#1a1e23` | Floating sheets, map casings, station fills |
| `surface-2` | `#f1f3f5` | `#23282e` | Inputs, segmented control, hover |
| `surface-3` | `#e6e9ed` | `#2c3239` | Skeletons, sheet handle, pressed |
| `ink` | `#14181d` | `#eef1f4` | Primary text, interchange rings, destination pin |
| `ink-2` | `#48515c` | `#b6bec8` | Secondary text |
| `ink-3` | `#66707c` | `#939ca7` | Placeholders, quiet icons |
| `hairline` | `#e2e5e9` | `#2d333a` | Dividers |
| `accent` | `#1d58d0` | `#7ea6ff` | Focus, start marker, the "Go here" action, selection |
| `accent-soft` | `#e7eefb` | `#1d2940` | Selected list row, text selection |
| `river` | `#c9d9e6` | `#15283a` | The city's river in the 3D view |
| `place` | `#7a4a1e` | `#e0b586` | Names of public places in the 3D view |
| `ok` / `danger` | `#1a7f45` / `#b42318` | `#5fd18e` / `#ff8a80` | Official data, disruptions, errors |

Line colours come from the data (`Line.color`), never from tokens. A line is never shown by colour alone: `LineBadge` pairs it with its code and name.

## Type

Geist Sans throughout, one family. Product scale: 26/22px for the trip time and fare, 19px for a station title, 15px for inputs and list items, 13px for secondary lines, 11px for badge codes. Times, fares and counts use tabular figures. Station codes use Geist Mono.

## Shape and depth

- Sheets have a 16px radius (`rounded-2xl`), inputs 12px, and small controls are pills.
- One elevation, `shadow-float`: a soft shadow with an offset. Sheets have no border.

## Map (MapLibre GL + OpenFreeMap)

- Basemap: OpenFreeMap Positron (light) or Dark.
- Dark basemap: motorways and runways are repainted from pure black to `surface-2`, and place names drop to 55%, so the metro stays the loudest thing on the map.
- Network: each line is a smooth curve through its stations, in its colour over a `surface` casing. Stations are `surface` dots ringed in their line colour; interchanges are larger and ringed in `ink`.
- Badges: every line carries its code badge on the map, placed where it has most room, and repeated along the line from zoom 12. A line is never identified by colour alone.
- Names: interchanges and termini at every zoom, every station from 12, or at any zoom on a network of 30 stations or fewer. Long asides in brackets are dropped on the map only.
- Hover (pointer devices): the line thickens or the station grows, and a tooltip names it. Hovering a row in the panel lights up the same thing on the map.
- Focused line: clicking a line, on the map or in the list, fades the rest to 16%, names every station beside the line and opens its station list.
- Route (the signature move): the chosen route draws itself from start to destination (900 ms, skipped under reduced motion), thicker, in each leg's line colour, with small arrows for the direction of travel. The rest of the network fades to 18%. Changes and both ends get `ink` rings and bold labels.
- Markers: the start is a `surface` dot with a thick `accent` ring; the destination is an `ink` pin; the rider's own position is a solid `accent` dot.
- If the street map can't load, the metro draws on a plain `bg` background.

## Diagram view

The planner has three views, switched by **MapViewSwitch** (top right; above the sheet on phones) and kept in the address as `view=diagram` or `view=3d`. Search, panels, trips and picked lines are the same in both.

- **DiagramMap** draws the landing page's schematic, edge to edge, on `diagram` (white by day, `bg` at night). Drag, pinch, scroll, arrow keys and plus or minus move it; a drag glides to a stop and resists past the edge. Reduced motion skips the glides.
- Lines have their full colour until a trip or a picked line fades the rest to 26%. Interchanges are ringed in `ink`, other stops are dots.
- **Walks** between two stations (Sector 52 to Sector 51) are dotted in `ink` in every view, and both stations are ringed as places to change. On a trip the walk is dotted on the map and on the steps rail, never a line colour.
- Badges sit past the free ends of each line and in gaps wide enough to hold one.
- Names keep their size while the diagram zooms and are placed again when it stops. Zoomed out, only interchanges and ends are named (every station, on a network of 30 or fewer), and a tap between stops picks the line.
- Drawing shared with the landing page lives in `src/components/SchematicTrack.tsx`, the geometry in `src/lib/metro/schematic.ts`, each city's layout in its `diagram.ts` or, without one, worked out by `cities/sketch-diagram.ts`, and name placement in `src/lib/metro/schematic-labels.ts`.
- The street map loads on first use, then waits behind the other views, so switching back is instant.
- Switching views never leaves a gap: the old view stays, and keeps working, until the new one has drawn, then one fades over the other in 220 ms (`useViewFade`). A new view calls `onDrawn` when it has something to show. Reduced motion skips the fade, not the wait.

## 3D view

The diagram as a model on a table, drawn with TypeGPU (`ModelMap`, engine in `src/app/[city]/map/_lib/model/`). It is offered only where the browser has a working WebGPU adapter: elsewhere the option is greyed out and says why, and `view=3d` shows the diagram.

- The lines lie **flat**, on the diagram's own geometry. Depth comes from the camera, soft shadows and the buildings, never from raising a line. The floor is plain: no reflections and no coloured glow.
- It opens as the flat diagram, then leans back. Drag moves it, right-drag or twist turns and tilts it, pinch, scroll and plus or minus zoom; Shift with the arrow keys turns it. Reduced motion skips the opening, the glides and the train ride.
- **Public places** are small buildings by kind, each beside its nearest station on the side where it really is. None stand at the opening zoom, and their data is only fetched on the way in: the best known come up first, then the rest, and only around the spot the rider zooms into (`ZoomSpot`), never across the whole view. On a trip or a picked line, only the places along it stand, again once the rider zooms in. "Places nearby" switches them off, and the choice is remembered.
- Place names use `place`, so they are never taken for stations. Hovering a building names it and its station; tapping it opens the station.
- A trip draws itself, then a train runs along it once, within 5 s. "Run the train again" repeats it.
- Names, badges and markers are HTML and SVG over the canvas, placed by the same code as the diagram's. It draws only when something changes, at no more than 2 device pixels per pixel.

## Navigation

One question at a time, readable at arm's length on a moving train: what do I do next, and when do I get there?

- **NavCard** takes the SearchCard's place and is painted like a station sign, in the colour of the line it is about, with `inkOn` text and the line's code. It is `ink` when it isn't about a train: on foot, off the route, arrived. It holds one instruction at 24px, one line of detail, and at most one main button. On a train it adds a strip of the stops up to the rider's own, and the next one.
- **NavFigures** heads the sheet: arrival and time left at 26px, then stops, changes and fare, then a line saying what the times go by. "End" is beside them, and its notice has an "Undo".
- **NavStops** lists every stop with its time on the lines' rail. While the rider's location doesn't say which one they are at, each is a button for "I'm at this stop".
- **LocationAsk** is a sheet, never a modal: why, "Allow location", and a way on without it. The same sheet says what to do when location is blocked, missing or far from this metro.
- **RiderMarker** is an `accent` disc with a train or footprints. A halo means it is the rider's own location, which on the street map can be beside the drawn line; without one it follows the timetable. In the 3D view it stands on a point above the rider's train.
- All three maps follow the rider, with the track behind them faded. Moving the map lets go; "Follow me on the map" takes hold again, and "Show the whole trip" steps back. The 3D camera rides behind the train.
- Station and line taps are off on the maps until the trip ends.

## Components

- **CitySwitcher**: the city's name with a chevron, which opens a list of the cities: an icon of a landmark the city is known by, the name, and how many lines and stations. They go by name, in two columns from 640px and one on phones, where the list opens on the current city. Icons are outlines in `ink` with one stroke width, on a shared ground line; a new one must be told apart from the rest at 32px. The current one is on `accent-soft` with a tick. Escape, a click outside or moving focus away closes it. On phones the list spans the bar the button is in. In the planner it ends with a link to the city's home page.
- **SearchCard**: the brand (hidden on phones when the route preference needs the room), the CitySwitcher, a Fastest / Fewest changes segmented control where trips can need a change, two station comboboxes joined by a dot–dotted line–pin glyph column, and a swap button. Until there is a starting station it ends with "Navigate from my location".
- **StationField**: an ARIA combobox. `look="box"` is the planner's filled field; `look="line"` is the landing page's underlined one. It ranks matches on name prefix, then word prefix, then substring, and accepts station codes. The starting field offers "Nearest station to me" first.
- **Trip details sheet**: a bottom sheet on phones, collapsed to its summary with "Start navigation" and a "Show steps" control, and absent until a station, line or trip is picked so the map has the whole screen; a left column under the search card on desktop.
- **JourneySteps**: a vertical rail in each leg's line colour, with `ink`-ringed nodes at the start, each change and the destination. Intermediate stops expand per leg.
- **MapControls**: bottom right. Nearest station and whole network everywhere; zoom buttons on desktop only. The 3D view adds turn, "Places nearby" and, on a trip, the train.
- **MapTooltip**: a station's name and line badges, or a line's badge, name and station count.
- **StationCard**: shown when a station on the map is tapped; offers Start here / Go here, and opens any line that serves it.
- **LineCard**: a picked line's terminals, status and every station in order on a rail in its colour, with badges where you can change.
- **LinesOverview**: the idle state, on desktop only. It lists every line with its terminals and any live disruption; tapping a line opens its LineCard.

## Landing page

Station signage: white ground, a deep blue band, big friendly headlines, and the metro's line colours as the only other colour. It looks the same by day and night.

- **Tokens**: `[data-world="signage"]` on the layout's wrapper redefines the shared tokens (`ink` is `#10295c`, `surface` and `bg` are white). Never set them on `:root`: Next keeps a page you leave in the DOM, so they would leak onto the map. `band`, `on-band` and `on-band-2` are for the header and footer; `line-yellow` is for drawn lines that aren't a real one.
- **Type**: Anek Latin (`font-display`) for headlines, station names and times. Geist for the rest, 15px at the smallest outside the diagram.
- **Shape**: buttons have a 6px radius and are at least 44px tall. The swap button is a circle. No cards and no shadows.
- **TripFinder**: headline, underlined From and To, the diagram, then the route in words. On phones it is one column in that order; from 1024px the diagram fills the right side and stays put while the text scrolls.
- **SchematicMap**: every line on the city's own layout, on horizontals, verticals and 45° diagonals, zoomed to the trip. The trip is in full colour and the rest is mixed down to 26%. A new trip glides the view and draws itself leg by leg; reduced motion skips both. Tapping a station makes it the destination. Names are measured in their real font and placed clear of the track (`src/lib/metro/schematic-labels.ts`). A new line or station in the data needs a place in the city's `diagram.ts`, if it has one; the build fails if one is missing.
- **Loops**: a line with `loopsBackTo` (Rapid Metro) is drawn as a loop here and on the city map. Trains run one way round it, so a trip back lights up the other side.
- **TripResult**: time and fare, where they come from, and a rail in each leg's colour.
- **HowItWorks**: four stops on a yellow line, vertical on phones and horizontal on desktop.
- **LineStrips**: every line as a strip with one dot per station, opening it on the map. A single line takes the full width.
- **Copy** adapts to the city: changes are only mentioned where a trip can need one.
- **Focus** on the blue band is ringed in `on-band`, since `accent` can't be seen there.

## App icon

A trip: an amber line that bends from one station up to the next, with white rings for the stations, on `band`. It has no other parts, and stays flat: no gradients or shadows.

- `scripts/make-icons.mjs` draws it and writes every file. Change it there, never in the files.
- Browser tabs (`src/app/icon.svg`, `favicon.ico`) use a heavier, larger cut that reads at 16px. Home screens use `src/app/apple-icon.png` and, through `src/app/manifest.ts`, `public/icons/`.

## Honesty rules

A time or a fare counts as official only when it is the operator's own, from its live planner or its published tables (`published` in the city's data). Where only the fare is, the fare stands plain and the time is labelled an estimate. A trip with several operators shows one total and says how many tickets it takes, with each price.

When DMRC's planner did not answer, or an operator's own tables couldn't be checked, time and fare are labelled "Estimated", with a one-line reason. Airport Express fares are never estimated; they show "Fare n/a".
