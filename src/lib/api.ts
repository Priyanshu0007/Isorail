// Typed calls to the app's own REST API, for client components. `city` is a city's id.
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

/** True when the stations are on parts of a network that don't meet, so asking again won't help. */
export const isNoRoute = (error: Error) => error instanceof ApiRequestError && error.code === "no-route";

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
  network: (city: string, signal?: AbortSignal) => getJson<NetworkResponse>(`/api/${city}/network`, signal),

  status: (city: string, signal?: AbortSignal) => getJson<NetworkStatus>(`/api/${city}/status`, signal),

  places: async (city: string, signal?: AbortSignal) => (await getJson<PlacesResponse>(`/api/${city}/places`, signal)).places,

  journey: async (city: string, from: string, to: string, mode: RouteMode, signal?: AbortSignal) => {
    const params = new URLSearchParams({ from, to, mode });
    return (await getJson<{ journey: Journey }>(`/api/${city}/journey?${params}`, signal)).journey;
  },

  nearby: async (city: string, lat: number, lng: number, limit = 1) => {
    const params = new URLSearchParams({ lat: String(lat), lng: String(lng), limit: String(limit) });
    return (await getJson<{ stations: NearbyStation[] }>(`/api/${city}/stations/nearby?${params}`)).stations;
  },
};
