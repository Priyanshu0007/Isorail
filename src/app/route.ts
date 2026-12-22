import { NextResponse, type NextRequest } from "next/server";

import { CITY_COOKIE } from "@/lib/city-cookie";
import { DEFAULT_CITY_ID, isCityId } from "@/lib/metro/cities";

/** `/` opens the city chosen last, or the default one. */
export async function GET(request: NextRequest) {
  const chosen = request.cookies.get(CITY_COOKIE)?.value;
  const city = chosen && isCityId(chosen) ? chosen : DEFAULT_CITY_ID;
  return NextResponse.redirect(new URL(`/${city}`, request.url));
}
