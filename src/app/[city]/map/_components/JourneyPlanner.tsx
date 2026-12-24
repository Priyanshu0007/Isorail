"use client";

import { ChevronDown, Navigation } from "lucide-react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";

import type { Guide } from "@/app/[city]/map/_lib/nav/guide";
import { currentLocation, locationAllowed, LocationError, nearestStation, type Fix } from "@/app/[city]/map/_lib/nav/location";
import { useLiveTrip } from "@/app/[city]/map/_lib/nav/use-live-trip";
import { useViewFade } from "@/app/[city]/map/_lib/use-view-fade";
import { useWebGpu } from "@/app/[city]/map/_lib/use-webgpu";
import { api, isNoRoute } from "@/lib/api";
import { cx } from "@/lib/cx";
import { formatDistance } from "@/lib/format";
import { haversineM } from "@/lib/metro/geo";
import { walksFrom } from "@/lib/metro/journey-parts";
import type { City, CitySummary, Journey, NetworkResponse, NetworkStatus, RouteMode } from "@/lib/metro/types";
import { ROUTE_MODES } from "@/lib/metro/types";

import { DiagramMap } from "./DiagramMap";
import { JourneyError, JourneySkeleton, JourneySteps, JourneySummary } from "./JourneyDetails";
import { LineHeader, LineStations } from "./LineCard";
import { LinesOverview, OverviewHeader } from "./LinesOverview";
import { LocationAsk, type LocationRequest } from "./LocationAsk";
import type { MapTarget } from "./MapTooltip";
import { MAP_VIEWS, MapViewSwitch, type MapView } from "./MapViewSwitch";
import { MetroMap, type Located } from "./MetroMap";
import { NavCard, NavCardLoading } from "./NavCard";
import { NavFigures, NavStops } from "./NavTrip";
import { SearchCard } from "./SearchCard";
import { StationCard } from "./StationCard";

// Only riders who open the 3D view download it.
const ModelMap = dynamic(() => import("./ModelMap").then((m) => m.ModelMap), { ssr: false });

const asMode = (v: string | null): RouteMode =>
  ROUTE_MODES.includes(v as RouteMode) ? (v as RouteMode) : "fastest";

const asView = (v: string | null): MapView => (MAP_VIEWS.includes(v as MapView) ? (v as MapView) : "street");

/** Changes part of the address in place. Next re-renders `useSearchParams` from it. */
function updateAddress(changes: Partial<Record<"from" | "to" | "mode" | "line" | "view", string | null>>) {
  const params = new URLSearchParams(window.location.search);
  for (const [key, value] of Object.entries(changes)) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  const query = params.toString();
  window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
}

interface JourneyResult {
  key: string;
  journey?: Journey;
  error?: Error;
}

/** Further than this from the nearest station, a rider isn't in the city. */
const IN_CITY_M = 25_000;

/** This notice comes with a way back: "End" is easily hit by accident on a moving train. */
const ENDED = "Navigation ended";

interface JourneyPlannerProps {
  city: City;
  /** Every city, this one too. */
  cities: CitySummary[];
  /** Whether a trip here can need a change of trains. */
  changes: boolean;
}

