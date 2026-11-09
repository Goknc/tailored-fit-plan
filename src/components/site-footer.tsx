"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { tr } from "@/i18n/tr";

const t = tr.footer;

const APP_PATHS = ["/today", "/calendar", "/log", "/workout", "/program", "/progress", "/settings"];

/** Tüm sayfaların altında; yasal metinlere her yerden ulaşılır. Ana sayfanın kendi footer'ı var. */
export function SiteFooter() {
  const pathname = usePathname();
  // Ana sayfanın kendi footer'ı, panel sayfalarının sol menüsünde aynı bağlantılar var
  if (pathname === "/" || APP_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;

  return (
    <footer className="mt-auto border-t">
      <div className="mx-auto flex max-w-md flex-wrap items-center gap-x-4 gap-y-1 px-6 py-4 text-xs text-muted-foreground">
        <span>{t.copyright(new Date().getFullYear())}</span>
        <Link href="/about" className="underline">
          {t.about}
        </Link>
        <Link href="/privacy" className="underline">
          {t.privacy}
        </Link>
      </div>
    </footer>
  );
}
