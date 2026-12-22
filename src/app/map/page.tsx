import type { Metadata } from "next";
import { Suspense } from "react";

import { JourneyPlanner } from "./_components/JourneyPlanner";

export const metadata: Metadata = {
  title: "Delhi Metro map",
  description: "Every Delhi Metro line and station on the city map, with routes, changes, travel time and fare.",
};

export default function MapPage() {
  return (
    <Suspense fallback={<main className="h-dvh w-full bg-bg" aria-busy="true" />}>
      <JourneyPlanner />
    </Suspense>
  );
}
