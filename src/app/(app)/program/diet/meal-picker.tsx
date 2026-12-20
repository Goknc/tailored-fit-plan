"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type MealChoice = { id: string; label: string; meta: string; kcal: number; panel: ReactNode };

/** Gün akışı: solda öğün listesi, sağda seçilen öğünün tabağı */
export function MealPicker({ heading, meals }: { heading: string; meals: MealChoice[] }) {
  const [active, setActive] = useState(0);
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
      <div className="space-y-3">
        <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">{heading}</p>
        <div role="tablist" aria-orientation="vertical" className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
          {meals.map((meal, i) => (
            <button
              key={meal.id}
              type="button"
              role="tab"
              id={`meal-tab-${meal.id}`}
              aria-selected={i === active}
              aria-controls={`meal-panel-${meal.id}`}
              onClick={() => setActive(i)}
              className={cn(
                "flex items-center justify-between gap-3 rounded-2xl border px-5 py-4 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                i === active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50",
              )}
            >
              <span className="min-w-0">
                <span className={cn("block text-xs uppercase tabular-nums", i === active ? "text-primary-foreground/80" : "text-muted-foreground")}>
                  {meal.meta}
                </span>
                <span className="font-hero mt-1 block text-xl leading-tight">{meal.label}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="stat-value block text-2xl leading-none tabular-nums">{meal.kcal}</span>
                <span className={cn("text-xs", i === active ? "text-primary-foreground/80" : "text-muted-foreground")}>kcal</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      {meals.map((meal, i) => (
        <div key={meal.id} role="tabpanel" id={`meal-panel-${meal.id}`} aria-labelledby={`meal-tab-${meal.id}`} hidden={i !== active}>
          {meal.panel}
        </div>
      ))}
    </div>
  );
}
