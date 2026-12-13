"use client";

import { ChevronDown } from "lucide-react";
import { use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { api } from "@/app/_lib/api";
import { cx } from "@/app/_lib/cx";
import type { Journey, NetworkResponse, NetworkStatus, RouteMode } from "@/lib/metro/types";
import { ROUTE_MODES } from "@/lib/metro/types";

import { JourneyError, JourneySkeleton, JourneySteps, JourneySummary } from "./JourneyDetails";
import { LinesOverview, OverviewHeader } from "./LinesOverview";
import { MetroMap } from "./MetroMap";
import { SearchCard } from "./SearchCard";
import { StationCard } from "./StationCard";

type SearchParams = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

interface JourneyResult {
  key: string;
  journey?: Journey;
  error?: string;
}

export function JourneyPlanner({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const initial = use(searchParams);
  const [fromId, setFromId] = useState<string | null>(one(initial.from));
  const [toId, setToId] = useState<string | null>(one(initial.to));
  const [mode, setMode] = useState<RouteMode>(() => {
    const m = one(initial.mode);
    return ROUTE_MODES.includes(m as RouteMode) ? (m as RouteMode) : "fastest";
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusLineId, setFocusLineId] = useState<string | null>(null);
  const [network, setNetwork] = useState<NetworkResponse | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [networkAttempt, setNetworkAttempt] = useState(0);
  const [status, setStatus] = useState<NetworkStatus | null>(null);
  const [result, setResult] = useState<JourneyResult | null>(null);
  const [retry, setRetry] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [sheet, setSheet] = useState<{ key: string; expanded: boolean } | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const toInputRef = useRef<HTMLInputElement>(null);

  // --- Data from the REST API ------------------------------------------------

  useEffect(() => {
    const ac = new AbortController();
    api
      .network(ac.signal)
      .then((n) => {
        setNetwork(n);
        setNetworkError(null);
      })
      .catch((err: Error) => {
        if (!ac.signal.aborted) setNetworkError(err.message);
      });
    return () => ac.abort();
  }, [networkAttempt]);

  useEffect(() => {
    const ac = new AbortController();
    api.status(ac.signal).then(setStatus).catch(() => {});
    return () => ac.abort();
  }, []);

  const stationIds = useMemo(() => new Set(network?.stations.map((s) => s.id)), [network]);
  // Ignore ids from a hand-edited URL that don't name a station.
  const from = network && fromId && stationIds.has(fromId) ? fromId : null;
  const to = network && toId && stationIds.has(toId) ? toId : null;

  const requestKey = from && to && from !== to ? `${from}|${to}|${mode}|${retry}` : null;
  useEffect(() => {
    if (!requestKey) return;
    const [f, t, m] = requestKey.split("|") as [string, string, RouteMode];
    const ac = new AbortController();
    api
      .journey(f, t, m, ac.signal)
      .then((journey) => setResult({ key: requestKey, journey }))
      .catch((err: Error) => {
        if (!ac.signal.aborted) setResult({ key: requestKey, error: err.message });
      });
    return () => ac.abort();
  }, [requestKey]);

  const current = result?.key === requestKey ? result : null;
  const journey = current?.journey ?? null;

  // Keep the URL shareable: ?from=…&to=…&mode=…
  useEffect(() => {
    if (!network) return;
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (mode !== "fastest") params.set("mode", mode);
    const query = params.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }, [network, from, to, mode]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  // Move MapLibre's attribution and zoom controls above the bottom sheet on phones.
  useEffect(() => {
    const el = sheetRef.current;
    const main = mainRef.current;
    if (!el || !main) return;
    const observer = new ResizeObserver(() => {
      main.style.setProperty("--sheet-h", `${el.getBoundingClientRect().height}px`);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // --- Actions ----------------------------------------------------------------

  const linesById = useMemo(() => new Map(network?.lines.map((l) => [l.id, l])), [network]);
  const stationsById = useMemo(() => new Map(network?.stations.map((s) => [s.id, s])), [network]);

  const chooseFrom = (id: string | null) => {
    setFromId(id);
    setSelectedId(null);
    setFocusLineId(null);
    if (id && !to) toInputRef.current?.focus();
  };
  const chooseTo = (id: string | null) => {
    setToId(id);
    setSelectedId(null);
    setFocusLineId(null);
  };

  const locate = useCallback(async () => {
    if (!("geolocation" in navigator)) {
      setNotice("Location isn’t available in this browser.");
      return;
    }
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10_000, maximumAge: 60_000 }),
      );
      const [nearest] = await api.nearby(position.coords.latitude, position.coords.longitude, 1);
      if (!nearest) return;
      if (nearest.distanceM > 25_000) {
        setNotice("You’re far from the Delhi Metro, so no nearby station was picked.");
        return;
      }
      setFromId(nearest.id);
      setNotice(`Nearest station: ${nearest.name}, ${(nearest.distanceM / 1000).toFixed(1)} km away`);
    } catch {
      setNotice("Couldn’t get your location. Allow location access and try again.");
    }
  }, []);

  const getPadding = useCallback(() => {
    const card = cardRef.current?.getBoundingClientRect();
    if (window.innerWidth >= 768) {
      return { top: 64, bottom: 72, left: (card?.right ?? 424) + 64, right: 160 };
    }
    const sheetTop = sheetRef.current?.getBoundingClientRect().top ?? window.innerHeight * 0.6;
    return {
      top: (card?.bottom ?? 160) + 28,
      bottom: Math.max(24, window.innerHeight - sheetTop + 28),
      left: 40,
      // Room for the destination's label, which sits to the right of its pin.
      right: 130,
    };
  }, []);

  // --- Panel content ------------------------------------------------------------

  const selected = selectedId ? stationsById.get(selectedId) : undefined;
  let sheetKey: string;
  let header: ReactNode = null;
  let body: ReactNode = null;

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
  } else if (selected) {
    sheetKey = `station:${selected.id}`;
    header = (
      <StationCard
        station={selected}
        linesById={linesById}
        onFrom={() => chooseFrom(selected.id)}
        onTo={() => chooseTo(selected.id)}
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
    if (current?.error) {
      header = <JourneyError message={current.error} onRetry={() => setRetry((n) => n + 1)} />;
    } else if (journey) {
      header = <JourneySummary journey={journey} />;
      body = <JourneySteps journey={journey} linesById={linesById} stationsById={stationsById} />;
    } else {
      header = <JourneySkeleton />;
    }
  } else {
    sheetKey = "overview";
    header = <OverviewHeader network={network} status={status} />;
    body = (
      <LinesOverview
        network={network}
        status={status}
        focusLineId={focusLineId}
        onFocusLine={setFocusLineId}
      />
    );
  }
  const expanded = sheet?.key === sheetKey ? sheet.expanded : false;
  const toggleSheet = () => setSheet({ key: sheetKey, expanded: !expanded });

  return (
    <main ref={mainRef} className="relative h-dvh w-full overflow-hidden bg-bg">
      <MetroMap
        network={network}
        journey={journey}
        fromId={from}
        toId={to}
        selectedId={selectedId}
        focusLineId={focusLineId}
        getPadding={getPadding}
        onStationClick={(id) => {
          setSelectedId(id);
          setFocusLineId(null);
        }}
        onBackgroundClick={() => setSelectedId(null)}
      />

      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between gap-3 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] md:w-[26.5rem] md:justify-start md:p-4">
        <div className="flex flex-col gap-2">
          <SearchCard
            cardRef={cardRef}
            stations={network?.stations ?? []}
            linesById={linesById}
            loading={!network}
            fromId={from}
            toId={to}
            mode={mode}
            onFromChange={chooseFrom}
            onToChange={chooseTo}
            onSwap={() => {
              setFromId(to);
              setToId(from);
            }}
            onModeChange={setMode}
            onLocate={locate}
            toInputRef={toInputRef}
          />
          {notice && (
            <p
              role="status"
              className="pointer-events-auto self-start rounded-full bg-ink px-4 py-2 text-[13px] text-surface shadow-float"
            >
              {notice}
            </p>
          )}
        </div>

        <section
          ref={sheetRef}
          aria-label="Trip details"
          className="pointer-events-auto -mx-3 -mb-3 flex max-h-[52dvh] min-h-0 flex-col rounded-t-2xl bg-surface pb-[env(safe-area-inset-bottom)] shadow-float md:m-0 md:max-h-none md:shrink md:rounded-2xl md:pb-0"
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
          <div className="min-h-0 overflow-y-auto overscroll-contain">
            {header}
            {body && (
              <button
                type="button"
                aria-expanded={expanded}
                onClick={toggleSheet}
                className="-mt-1 mb-2 ml-3 flex h-9 items-center gap-1 rounded-full px-2 text-[13px] font-medium text-accent hover:bg-accent-soft md:hidden"
              >
                <ChevronDown className={cx("size-4 transition-transform", !expanded && "rotate-180")} />
                {expanded ? "Hide" : "Show"} {sheetKey === "journey" ? "steps" : "all lines"}
              </button>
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
