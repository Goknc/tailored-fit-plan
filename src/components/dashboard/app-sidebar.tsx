"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  ChartLine,
  ClipboardList,
  Dumbbell,
  LayoutDashboard,
  Menu,
  Salad,
  Settings,
  Utensils,
  X,
  Activity,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SignOutButton } from "@/components/sign-out-button";
import { Misprint } from "@/components/riso/riso";
import { tr } from "@/i18n/tr";

const t = tr.nav;

type Item = { href: string; label: string; Icon: LucideIcon; exact?: boolean; also?: string[] };

const GROUPS: { label: string; items: Item[] }[] = [
  {
    label: t.groups.general,
    items: [
      { href: "/today", label: t.dashboard, Icon: LayoutDashboard },
      { href: "/calendar", label: t.calendar, Icon: CalendarDays },
    ],
  },
  {
    label: t.groups.plan,
    items: [
      { href: "/program", label: t.overview, Icon: ClipboardList, exact: true, also: ["/program/history"] },
      { href: "/program/diet", label: t.diet, Icon: Salad },
      { href: "/program/training", label: t.training, Icon: Dumbbell },
    ],
  },
  {
    label: t.groups.logs,
    items: [
      { href: "/log", label: t.foodLog, Icon: Utensils },
      { href: "/workout", label: t.workoutLog, Icon: Activity },
    ],
  },
  {
    label: t.groups.tracking,
    items: [{ href: "/progress", label: t.tracking, Icon: ChartLine }],
  },
  {
    label: t.groups.account,
    items: [{ href: "/settings", label: t.profile, Icon: Settings }],
  },
];

function isActive(pathname: string, item: Item): boolean {
  if (item.also?.some((p) => pathname.startsWith(p))) return true;
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function NavList({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav aria-label={t.label} className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
      {GROUPS.map((group) => (
        <div key={group.label}>
          <p className="font-type px-3 pb-2 text-[11px] font-semibold tracking-[0.12em] text-riso-ink/60 uppercase">
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(pathname, item);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex items-center gap-3 px-3 py-2 text-[15px]",
                      active ? "font-extrabold" : "text-riso-ink/80 hover:text-riso-ink",
                    )}
                  >
                    {/* Fosforlu kalem: aktif sayfada tam, üstüne gelince alttan yükselir */}
                    <span
                      aria-hidden
                      className={cn(
                        "absolute inset-x-1 bottom-1 bg-riso-yellow mix-blend-multiply transition-all",
                        active ? "top-1" : "top-[85%] opacity-0 group-hover:top-[55%] group-hover:opacity-100",
                      )}
                    />
                    <item.Icon className="relative size-4" aria-hidden />
                    <span className="relative flex-1">{item.label}</span>
                    {active && <span aria-hidden className="relative size-2 rounded-full bg-riso-pink" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarBody({
  pathname,
  user,
  onNavigate,
}: {
  pathname: string;
  user: { name: string; email: string };
  onNavigate?: () => void;
}) {
  return (
    <>
      <div className="flex h-16 shrink-0 items-center border-b-2 border-sidebar-border px-6">
        <Link href="/today" aria-label="GokoFit">
          <Misprint className="font-script text-3xl" offset={[3, 2]}>
            GokoFit
          </Misprint>
        </Link>
      </div>
      <NavList pathname={pathname} onNavigate={onNavigate} />
      <div className="space-y-3 border-t-2 border-sidebar-border p-4">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-riso-pink text-sm font-extrabold text-riso-ink">
            {user.name.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="font-type truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <SignOutButton className="w-full" />
        <p className="font-type text-[11px] leading-snug text-muted-foreground">{t.aiNote}</p>
        <div className="font-type flex gap-3 text-[11px] text-muted-foreground">
          <Link href="/about" className="hover:text-foreground">
            {tr.footer.about}
          </Link>
          <Link href="/privacy" className="hover:text-foreground">
            {tr.footer.privacy}
          </Link>
        </div>
      </div>
    </>
  );
}

/** Masaüstünde sabit sol menü; mobilde üst çubuk + açılır çekmece */
export function AppSidebar({ user }: { user: { name: string; email: string } }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r-2 border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex">
        <SidebarBody pathname={pathname} user={user} />
      </aside>

      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b-2 border-riso-ink bg-riso-paper/95 px-4 backdrop-blur lg:hidden">
        <Link href="/today" aria-label="GokoFit">
          <Misprint className="font-script text-2xl" offset={[2, 2]}>
            GokoFit
          </Misprint>
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t.openMenu}
          aria-expanded={open}
          className="border-2 border-riso-ink bg-riso-sheet p-1.5 text-foreground hover:bg-riso-yellow"
        >
          <Menu className="size-5" />
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t.label}>
          <button
            type="button"
            aria-label={t.closeMenu}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-riso-ink/55"
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r-2 border-riso-ink bg-sidebar text-sidebar-foreground shadow-[6px_0_0_rgb(255_72_176/0.5)]">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t.closeMenu}
              className="absolute top-3.5 right-3 border-2 border-riso-ink bg-riso-sheet p-1 hover:bg-riso-yellow"
            >
              <X className="size-5" />
            </button>
            <SidebarBody pathname={pathname} user={user} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
    </>
  );
}
