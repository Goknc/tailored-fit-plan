"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Menüler arasında sekmeyle geçiş: aynı anda tek menü görünür, sayfa kısa kalır */
export function MenuTabs({ tabs }: { tabs: { id: string; label: string; meta: string; panel: ReactNode }[] }) {
  const [active, setActive] = useState(0);
  return (
    <div className="space-y-5">
      <div role="tablist" aria-label="Menüler" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tabs.map((tab, i) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={i === active}
            aria-controls={`panel-${tab.id}`}
            onClick={() => setActive(i)}
            className={cn(
              "flex flex-col items-start rounded-xl border px-4 py-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              i === active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50",
            )}
          >
            <span className="font-hero text-lg leading-tight">{tab.label}</span>
            <span className={cn("text-xs tabular-nums", i === active ? "text-primary-foreground/80" : "text-muted-foreground")}>{tab.meta}</span>
          </button>
        ))}
      </div>
      {tabs.map((tab, i) => (
        <div key={tab.id} role="tabpanel" id={`panel-${tab.id}`} aria-labelledby={`tab-${tab.id}`} hidden={i !== active}>
          {tab.panel}
        </div>
      ))}
    </div>
  );
}
