"use client";

import { useState } from "react";
import { Cookie, Moon, Plus, Sun, Sunrise, X, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MEALS } from "@/domain/nutrition/meal-log";
import type { LoggedEntry } from "@/server/meal-log";
import { INK, ON_INK, type Ink } from "@/components/riso/riso";
import { tr } from "@/i18n/tr";
import { AddFoodPanel } from "./add-food-panel";
import { EntryRow } from "./entry-row";

const t = tr.log;

const MEAL_ICONS: Record<(typeof MEALS)[number], LucideIcon> = {
  BREAKFAST: Sunrise,
  LUNCH: Sun,
  DINNER: Moon,
  SNACK: Cookie,
};

/** Öğünlerin mürekkebi: sabah sarı, öğle pembe, akşam mavi, ara öğün sarı */
const MEAL_INKS: Record<(typeof MEALS)[number], Ink> = {
  BREAKFAST: "yellow",
  LUNCH: "pink",
  DINNER: "blue",
  SNACK: "yellow",
};

export function MealSection({
  meal,
  date,
  entries,
  kcal,
}: {
  meal: (typeof MEALS)[number];
  date: string;
  entries: LoggedEntry[];
  kcal: number;
}) {
  const [adding, setAdding] = useState(false);
  const titleId = `meal-${meal}`;
  const Icon = MEAL_ICONS[meal];
  const ink = MEAL_INKS[meal];

  return (
    <section aria-labelledby={titleId} className="space-y-3 border bg-card p-5">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-riso-ink" style={{ background: INK[ink], color: ON_INK[ink] }}>
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="text-xl font-extrabold tracking-tight">
            {t.meals[meal]}
          </h2>
          <p className="font-type text-xs text-muted-foreground">
            {entries.length > 0 ? t.mealMeta(entries.length, kcal) : t.empty}
          </p>
        </div>
        <Button
          type="button"
          variant={adding ? "outline" : "default"}
          size={adding ? "icon" : "sm"}
          aria-expanded={adding}
          aria-label={adding ? t.cancel : undefined}
          onClick={() => setAdding((a) => !a)}
        >
          {adding ? (
            <X />
          ) : (
            <>
              <Plus aria-hidden /> {t.add}
            </>
          )}
        </Button>
      </div>

      {adding && <AddFoodPanel meal={meal} date={date} onAdded={() => setAdding(false)} />}

      {entries.length > 0 && (
        <ul className="divide-y divide-dashed divide-riso-ink/30 border-t-2 border-riso-ink">
          {entries.map((entry) => (
            <EntryRow key={entry.id} entry={entry} />
          ))}
        </ul>
      )}
    </section>
  );
}
