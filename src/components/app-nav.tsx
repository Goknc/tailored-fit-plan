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

/** Üstte sabit menü; alt sayfalarda (ör. /program/history) üst sayfa seçili görünür */
export function AppNav() {
  const pathname = usePathname();

  return (
    <nav aria-label={t.label} className="sticky top-0 z-40 border-b bg-white">
      {/* 6 sekme masaüstünde tek satıra sığar; dar ekranda yana kayar */}
      <ul className="mx-auto flex max-w-3xl gap-1 overflow-x-auto px-4 sm:justify-center">
        {ITEMS.map(({ href, label, Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-1.5 border-b-2 px-2 py-3 text-sm",
                  active
                    ? "border-neutral-900 font-semibold text-neutral-900"
                    : "border-transparent text-neutral-500 hover:text-neutral-900",
                )}
              >
                <Icon aria-hidden className="size-4" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
