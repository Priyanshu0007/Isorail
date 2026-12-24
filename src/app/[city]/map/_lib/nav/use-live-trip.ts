"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { haversineM } from "@/lib/metro/geo";
import type { Journey, LatLng, NetworkResponse } from "@/lib/metro/types";

import { buildTracks, type Coord } from "../track";
import { toFix, type Fix } from "./location";
import { locationAt, matchLocation, momentAt, ON_TRACK_M, planTrip, travelled, type Moment, type TripPlan } from "./trip-plan";
import { useAwake } from "./use-awake";

/** Close enough to the first station to be waiting there. */
const AT_START_M = 300;
/** Moving off along the track from there: this far, faster than on foot, or further than anyone walks. */
const LEFT_START_M = 300;
const FASTER_THAN_WALKING = 3;
const TOO_FAR_TO_WALK_M = 1500;
/** A location this vague can't tell one station from the next. */
const VAGUE_M = 300;
/** A location this close to the track is on it: its own error is no smaller. */
const SNAP_M = 50;
/** This far from the track, for this long, the rider is going somewhere else. */
const ASTRAY_M = 1500;
const ASTRAY_MS = 30_000;

/** Browsers only report a new location, so a rider standing still is silent for a while too. */
const QUIET_MS = 8000;
const RETRY_MS = 20_000;
/** After this long without a location there is no signal, and the timetable takes over. */
const LOST_MS = 25_000;
/** The first location takes a moment, also when the rider comes back to the page. */
const FIRST_MS = 8000;
/** A ten-minute walk; anyone further away may well not be on foot. */
const WALKABLE_M = 2500;
/** Streets aren't straight, and riders walk about 1.25 m a second. */
const WALK_S_PER_M = 1.3 / 1.25;

const STORE_KEY = "isorail:nav";
/** No metro trip is longer, so a stored one older than this is over. */
const STALE_MS = 4 * 3600_000;

/** What is kept of a trip under way. The rest follows from it and the time. */
interface Run {
  /** The trip it belongs to. */
  key: string;
  /** Seconds into the trip at the time `at`, or null while the rider waits for the first train. */
  s: number | null;
  at: number;
  useLocation: boolean;
  /** Past this time without a new location, there is no signal. */
  heardBy: number;
  /** How far from the trip's track the last location was. */
  awayM: number | null;
  /** When and how close the rider was last seen at the first station. */
  atStart: { at: number; m: number } | null;
  /** Where they first were on the trip's track while on their way to that station, if they still go the trip's way. */
  along: (LatLng & { at: number; s: number }) | null;
  /** A location has put them on the trip. */
  matched: boolean;
  /** Since when they have been far off it. */
  astraySince: number | null;
  /** The location, or the rider, put them at the destination. */
  arrived: boolean;
}

/** What a position on the maps is based on. The timetable only fills in where there is no location. */
export type Signal =
  /** The rider's location, on the trip or on the way to it. */
  | "location"
  /** Their location, but it isn't on the trip's track: the trip waits. */
  | "beside"
  /** Nothing yet; the trip waits. */
  | "finding"
  /** The timetable, because there is no signal: in a tunnel, say. */
  | "lost"
  /** The timetable, because the location is too vague to use. */
  | "vague"
  /** The timetable, because the rider didn't share their location. */
  | "off";

export interface LiveTrip {
  plan: TripPlan;
  moment: Moment;
  /** Set while the rider is on their way to the first station. */
  approach: {
    distanceM: number;
    /** Null when it is too far to walk. */
    walkS: number | null;
    /** Near enough to the line to be on a train already, if the location is a bit off. */
    canBoard: boolean;
  } | null;
  signal: Signal;
  /** How far the location is from the trip's track, and how exact it is. */
  awayM: number | null;
  accuracyM: number | null;
  /** The rider is on another train, or past their stop. */
  astray: boolean;
  /** Known to be there, rather than due there by the timetable. */
  arrived: boolean;
  /** Now, and when they get there, in ms. */
  now: number;
  arriveAt: number;
  location: LatLng;
  fix: Fix | null;
  /** The track behind them. */
  ridden: Coord[][];
}

function readRun(): Run | null {
  try {
    const run = JSON.parse(sessionStorage.getItem(STORE_KEY) ?? "null") as Run | null;
    return run && Date.now() - run.at < STALE_MS ? run : null;
  } catch {
    return null;
  }
}

function storeRun(run: Run | null) {
  try {
    if (run) sessionStorage.setItem(STORE_KEY, JSON.stringify(run));
    else sessionStorage.removeItem(STORE_KEY);
  } catch {
    // Private windows may refuse; the trip then doesn't survive a reload.
  }
}

const noSignal = (run: Run, now: number) => !run.useLocation || now > run.heardBy;

/** Where the timetable has a rider who has been moving since they were last seen. */
const clockedAt = (run: Run, now: number) => (run.s ?? 0) + Math.max(0, now - run.at) / 1000;

