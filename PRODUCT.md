# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Daily metro commuters in India's metro cities who already know their network. They open Isorail on a phone, usually on the way to a station, to get the quickest route, the fare and where to change, at a glance.

## Product Purpose

A journey planner for Indian metros, one city at a time: pick a starting station and a destination, see the route on a real map of the city, with lines, interchanges, travel time and fare. Success is a commuter getting from "where am I going" to "which train, which direction, where to change" in seconds.

## Screens

- `/` opens the city chosen last, or Delhi on a first visit.
- `/{city}` is a city's landing page. It says what Isorail is, lets a visitor plan a trip on a line diagram, and links to the map.
- `/{city}/map` is the journey planner, on the city map, on a line diagram (`view=diagram`) or on a 3D model of that diagram (`view=3d`, only in browsers with WebGPU). Its address also holds the trip (`from`, `to`, `mode`) or an open line (`line`), so any view can be shared. Links from when Isorail only covered Delhi (`/?from=…&to=…` and `/map`) redirect to Delhi's.
- Navigation is a mode of the planner, not a page of its own. "Navigate from my location" fills in the nearest station, and "Start navigation" on a planned trip follows the rider along it in any of the three views.
- The name of the city, in the landing page's header and the planner's search card, opens the list of cities, by name, each with a landmark for an icon.

## Positioning

Map-first, like Google Maps: the network is drawn on the real city map (a line diagram is one tap away), and the route is planned from a bundled network dataset, so it keeps working when an operator's own site does not.

## Operating Context

- Mostly phones, often outdoors or on the move; one-handed use matters.
- Riders repeat the same few journeys and know station names, so fast search by partial name or station code matters more than explanation.

## Capabilities and Constraints

- Cities: every Indian city with a metro open on 23 December 2026, 19 in all: Agra, Ahmedabad (with Gandhinagar), Bengaluru, Bhopal, Chennai, Delhi, Hyderabad, Indore, Jaipur, Kanpur, Kochi, Kolkata, Lucknow, Meerut, Mumbai, Nagpur, Navi Mumbai, Patna and Pune. Surat's isn't open yet. Monorails, trams and the Namo Bharat trains are left out. Each is a folder in `src/lib/metro/cities/`; `AGENTS.md` has the steps to add one. Only stations open to passengers are included.
- Delhi: 14 Delhi Metro lines and branches with station coordinates, imported from DMRC on 2026-12-13 (`cities/delhi/dmrc.ts`), and the Noida Metro's Aqua Line to Greater Noida (`cities/delhi/nmrc.ts`): 15 lines and branches, 275 stations.
- The Aqua Line is run by NMRC, not DMRC, and needs its own ticket. Its fares and run times are NMRC's published tables. Riders reach it by a 400 m walk between Sector 52 (Blue) and Sector 51 (Aqua). Its Greater Noida West extension is approved but not open, so it is left out.
- Jaipur: the Pink Line, 11 stations. Fares are JMRC's notified table, in force since 31 January 2025, and run times are from its public timetable.
- Agra: the open part of the Yellow Line, 6 stations. UPMRC's own fare table and timetable couldn't be checked, so fares follow third-party guides, times are worked out from distance, and both are labelled as estimates.
- The other 16 cities: station order, coordinates and track lengths are OpenStreetMap's, checked station by station against Wikipedia. The top of each `network.ts` says which parts of a network are open.
- What is official there, and what isn't:
  - Ahmedabad: fares, distances and run times are GMRC's own, from its route planner.
  - Chennai and Mumbai's Line 3: fares are the operators' own station-to-station charts; times are worked out.
  - Everywhere else fares follow slabs the operator published or, where those couldn't be reached, press reports and fare guides, on distances measured along the track. Both fare and time are labelled as estimates. Each city's `index.ts` names its source.
  - The least certain fares are Indore's beyond the first five stations, Nagpur's and Pune's.
- Some lines don't meet the rest of their network yet (Mumbai's 2B, Kolkata's Purple and Orange). A trip between them has no route, and the app says so.
- All data reaches the browser through the app's own REST API under `/api`; the UI never calls DMRC directly.
- Route modes: fastest, and fewest interchanges. The choice is hidden where no trip needs a change.
- DMRC's backend (`backend.delhimetrorail.com`) is undocumented and behind Cloudflare, which often blocks server requests. When it answers, fare, time and platform are official. When it does not, time comes from the bundled network and fare from DMRC's distance fare slabs, and both are labelled "estimated".
- Public places (each city's `places.ts`, `GET /api/{city}/places`) show in the 3D view, with coordinates from Wikipedia and OpenStreetMap. Distances to stations are straight lines, not walks.
- Navigation: the app explains why it wants the location before the browser asks, and works without it.
  - The nearest station and the rider's place on the trip are worked out on the device. The location is never sent to Isorail's server.
  - The rider's location decides where they are on the trip. While there is one, nothing moves unless they do: not at a station, in a held train or at home.
  - Boarding is noticed: the location moves off along the trip's own track, faster than on foot. That also holds for a rider who got on at another station than planned, once they have come 1.5 km. "I'm on the train" is there for when it isn't.
  - Metros run underground, where there is no location, and no operator publishes where its trains are. So once the signal is gone (25 s without a location) the trip carries on by the planned times from where the rider was last seen, and a tap on a stop puts it right. The location takes over again as soon as it is back. The same goes for a rider who doesn't share it, or whose location is only known to 300 m or worse. The screen says which one it is going by.
  - Times at stops between two changes are shared out by distance, since only whole rides have a known time.
  - A trip under way survives a reload (for 4 hours, in that tab). There are no notifications: the phone buzzes before a change and the last stop only while the page is open, and the screen is kept awake for that.
- Live line status exists only in Delhi, while DMRC answers, and never covers the Aqua Line.

## Brand Commitments

- The planner follows Google Maps conventions: a full-screen map with a floating search card in the top-left corner holding the starting and destination stations.
- The landing page follows station signage and shows a line diagram, not the city map. It works on phones first.
- In Delhi, line colours are DMRC's official ones. The Aqua Line's is a deeper aqua than NMRC's own, so it can be read on white. Elsewhere they follow each operator's map as closely as reads on white, and where no official value was found (Jaipur, Agra) they are Isorail's own choice.

## Evidence on Hand

- Real station names, codes, coordinates and line orders from the DMRC import.
- No user counts, testimonials or press exist; do not invent them.

## Product Principles

1. In the planner, the map is the interface; panels float over it and never replace it.
2. Answer first: route, time, fare and changes before any secondary detail.
3. Be honest about data: anything estimated is labelled as estimated.
4. Fewer taps for repeat journeys: search, swap and shareable URLs.

## Accessibility & Inclusion

- Keyboard-operable station search (combobox semantics) and readable contrast on every map overlay.
- Never encode a line by colour alone: always pair the colour with its name or code.
