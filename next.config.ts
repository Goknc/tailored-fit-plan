import type { NextConfig } from "next";
import { DESIGN } from "./src/lib/design";

const isDev = process.env.NODE_ENV === "development";

/**
 * Nonce kullanılmıyor: nonce her sayfanın istek anında üretilmesini ister, /about ve /privacy ise statik.
 * Bu yüzden satır içi betiğe izin var; dış kaynaklar ise yalnızca aşağıdakiler.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://images.unsplash.com https://raw.githubusercontent.com https://i.ytimg.com",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "frame-src https://www.youtube-nocookie.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  // YouTube gömülü oynatıcı yönlendiren adresi ister; "no-referrer" videoları bozar
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Derleme anında sabit olur: pasif tasarımların kodu pakete girmez (src/lib/design.ts)
  env: { APP_DESIGN: DESIGN },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  cacheComponents: false,
  images: {
    // AVIF aynı görüntüde WebP'den küçük; desteklemeyen tarayıcı WebP alır
    formats: ["image/avif", "image/webp"],
    qualities: [75],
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
