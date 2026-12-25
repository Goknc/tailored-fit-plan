"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MEALS } from "@/domain/nutrition/meal-log";
import type { LoggedEntry } from "@/server/meal-log";
import { TONE } from "@/components/kit/kit";
import { MEAL_TONES } from "@/components/meal-style";
import { tr } from "@/i18n/tr";
import { AddFoodPanel } from "./add-food-panel";
import { CopyMealButton, type PreviousMeal } from "./copy-meal-button";
import { EntryRow } from "./entry-row";

const t = tr.log;

export function MealSection({
  meal,
  date,
  entries,
  kcal,
  previous,
  isToday,
}: {
  meal: (typeof MEALS)[number];
  date: string;
  entries: LoggedEntry[];
  kcal: number;
  /** Bir önceki günün aynı öğünü; boşsa null */
  previous: PreviousMeal | null;
  isToday: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const titleId = `meal-${meal}`;
  const ink = MEAL_TONES[meal];

  return (
    <section aria-labelledby={titleId} className="rounded-xl space-y-3 border bg-card p-5">
      <div className="flex items-center gap-3">
        <span aria-hidden className="h-10 w-1.5 shrink-0 rounded-full" style={{ background: TONE[ink] }} />
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="text-xl font-semibold tracking-tight">
            {t.meals[meal]}
          </h2>
          <p className="text-xs text-muted-foreground">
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

      {entries.length === 0 && previous && (
        <CopyMealButton meal={meal} date={date} previous={previous} isToday={isToday} />
      )}

      {adding && <AddFoodPanel meal={meal} date={date} onAdded={() => setAdding(false)} />}

      {entries.length > 0 && (
        <ul className="divide-y divide-border border-t">
          {entries.map((entry) => (
            <EntryRow key={entry.id} entry={entry} />
          ))}
        </ul>
      )}
    </section>
  );
}
