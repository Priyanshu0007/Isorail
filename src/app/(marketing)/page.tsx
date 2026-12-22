import { cacheLife } from "next/cache";

import { getNetwork } from "@/lib/metro/network";
import { planJourney } from "@/lib/metro/service";

import { HowItWorks } from "./_components/HowItWorks";
import { LineStrips } from "./_components/LineStrips";
import { SiteFooter } from "./_components/SiteFooter";
import { SiteHeader } from "./_components/SiteHeader";
import { TripFinder } from "./_components/TripFinder";

/** The trip on show before anyone picks one. Our plan and DMRC's take the same route here, so the
    diagram doesn't change under the visitor when the live answer arrives. */
const EXAMPLE = { from: "hauz-khas", to: "ito" };

async function getLanding() {
  "use cache";
  cacheLife("hours");
  const { network, lines, stations, walks } = getNetwork();
  // Planned from our own network so the page never waits on DMRC; the browser asks for the live answer.
  const journey = await planJourney(EXAMPLE.from, EXAMPLE.to, "fastest", { live: false });
  return { lines, stations, walks, journey, syncedAt: network.source?.syncedAt };
}

export default async function Home() {
  const { lines, stations, walks, journey, syncedAt } = await getLanding();
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <TripFinder lines={lines} stations={stations} walks={walks} example={journey}>
          <h1 className="font-display text-[clamp(2.5rem,1.9rem+2.6vw,4.25rem)] leading-[1.02] font-bold tracking-[-0.02em] text-balance">
            Find your way across the Delhi Metro
          </h1>
          <p className="mt-4 max-w-[34rem] text-[17px] leading-[1.55] text-pretty text-ink-2 lg:text-lg">
            Isorail is a journey planner for the Delhi Metro. Pick two stations to see which train to take, where to
            change, how long it takes and what it costs.
          </p>
        </TripFinder>
        <HowItWorks />
        <LineStrips lines={lines} stations={stations} />
      </main>
      <SiteFooter stationCount={stations.length} syncedAt={syncedAt} />
    </>
  );
}
