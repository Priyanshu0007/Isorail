/** The cookie holding the id of the city a rider last chose, so `/` opens on it again. */
export const CITY_COOKIE = "city";

const YEAR_S = 31_536_000;

export function rememberCity(id: string) {
  document.cookie = `${CITY_COOKIE}=${id}; path=/; max-age=${YEAR_S}; samesite=lax`;
}
