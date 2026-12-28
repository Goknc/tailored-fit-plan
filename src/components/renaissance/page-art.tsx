"use client";

import { usePathname } from "next/navigation";

/** Sayfanın konusuna göre başlığın arkasındaki eser */
function artFor(path: string) {
  if (/diet|log/.test(path)) return "fruit";
  if (/training|workout/.test(path)) return "anatomy";
  if (/progress|calendar/.test(path)) return "stars";
  return "temple";
}

/** Uygulama sayfalarının üst köşesinde, sıvaya karışarak kaybolan resim */
export function PageArt() {
  const art = artFor(usePathname());
  return <div key={art} aria-hidden className={`rn-page-art rn-page-${art}`} />;
}