export function JourneyPlanner({ city, cities, changes }: JourneyPlannerProps) {
  // The address is the only copy of the trip: links can be shared, and since Next keeps this
  // page alive when the rider leaves it, a link back to another trip can't show the old one.
  const address = useSearchParams();
  const fromId = address.get("from");
  const toId = address.get("to");
  const mode = asMode(address.get("mode"));
  const focusLineId = address.get("line");
  const webGpu = useWebGpu();
  const wanted = asView(address.get("view"));
  // A shared 3D link still shows the network where the browser can't draw the model.
  const view = wanted === "3d" && webGpu === "no" ? "diagram" : wanted;
  // The street map loads on first use, then waits behind the diagram so switching back is instant.
  const [streetOpened, setStreetOpened] = useState(view === "street");
  if (view === "street" && !streetOpened) setStreetOpened(true);
  const { layer, onDrawn } = useViewFade(view, "street");
  const drawnBy = useMemo(
    () => ({ street: () => onDrawn("street"), diagram: () => onDrawn("diagram"), "3d": () => onDrawn("3d") }),
    [onDrawn],
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<MapTarget | null>(null);
  const [located, setLocated] = useState<Located | null>(null);
  const [network, setNetwork] = useState<NetworkResponse | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [networkAttempt, setNetworkAttempt] = useState(0);
  const [status, setStatus] = useState<NetworkStatus | null>(null);
  const [result, setResult] = useState<JourneyResult | null>(null);
  const [retry, setRetry] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [sheet, setSheet] = useState<{ key: string; expanded: boolean } | null>(null);
  const [ask, setAsk] = useState<LocationRequest | null>(null);
  const [following, setFollowing] = useState(true);

  const cardRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const fromInputRef = useRef<HTMLInputElement>(null);
  const toInputRef = useRef<HTMLInputElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  /** Counts requests for a location, so an answer to one the rider gave up on is ignored. */
  const askCount = useRef(0);

  // Leaving the page closes whatever was open, so it doesn't cover the next trip.
  useLayoutEffect(
    () => () => {
      setSelectedId(null);
      setHighlight(null);
      setNotice(null);
      setSheet(null);
      setAsk(null);
      askCount.current++;
    },
    [],
  );

  // --- Data from the REST API ------------------------------------------------

  const linesById = useMemo(() => new Map(network?.lines.map((l) => [l.id, l])), [network]);
  const stationsById = useMemo(() => new Map(network?.stations.map((s) => [s.id, s])), [network]);
  // Ignore ids from a hand-edited URL that don't name a station.
  const from = fromId && stationsById.has(fromId) ? fromId : null;
  const to = toId && stationsById.has(toId) ? toId : null;

  const requestKey = from && to && from !== to ? `${from}|${to}|${mode}|${retry}` : null;
  const current = result?.key === requestKey ? result : null;
  const journey = current?.journey ?? null;

  const keyOf = (start: string) => `${city.id}|${start}|${to}|${mode}`;
  const nav = useLiveTrip(network, requestKey && from ? keyOf(from) : null, journey);
  const { live, resume } = nav;

  useEffect(() => {
    const ac = new AbortController();
    api
      .network(city.id, ac.signal)
      .then((n) => {
        setNetwork(n);
        setNetworkError(null);
        resume();
      })
      .catch((err: Error) => {
        if (!ac.signal.aborted) setNetworkError(err.message);
      });
    return () => ac.abort();
  }, [city.id, networkAttempt, resume]);

  useEffect(() => {
    const ac = new AbortController();
    api.status(city.id, ac.signal).then(setStatus).catch(() => {});
    return () => ac.abort();
  }, [city.id]);

  useEffect(() => {
    if (!requestKey) return;
    const [f, t, m] = requestKey.split("|") as [string, string, RouteMode];
    const ac = new AbortController();
    api
      .journey(city.id, f, t, m, ac.signal)
      .then((journey) => setResult({ key: requestKey, journey }))
      .catch((err: Error) => {
        if (!ac.signal.aborted) setResult({ key: requestKey, error: err });
      });
    return () => ac.abort();
  }, [city.id, requestKey]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), notice === ENDED ? 8000 : 5000);
    return () => clearTimeout(t);
  }, [notice]);

  // Move MapLibre's attribution and zoom controls above the bottom sheet on phones, or above the
  // home indicator while there is no sheet.
  useEffect(() => {
    const el = sheetRef.current;
    const main = mainRef.current;
    if (!el || !main) return;
    const observer = new ResizeObserver(() => {
      const { height } = el.getBoundingClientRect();
      main.style.setProperty("--sheet-h", height ? `${height}px` : "env(safe-area-inset-bottom, 0px)");
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // --- Actions ----------------------------------------------------------------

  const chooseFrom = (id: string | null) => {
    updateAddress({ from: id, line: null });
    setSelectedId(null);
    setHighlight(null);
    if (id && !to) toInputRef.current?.focus();
  };
  const chooseTo = (id: string | null) => {
    updateAddress({ to: id, line: null });
    setSelectedId(null);
    setHighlight(null);
  };
  const openStation = (id: string) => {
    setSelectedId(id);
    setHighlight(null);
    // Keep the line open underneath when the station is on it, so closing returns there.
    if (focusLineId && !linesById.get(focusLineId)?.stationIds.includes(id)) updateAddress({ line: null });
  };
  const openLine = (id: string | null) => {
    updateAddress({ line: id });
    setSelectedId(null);
    setHighlight(null);
  };

  /** The city whose metro is where the rider is, when it isn't this one. */
  const cityAt = (at: Fix) => cities.find((c) => c.id !== city.id && haversineM(c.center, at) < IN_CITY_M);

  /** Finds the rider's closest station, marks where they are, and hands over the station. */
  const locate = async (onFound: (stationId: string) => void) => {
    let fix: Fix;
    try {
      fix = await currentLocation();
    } catch {
      setNotice("Couldn’t get your location. Allow location access and try again.");
      return;
    }
    const nearest = nearestStation(network?.stations ?? [], fix);
    if (!nearest) return;
    if (nearest.distanceM > IN_CITY_M) {
      const here = cityAt(fix);
      setNotice(
        here
          ? `You’re in ${here.name}. Change city above to plan trips there.`
          : `You’re far from the ${city.metro}, so no nearby station was picked.`,
      );
      return;
    }
    settle(fix, nearest);
    onFound(nearest.station.id);
  };
  const settle = (fix: Fix, { station, distanceM }: NonNullable<ReturnType<typeof nearestStation>>) => {
    setLocated({ user: fix, nearest: station.location });
    setNotice(`Nearest station: ${station.name}, ${formatDistance(distanceM)} away`);
  };

  // --- Navigation ---------------------------------------------------------------

  const setOff = (fix: Fix | null) => {
    if (!from) return;
    nav.start(keyOf(from), fix);
    setFollowing(true);
    setAsk(null);
    setSelectedId(null);
    setHighlight(null);
    setLocated(null);
    setNotice(null);
  };

  /** Gets the location, then starts the planned trip, or fills in the station to plan one from. */
  const findRider = async (wanted: LocationRequest["wanted"], quietly = false) => {
    const count = ++askCount.current;
    const show = (state: LocationRequest["state"]) => count === askCount.current && setAsk({ wanted, state });
    // Once allowed, a location often comes at once; don't flash a message for it.
    const slow = setTimeout(() => show({ kind: "asking" }), quietly ? 300 : 0);
    try {
      const fix = await currentLocation();
      if (count !== askCount.current) return;
      if (wanted === "go") return setOff(fix);
      const nearest = nearestStation(network?.stations ?? [], fix);
      if (!nearest) return;
      if (nearest.distanceM > IN_CITY_M) {
        show({ kind: "far", station: nearest.station.name, distanceM: nearest.distanceM, here: cityAt(fix) });
        return;
      }
      setAsk(null);
      settle(fix, nearest);
      chooseFrom(nearest.station.id);
    } catch (error) {
      show({ kind: error instanceof LocationError ? error.problem : "unavailable" });
    } finally {
      clearTimeout(slow);
    }
  };
  /** Explains what the location is for first, unless the rider has already allowed it. */
  const navigate = async (wanted: LocationRequest["wanted"]) => {
    if (await locationAllowed()) return findRider(wanted, true);
    askCount.current++;
    setAsk({ wanted, state: { kind: "explain" } });
  };
  const closeAsk = () => {
    askCount.current++;
    setAsk(null);
  };

  const endTrip = () => {
    nav.end();
    setNotice(ENDED);
    requestAnimationFrame(() => startRef.current?.focus());
  };
  const undoEnd = () => {
    nav.undoEnd();
    setNotice(null);
  };
  /** From the station nearest to a rider who has left the route. */
  const replan = () => {
    const nearest = live?.fix && nearestStation(network?.stations ?? [], live.fix);
    if (!nearest) return;
    if (nearest.station.id === to) return nav.putAt(live.plan.totalS, live.plan.totalS);
    // Next changes the address in a transition; in the same one, the planner doesn't flash up in between.
    startTransition(() => {
      nav.start(keyOf(nearest.station.id), live.fix, nearest.distanceM);
      setFollowing(true);
      updateAddress({ from: nearest.station.id });
    });
  };

  // A trip that can't be planned again goes back to the planner, which says why.
  const guiding = nav.active && !current?.error;
  const guide = useMemo(
    (): Guide | null =>
      live && {
        spot: live.moment.spot,
        location: live.location,
        approaching: live.approach !== null,
        offTrip: live.approach !== null || live.astray,
        onFoot: live.moment.phase === "approach" || live.moment.phase === "walk",
        sure: live.signal === "location" || live.signal === "beside",
        ridden: live.ridden,
        following,
        onFollow: setFollowing,
      },
    [live, following, setFollowing],
  );

  const getPadding = useCallback((around?: "rider") => {
    const card = cardRef.current?.getBoundingClientRect();
    if (window.innerWidth >= 768) {
      // Line badges and pins stand above their stations: keep them clear of the view switch.
      return { top: 92, bottom: 72, left: (card?.right ?? 424) + 112, right: 160 };
    }
    // 0 while the sheet is hidden.
    const sheetHeight = sheetRef.current?.getBoundingClientRect().height ?? 0;
    if (around === "rider") {
      const top = (card?.bottom ?? 160) + 16;
      // An open list of stops can leave little more than the marker's own height.
      return { top, bottom: Math.min(sheetHeight + 100, window.innerHeight - top - 48), left: 56, right: 56 };
    }
    // Room for the destination pin, which stands above its station.
    const top = (card?.bottom ?? 160) + 48;
    return {
      top,
      // Clear of the map credit and the view switch on top of the sheet, while there is room.
      bottom: Math.max(24, Math.min(sheetHeight + 108, window.innerHeight - top - 80)),
      left: 56,
      // Room for the destination's label, which sits to the right of its pin.
      right: 130,
    };
  }, []);

  // --- Panel content ------------------------------------------------------------

  const selected = selectedId ? stationsById.get(selectedId) : undefined;
  // A planned trip takes the panel and the map; a focused line waits until it is cleared.
  const focusLine = focusLineId && !requestKey ? linesById.get(focusLineId) : undefined;
  let sheetKey: string;
  let header: ReactNode = null;
  let body: ReactNode = null;
  let bodyLabel = "";
  /** The panel's main button, beside the one that opens its body. */
  let action: ReactNode = null;

  if (networkError) {
    sheetKey = "network-error";
    header = (
      <JourneyError
        message={`The station list didn’t load (${networkError}).`}
        onRetry={() => setNetworkAttempt((n) => n + 1)}
      />
    );
  } else if (!network) {
    sheetKey = "loading";
    header = <JourneySkeleton />;
  } else if (guiding) {
    sheetKey = "nav";
    bodyLabel = "stops";
    if (live && journey) {
      header = <NavFigures live={live} journey={journey} onEnd={endTrip} />;
      body = (
        <NavStops
          live={live}
          linesById={linesById}
          stationsById={stationsById}
          open={sheet?.key === "nav" && sheet.expanded}
          onPutAt={(s) => nav.putAt(s, live.plan.totalS)}
        />
      );
    } else {
      header = <JourneySkeleton />;
    }
  } else if (ask) {
    sheetKey = "ask";
    header = (
      <LocationAsk
        request={ask}
        metro={city.metro}
        onAllow={() => findRider(ask.wanted)}
        onSkip={() => {
          closeAsk();
          if (ask.wanted === "go") setOff(null);
          else fromInputRef.current?.focus();
        }}
        onClose={closeAsk}
      />
    );
  } else if (selected) {
    sheetKey = `station:${selected.id}`;
    header = (
      <StationCard
        station={selected}
        linesById={linesById}
        stationsById={stationsById}
        walks={walksFrom(network.walks, selected.id)}
        onOpenStation={openStation}
        onFrom={() => chooseFrom(selected.id)}
        onTo={() => chooseTo(selected.id)}
        onShowLine={requestKey ? undefined : openLine}
        onClose={() => setSelectedId(null)}
      />
    );
  } else if (from && to && from === to) {
    sheetKey = "same";
    header = (
      <div className="px-5 py-4">
        <p className="text-[15px] font-semibold text-ink">You’re already there</p>
        <p className="mt-1 text-[13px] text-ink-2">Choose a different destination to plan a trip.</p>
      </div>
    );
  } else if (requestKey) {
    sheetKey = "journey";
    bodyLabel = "steps";
    if (current?.error) {
      header = isNoRoute(current.error) ? (
        <JourneyError title="No metro between these two" message={current.error.message} />
      ) : (
        <JourneyError message={current.error.message} onRetry={() => setRetry((n) => n + 1)} />
      );
    } else if (journey) {
      header = <JourneySummary journey={journey} linesById={linesById} />;
      body = <JourneySteps journey={journey} linesById={linesById} stationsById={stationsById} />;
      if (journey.legs.length > 0) {
        action = (
          <button
            ref={startRef}
            type="button"
            onClick={() => navigate("go")}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-accent px-5 text-[15px] font-semibold whitespace-nowrap text-accent-ink transition-[opacity,scale] duration-150 ease-out hover:opacity-90 active:scale-[0.97]"
          >
            <Navigation aria-hidden="true" className="size-4.5 fill-current" />
            Start navigation
          </button>
        );
      }
    } else {
      header = <JourneySkeleton />;
    }
  } else if (focusLine) {
    sheetKey = `line:${focusLine.id}`;
    bodyLabel = "stations";
    header = (
      <LineHeader
        line={focusLine}
        operators={network.operators}
        status={status?.lines.find((l) => l.lineId === focusLine.id)}
        stationsById={stationsById}
        onClose={() => openLine(null)}
      />
    );
    body = (
      <LineStations
        line={focusLine}
        linesById={linesById}
        stationsById={stationsById}
        walks={network.walks}
        onPick={openStation}
        onHover={(id) => setHighlight(id ? { kind: "station", id } : null)}
      />
    );
  } else {
    sheetKey = "overview";
    header = <OverviewHeader network={network} status={status} />;
    body = (
      <LinesOverview
        network={network}
        status={status}
        onOpenLine={openLine}
        onHoverLine={(id) => setHighlight(id ? { kind: "line", id } : null)}
      />
    );
  }
  // With nothing picked, a phone gives the whole screen to the map; desktop has room for the lines.
  const idle = sheetKey === "overview" || (sheetKey === "loading" && !(fromId && toId) && !focusLineId);
  const expanded = sheet?.key === sheetKey ? sheet.expanded : false;
  const toggleSheet = () => setSheet({ key: sheetKey, expanded: !expanded });

  const mapProps = {
    journey,
    // Once the rider is on their way, their own marker says where they are.
    fromId: guide && !guide.approaching ? null : from,
    toId: live?.moment.phase === "arrived" ? null : to,
    selectedId,
    focusLineId: focusLine?.id ?? null,
    highlight,
    located: guide ? null : located,
    guide,
    getPadding,
    // A stray tap in a moving train shouldn't take the trip off the screen.
    onStationClick: guiding ? () => {} : openStation,
    onLineClick: guiding ? () => {} : openLine,
    onBackgroundClick: () => {
      if (guiding) return;
      if (selectedId) setSelectedId(null);
      else openLine(null);
    },
    onLocate: () => locate(openStation),
  };

  const [street, diagram, model] = [layer("street"), layer("diagram"), layer("3d")];
  return (
    <main ref={mainRef} className="relative h-dvh w-full overflow-hidden bg-bg">
      <div className="absolute inset-0 isolate">
        {streetOpened && (
          <div className="absolute inset-0 isolate" inert={!street || street.inert}>
            <MetroMap city={city} network={network} {...mapProps} onDrawn={drawnBy.street} />
          </div>
        )}
        {diagram && network && (
          <div key="diagram" {...diagram}>
            <DiagramMap network={network} {...mapProps} onDrawn={drawnBy.diagram} />
          </div>
        )}
        {model && network && webGpu === "yes" && (
          <div key="3d" {...model}>
            <ModelMap network={network} {...mapProps} onDrawn={drawnBy["3d"]} />
          </div>
        )}
      </div>
      <MapViewSwitch
        view={view}
        webGpu={webGpu}
        onChange={(v) => updateAddress({ view: v === "street" ? null : v })}
        onUnavailable={() => setNotice("The 3D view needs WebGPU, which this browser doesn’t offer.")}
      />

      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between gap-3 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] md:w-[26.5rem] md:justify-start md:p-4">
        <div className="flex flex-col gap-2">
          {guiding ? (
            <div ref={cardRef}>
              {live ? (
                <NavCard
                  live={live}
                  linesById={linesById}
                  stationsById={stationsById}
                  onPutAt={(s) => nav.putAt(s, live.plan.totalS)}
                  onReplan={replan}
                  onDone={() =>
                    startTransition(() => {
                      nav.end();
                      updateAddress({ from: null, to: null });
                    })
                  }
                />
              ) : (
                <NavCardLoading />
              )}
            </div>
          ) : (
            <SearchCard
              cardRef={cardRef}
              city={city}
              cities={cities}
              stations={network?.stations ?? []}
              linesById={linesById}
              loading={!network}
              fromId={from}
              toId={to}
              mode={mode}
              offerModes={changes}
              onFromChange={chooseFrom}
              onToChange={chooseTo}
              onSwap={() => updateAddress({ from: to, to: from })}
              onModeChange={(m) => updateAddress({ mode: m === "fastest" ? null : m })}
              onLocate={() => locate((id) => updateAddress({ from: id }))}
              onNavigate={() => navigate("plan")}
              fromInputRef={fromInputRef}
              toInputRef={toInputRef}
            />
          )}
          {notice && (
            <div className="pointer-events-auto flex items-center self-start rounded-full bg-ink text-[13px] text-surface shadow-float">
              <p role="status" className="px-4 py-2">
                {notice}
              </p>
              {notice === ENDED && (
                <button
                  type="button"
                  onClick={undoEnd}
                  className="h-11 rounded-r-full pr-5 pl-2 text-[15px] font-semibold underline-offset-4 hover:underline"
                >
                  Undo
                </button>
              )}
            </div>
          )}
        </div>

        <section
          ref={sheetRef}
          aria-label="Trip details"
          className={cx(
            "pointer-events-auto -mx-3 -mb-3 flex max-h-[52dvh] min-h-0 flex-col rounded-t-2xl bg-surface pb-[env(safe-area-inset-bottom)] shadow-float md:m-0 md:max-h-none md:shrink md:rounded-2xl md:pb-0",
            idle && "max-md:hidden",
          )}
        >
          {body && (
            <button
              type="button"
              aria-hidden="true"
              tabIndex={-1}
              onClick={toggleSheet}
              className="grid h-5 shrink-0 place-items-center md:hidden"
            >
              <span className="h-1 w-10 rounded-full bg-surface-3" />
            </button>
          )}
          <div key={sheetKey} className="min-h-0 overflow-y-auto overscroll-contain md:rounded-2xl">
            {header}
            {(action || body) && (
              <div className={cx("flex", action ? "flex-wrap gap-2 px-5 pt-1 pb-4" : "-mt-1 mb-2 ml-3 md:hidden")}>
                {action}
                {body && (
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={toggleSheet}
                    className={cx(
                      "flex items-center gap-1 rounded-full font-medium md:hidden",
                      action
                        ? "h-12 justify-center bg-surface-2 pr-5 pl-3.5 max-[22rem]:flex-1 text-[15px] whitespace-nowrap text-ink transition-[background-color,scale] duration-150 ease-out hover:bg-surface-3 active:scale-[0.97]"
                        : "h-9 px-2 text-[13px] text-accent hover:bg-accent-soft",
                    )}
                  >
                    <ChevronDown className={cx("size-4 transition-transform", !expanded && "rotate-180")} />
                    {expanded ? "Hide" : "Show"} {bodyLabel}
                  </button>
                )}
              </div>
            )}
            {body && (
              <div className={cx("border-t border-hairline pt-2", !expanded && "max-md:hidden")}>{body}</div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
