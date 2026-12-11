import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: false,
  images: {
    // 90: ana sayfa banner fotoğrafları
    qualities: [75, 90],
    // free-exercise-db hareket görselleri (public domain); Unsplash besin fotoğrafları (optimize edilmeden, doğrudan gösterilir)
    remotePatterns: [new URL("https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/**"), new URL("https://images.unsplash.com/**"), new URL("https://i.ytimg.com/vi/**")],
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
