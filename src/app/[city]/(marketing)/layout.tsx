import type { Viewport } from "next";
import { Suspense } from "react";

import { cityOf } from "@/app/[city]/_lib/city-of";
import { Signage } from "@/components/Signage";
import { citySummaries } from "@/lib/metro/cities";

import { SiteHeader } from "./_components/SiteHeader";

// The band at the top is the same colour by day and night.
export const viewport: Viewport = { themeColor: "#10295c" };

export default function MarketingLayout({ children, params }: LayoutProps<"/[city]">) {
  return (
    <Signage>
      <Suspense fallback={<div className="h-16 bg-band lg:h-[4.5rem]" />}>
        <CityHeader params={params} />
      </Suspense>
      {children}
    </Signage>
  );
}

async function CityHeader({ params }: Pick<LayoutProps<"/[city]">, "params">) {
  const { id } = await cityOf(params);
  return <SiteHeader cityId={id} cities={citySummaries()} />;
}
