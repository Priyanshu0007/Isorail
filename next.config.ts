import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Links saved when Isorail only covered Delhi still work. Trips first opened at `/`, then at `/map`.
  redirects: async () => [
    ...["from", "to"].map((key) => ({
      source: "/",
      has: [{ type: "query" as const, key }],
      destination: "/delhi/map",
      permanent: false,
    })),
    { source: "/map", destination: "/delhi/map", permanent: false },
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
