import type { MetadataRoute } from "next";

/** What a phone needs to put Isorail on its home screen. `scripts/make-icons.mjs` draws the icons. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Isorail",
    short_name: "Isorail",
    description: "Plan a metro trip on the map: route, changes, travel time and fare between any two stations.",
    start_url: "/",
    display: "standalone",
    background_color: "#10295c",
    theme_color: "#10295c",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
