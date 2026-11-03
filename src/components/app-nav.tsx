"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartLine, ClipboardList, Dumbbell, House, User, Utensils } from "lucide-react";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";

const t = tr.nav;

const ITEMS = [
  { href: "/today", label: t.today, Icon: House },
  { href: "/log", label: t.log, Icon: Utensils },
  { href: "/workout", label: t.workout, Icon: Dumbbell },
  { href: "/program", label: t.program, Icon: ClipboardList },
  { href: "/progress", label: t.progress, Icon: ChartLine },
  { href: "/settings", label: t.settings, Icon: User },
] as const;

/** Uygulama sayfaları arasında alt menü; alt sayfalarda (ör. /program/history) üst sayfa seçili görünür */
export function AppNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label={t.label}
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-md grid-cols-6">
        {ITEMS.map(({ href, label, Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-0.5 py-2 text-[11px] leading-tight",
                  active ? "font-semibold text-neutral-900" : "text-neutral-500",
                )}
              >
                <Icon aria-hidden className="size-5" strokeWidth={active ? 2.5 : 2} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
