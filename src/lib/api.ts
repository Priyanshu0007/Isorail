// Typed calls to the app's own REST API, for client components.
import type {
  ApiError,
  Journey,
  NearbyStation,
  NetworkResponse,
  NetworkStatus,
  PlacesResponse,
  RouteMode,
} from "@/lib/metro/types";

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(path, { signal, headers: { Accept: "application/json" } });
  const body = (await res.json().catch(() => null)) as T | ApiError | null;
  if (!res.ok || body === null) {
    const error = body && typeof body === "object" && "error" in body ? (body as ApiError).error : null;
    throw new ApiRequestError(error?.message ?? `Request failed (${res.status})`, res.status, error?.code ?? "http");
  }
  return body as T;
}

export const api = {
  network: (signal?: AbortSignal) => getJson<NetworkResponse>("/api/network", signal),

  status: (signal?: AbortSignal) => getJson<NetworkStatus>("/api/status", signal),

  places: async (signal?: AbortSignal) => (await getJson<PlacesResponse>("/api/places", signal)).places,

  journey: async (from: string, to: string, mode: RouteMode, signal?: AbortSignal) => {
    const params = new URLSearchParams({ from, to, mode });
    return (await getJson<{ journey: Journey }>(`/api/journey?${params}`, signal)).journey;
  },

  nearby: async (lat: number, lng: number, limit = 1) => {
    const params = new URLSearchParams({ lat: String(lat), lng: String(lng), limit: String(limit) });
    return (await getJson<{ stations: NearbyStation[] }>(`/api/stations/nearby?${params}`)).stations;
  },
};
