"use client";

import { usePathname } from "next/navigation";

const APP_PATHS = ["/today", "/calendar", "/log", "/workout", "/program", "/progress", "/settings"];

/** Ana sayfanın kendi footer'ı, panel sayfalarının sol menüsünde aynı bağlantılar var; oralarda gizlenir */
export function SiteFooterGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/" || APP_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;
  return children;
}
