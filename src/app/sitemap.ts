import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Yalnızca herkese açık sayfalar; diğerleri giriş ister */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/about", "/privacy"].map((path) => ({ url: new URL(path, SITE_URL).toString() }));
}
