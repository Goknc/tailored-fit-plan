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
import { tr } from "@/i18n/tr";

const t = tr.nav;

/** Menü öğesi yanındaki küçük uyarı (ör. ölçü zamanı), href → metin */
type Badges = Record<string, string>;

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

function Logo() {
  return (
    <Link href="/today" aria-label="GokoFit" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
      <span aria-hidden className="flex size-7 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
        G
      </span>
      GokoFit
    </Link>
  );
}

function NavList({ pathname, onNavigate, badges }: { pathname: string; onNavigate?: () => void; badges: Badges }) {
  return (
    <nav aria-label={t.label} className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
      {GROUPS.map((group) => (
        <div key={group.label}>
          <p className="px-3 pb-1.5 text-xs font-medium text-muted-foreground">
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
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                      active ? "bg-primary font-medium text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <item.Icon className="size-4" aria-hidden />
                    <span className="flex-1">{item.label}</span>
                    {badges[item.href] && (
                      <span className="rounded-full bg-tone-blue-soft px-2 py-0.5 text-[11px] font-medium text-tone-blue-text">
                        {badges[item.href]}
                      </span>
                    )}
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
  badges,
}: {
  pathname: string;
  user: { name: string; email: string };
  onNavigate?: () => void;
  badges: Badges;
}) {
  return (
    <>
      <div className="flex h-16 shrink-0 items-center px-6">
        <Logo />
      </div>
      <NavList pathname={pathname} onNavigate={onNavigate} badges={badges} />
      <div className="space-y-3 border-t p-4">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold">
            {user.name.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <SignOutButton className="w-full" />
        <p className="text-[11px] leading-snug text-muted-foreground">{t.aiNote}</p>
        <div className="flex gap-3 text-[11px] text-muted-foreground">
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
export function AppSidebar({ user, badges = {} }: { user: { name: string; email: string }; badges?: Badges }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex">
        <SidebarBody pathname={pathname} user={user} badges={badges} />
      </aside>

      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-card/95 px-4 backdrop-blur lg:hidden">
        <Logo />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t.openMenu}
          aria-expanded={open}
          className="rounded-lg border p-1.5 text-foreground hover:bg-muted"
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
            className="absolute inset-0 bg-foreground/40"
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-sidebar text-sidebar-foreground shadow-xl">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t.closeMenu}
              className="absolute top-3.5 right-3 rounded-lg p-1 hover:bg-muted"
            >
              <X className="size-5" />
            </button>
            <SidebarBody pathname={pathname} user={user} badges={badges} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
    </>
  );
}
