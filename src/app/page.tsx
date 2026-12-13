import { Suspense } from "react";

import { JourneyPlanner } from "./_components/JourneyPlanner";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<main className="h-dvh w-full bg-bg" aria-busy="true" />}>
      <JourneyPlanner searchParams={searchParams} />
    </Suspense>
  );
}
