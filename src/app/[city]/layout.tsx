import { cityParams } from "@/lib/metro/cities";

/** Prerenders everything under `/{city}` once per city. Each page checks its own address with `cityOf`. */
export const generateStaticParams = cityParams;

export default function CityLayout({ children }: LayoutProps<"/[city]">) {
  return children;
}
