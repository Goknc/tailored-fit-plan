import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: false,
  images: {
    // free-exercise-db hareket görselleri (public domain)
    remotePatterns: [new URL("https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/**")],
  },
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