/** With a location the rider is where it says and stays there. Time alone only moves them without one. */
const secondsAt = (run: Run, plan: TripPlan, now: number): number | null =>
  run.s === null ? null : Math.min(plan.totalS, noSignal(run, now) ? clockedAt(run, now) : run.s);

/**
 * Follows a rider along a planned trip by their location. Underground there is none, so there the
 * timetable carries on from where they were last seen, or from the station they say they are at.
 */
export function useLiveTrip(network: NetworkResponse | null, tripKey: string | null, journey: Journey | null) {
  const [run, setRun] = useState<Run | null>(null);
  /** The last location good enough to use, and the last of any kind. */
  const [fix, setFix] = useState<Fix | null>(null);
  const [heard, setHeard] = useState<Fix | null>(null);
  const [now, setNow] = useState(0);

  const active = run !== null && run.key === tripKey;
  const stationsById = useMemo(() => new Map(network?.stations.map((s) => [s.id, s])), [network]);
  const plan = useMemo(
    () => (active && journey && journey.legs.length > 0 ? planTrip(journey, stationsById) : null),
    [active, journey, stationsById],
  );
  const tracks = useMemo(
    () => (active && network ? buildTracks(network.lines, stationsById) : null),
    [active, network, stationsById],
  );

  const change = useCallback((next: (run: Run) => Run) => setRun((r) => r && next(r)), []);

  /**
   * Starts following the trip `key`. `from` is the first location, or null to go by the timetable.
   * `waitingM` is for a rider who counts as being at the first station already, this far from it.
   */
  const start = useCallback((key: string, from: Fix | null, waitingM: number | null = null) => {
    const at = Date.now();
    const usable = from !== null && from.accuracyM <= VAGUE_M;
    setNow(at);
    setHeard(from);
    setFix(usable ? from : null);
    setRun({
      key, s: null, at, useLocation: from !== null, heardBy: at + (usable ? LOST_MS : FIRST_MS), awayM: null,
      atStart: waitingM === null ? null : { at, m: waitingM }, along: null, matched: false, astraySince: null, arrived: false,
    });
  }, []);
  const ended = useRef<Run | null>(null);
  const end = useCallback(() => {
    ended.current = run;
    setRun(null);
    setFix(null);
    setHeard(null);
    storeRun(null);
  }, [run]);
  /** Takes back the last `end`. The clock went on meanwhile, so the rider is where they would have been. */
  const undoEnd = useCallback(() => {
    setNow(Date.now());
    setRun(ended.current);
  }, []);
  /** Picks a trip up again after the page was reloaded. */
  const resume = useCallback(() => {
    setNow(Date.now());
    setRun((r) => r ?? readRun());
  }, []);
  /** The rider says where they are: `s` seconds into the trip. */
  const putAt = useCallback(
    (s: number, totalS: number) => {
      const at = Date.now();
      setNow(at);
      change((r) => ({ ...r, s, at, astraySince: null, arrived: s >= totalS }));
    },
    [change],
  );

  useEffect(() => {
    if (run) storeRun(run);
  }, [run]);

  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 1000);
    // A phone in a pocket stops its timers; catch up as soon as it is looked at.
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [active]);

  const watching = active && run.useLocation && !run.arrived;
  useEffect(() => {
    if (!watching || !plan || !tracks || !("geolocation" in navigator)) return;
    const first = stationsById.get(plan.parts[0]!.part.stationIds[0]!)!;

    const take = (r: Run, found: Fix): Run => {
      const seen = { ...r, at: found.at, heardBy: found.at + LOST_MS };
      if (r.s === null) {
        const m = haversineM(found, first.location);
        const { s, awayM } = matchLocation(plan, found, { s: 0, nowS: 0 }, tracks, stationsById);
        if (m < AT_START_M) return { ...seen, awayM, atStart: { at: found.at, m }, along: null };
        const spot = s === null ? null : { lat: found.lat, lng: found.lng, at: found.at, s };
        // Going back along the line, to the station say, it starts again from there.
        let along = spot && r.along && spot.s >= r.along.s ? r.along : spot;
        const moved = r.atStart ? m - r.atStart.m : along ? haversineM(found, along) : 0;
        // The time counts from when they set off.
        if (along && moved < LEFT_START_M) along = { ...along, at: found.at };
        const from = r.atStart ?? along;
        const fast = from !== null && (moved * 1000) / Math.max(1000, found.at - from.at) > FASTER_THAN_WALKING;
        // Along the track and too fast or far for a walk: a train has left with them on it. Riders who
        // got on somewhere else than planned have to come further before that is sure.
        const boarded =
          s !== null && s > 0 && (r.atStart ? moved > LEFT_START_M && (fast || moved > TOO_FAR_TO_WALK_M) : moved > TOO_FAR_TO_WALK_M && fast);
        return boarded ? { ...seen, awayM, s, along: null, matched: true } : { ...seen, awayM, along };
      }
      const before = secondsAt(r, plan, found.at)!;
      const { s, awayM } = matchLocation(plan, found, { s: r.s, nowS: clockedAt(r, found.at) }, tracks, stationsById);
      if (s !== null) return { ...seen, awayM, s, matched: true, astraySince: null, arrived: s >= plan.totalS };
      // They said they were on the train, but they are nowhere near it.
      if (awayM > ASTRAY_M && !r.matched) return { ...seen, awayM, s: null, atStart: null, along: null };
      return { ...seen, awayM, s: before, astraySince: awayM > ASTRAY_M ? (r.astraySince ?? found.at) : null };
    };

    let id: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const listen = () => {
      if (id !== undefined) navigator.geolocation.clearWatch(id);
      id = navigator.geolocation.watchPosition(
        (position) => {
          // Some phones stamp locations with their own idea of the time.
          const found = { ...toFix(position), at: Date.now() };
          setHeard(found);
          askAgainIn(QUIET_MS);
          if (found.accuracyM > VAGUE_M) return;
          setFix(found);
          setNow(found.at);
          change((r) => take(r, found));
        },
        (error) => {
          if (error.code === error.PERMISSION_DENIED) change((r) => ({ ...r, useLocation: false }));
        },
        { enableHighAccuracy: true, maximumAge: 0 },
      );
    };
    // Standing still and having no signal are both silent. A new watch tells them apart: it answers
    // at once wherever there is a location to give.
    const askAgainIn = (ms: number) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!document.hidden) listen();
        askAgainIn(RETRY_MS);
      }, ms);
    };

    // A page in the background hears nothing, which says nothing about the signal.
    let hiddenAt: number | null = null;
    const onVisibility = () => {
      const at = Date.now();
      if (document.hidden) {
        hiddenAt = at;
        return;
      }
      const since = hiddenAt ?? at;
      change((r) => (r.heardBy >= since ? { ...r, heardBy: Math.max(r.heardBy, at + FIRST_MS) } : r));
      listen();
      askAgainIn(QUIET_MS);
    };

    listen();
    askAgainIn(QUIET_MS);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      if (id !== undefined) navigator.geolocation.clearWatch(id);
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [watching, plan, tracks, stationsById, change]);

  const live = useMemo((): LiveTrip | null => {
    if (!run || !plan || !tracks) return null;
    const first = stationsById.get(plan.parts[0]!.part.stationIds[0]!)!;
    const s = secondsAt(run, plan, now);
    const moment = momentAt(plan, s);
    const gone = noSignal(run, now);
    const { awayM } = run;
    const toStart = fix ? haversineM(fix, first.location) : 0;

    const approach =
      s === null && fix && run.useLocation && !run.atStart && toStart > AT_START_M
        ? {
            distanceM: toStart,
            walkS: toStart <= WALKABLE_M ? toStart * WALK_S_PER_M : null,
            canBoard: gone || awayM === null || awayM <= ASTRAY_M,
          }
        : null;
    const astray =
      moment.phase !== "arrived" && run.matched && run.astraySince !== null && now - run.astraySince > ASTRAY_MS;

    let signal: Signal;
    if (!run.useLocation) signal = "off";
    else if (gone) signal = heard && heard.accuracyM > VAGUE_M && now - heard.at < LOST_MS ? "vague" : "lost";
    else if (!fix) signal = "finding";
    else signal = s !== null && awayM !== null && awayM > ON_TRACK_M ? "beside" : "location";

    // The location itself, unless it is on the track for all it can tell.
    const onTrack = s !== null && awayM !== null && awayM <= Math.max(SNAP_M, fix?.accuracyM ?? 0);
    const showFix = fix && !run.arrived && (approach !== null || astray || (!gone && !onTrack));
    return {
      plan,
      moment: approach ? { ...moment, phase: "approach" } : moment,
      approach,
      signal,
      awayM,
      accuracyM: heard?.accuracyM ?? null,
      astray,
      arrived: run.arrived,
      now,
      arriveAt:
        s !== null && (gone || run.arrived)
          ? run.at + (plan.totalS - run.s!) * 1000 // Counted from where they were last seen, so it stands still.
          : now + (moment.leftS + (approach?.walkS ?? 0)) * 1000,
      location: showFix ? fix : locationAt(plan, moment.spot, tracks, stationsById),
      fix,
      ridden: s === null ? [] : travelled(plan, moment.spot, tracks, stationsById),
    };
  }, [run, plan, tracks, stationsById, fix, heard, now]);

  useAwake(live !== null && live.moment.phase !== "arrived");

  return {
    /** The rider has set off on this trip; `live` follows once its route is known. */
    active,
    live,
    start,
    end,
    undoEnd,
    resume,
    putAt,
  };
}

