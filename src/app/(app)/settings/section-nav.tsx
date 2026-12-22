"use client";

import { useEffect, useState } from "react";
import { Apple, Ban, Dumbbell, Ruler, ShieldCheck, Target } from "lucide-react";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";

const t = tr.settings;

const ITEMS = [
  { id: "body", label: t.sections.body, icon: Ruler },
  { id: "goal", label: t.sections.goal, icon: Target },
  { id: "training", label: t.sections.training, icon: Dumbbell },
  { id: "diet", label: t.sections.diet, icon: Apple },
  { id: "excluded", label: t.excluded.title, icon: Ban },
  { id: "account", label: tr.account.title, icon: ShieldCheck },
] as const;

/** Bölümler arası menü: masaüstünde solda sabit, mobilde yana kayan şerit; görünen bölüm vurgulanır */
export function SectionNav() {
  const [active, setActive] = useState<string>(ITEMS[0].id);

  useEffect(() => {
    const update = () => {
      // Sayfanın sonunda kısa bölümler üst çizgiye ulaşamaz; son bölüm seçili sayılır
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const passed = ITEMS.filter(({ id }) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < 160);
      setActive(atEnd && window.scrollY > 0 ? ITEMS[ITEMS.length - 1].id : (passed.at(-1)?.id ?? ITEMS[0].id));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <nav aria-label={t.navLabel} className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:sticky lg:top-8 lg:self-start lg:overflow-visible">
      <ul className="flex gap-1.5 lg:flex-col">
        {ITEMS.map(({ id, label, icon: Icon }) => (
          <li key={id} className="shrink-0">
            <a
              href={`#${id}`}
              aria-current={active === id ? "true" : undefined}
              className={cn(
                "flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                active === id ? "bg-accent font-medium text-accent-foreground" : "text-muted-foreground hover:bg-card hover:text-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden />
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
