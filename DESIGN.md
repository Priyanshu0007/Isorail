# Design

The visual system of Isorail's journey planner, as built. Tokens live in `src/app/globals.css`; components in `src/app/_components/`.

## Principle

A Google-Maps-style tool: the map fills the screen and white floating sheets sit on it. The street map is quiet grey so that DMRC's official line colours are the only strong colour on screen. Brand lives in precision, not decoration.

## Colour

Light by day and dark at night, following the system setting. Every token is redefined under `prefers-color-scheme: dark`.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `bg` | `#e9ecef` | `#0e1114` | Behind the map while tiles load |
| `surface` | `#ffffff` | `#1a1e23` | Floating sheets, map casings, station fills |
| `surface-2` | `#f1f3f5` | `#23282e` | Inputs, segmented control, hover |
| `surface-3` | `#e6e9ed` | `#2c3239` | Skeletons, sheet handle, pressed |
| `ink` | `#14181d` | `#eef1f4` | Primary text, interchange rings, destination pin |
| `ink-2` | `#48515c` | `#b6bec8` | Secondary text |
| `ink-3` | `#66707c` | `#939ca7` | Placeholders, quiet icons |
| `hairline` | `#e2e5e9` | `#2d333a` | Dividers |
| `accent` | `#1d58d0` | `#7ea6ff` | Focus, start marker, the "Go here" action, selection |
| `accent-soft` | `#e7eefb` | `#1d2940` | Selected list row, text selection |
| `ok` / `danger` | `#1a7f45` / `#b42318` | `#5fd18e` / `#ff8a80` | Official data, disruptions, errors |

Line colours come from the data (`Line.color`), never from tokens. A line is never shown by colour alone: `LineBadge` pairs it with its code and name.

## Type

Geist Sans throughout, one family. Product scale: 26/22px for the trip time and fare, 19px for a station title, 15px for inputs and list items, 13px for secondary lines, 11px for badge codes. Times, fares and counts use tabular figures. Station codes use Geist Mono.

## Shape and depth

- Sheets have a 16px radius (`rounded-2xl`), inputs 12px, and small controls are pills.
- One elevation, `shadow-float`: a soft shadow with an offset. Sheets have no border.

## Map (MapLibre GL + OpenFreeMap)

- Basemap: OpenFreeMap Positron (light) or Dark.
- Network: each line in its colour over a `surface` casing. Stations are `surface` dots ringed in their line colour; interchanges are larger and ringed in `ink`. Labels show interchanges from zoom 10.5 and every station from 12.5.
- Route (the signature move): the chosen route is redrawn thicker in each leg's line colour, and the rest of the network fades to 18%. Changes and both ends get `ink` rings and bold labels.
- Markers: the start is a `surface` dot with a thick `accent` ring; the destination is an `ink` pin.

## Components

- **SearchCard**: the brand, a Fastest / Fewest changes segmented control, two station comboboxes joined by a dot–dotted line–pin glyph column, and a swap button.
- **StationField**: an ARIA combobox. It ranks matches on name prefix, then word prefix, then substring, and accepts DMRC station codes. The starting field offers "Nearest station to me" first.
- **Trip details sheet**: a bottom sheet on phones, collapsed to its summary with a "Show steps" control; a left column under the search card on desktop.
- **JourneySteps**: a vertical rail in each leg's line colour, with `ink`-ringed nodes at the start, each change and the destination. Intermediate stops expand per leg.
- **StationCard**: shown when a station on the map is tapped; offers Start here / Go here.
- **LinesOverview**: the idle state. It lists every line with its terminals and any live disruption; tapping a line highlights it on the map.

## Honesty rules

When DMRC's planner did not answer, the time and fare are labelled "Estimated", with a one-line reason. Airport Express fares are never estimated; they show "Fare n/a".
