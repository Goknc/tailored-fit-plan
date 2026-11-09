"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MEALS } from "@/domain/nutrition/meal-log";
import type { LoggedEntry } from "@/server/meal-log";
import { tr } from "@/i18n/tr";
import { AddFoodPanel } from "./add-food-panel";
import { EntryRow } from "./entry-row";

const t = tr.log;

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

  return (
    <section aria-labelledby={titleId} className="space-y-2 rounded-2xl border bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 id={titleId} className="font-semibold">
          {t.meals[meal]}
          {kcal > 0 && <span className="ml-2 text-sm font-normal text-muted-foreground">{kcal} kcal</span>}
        </h2>
        <Button
          type="button"
          variant={adding ? "ghost" : "outline"}
          size="sm"
          aria-expanded={adding}
          onClick={() => setAdding((a) => !a)}
        >
          {adding ? (
            t.cancel
          ) : (
            <>
              <Plus aria-hidden /> {t.add}
            </>
          )}
        </Button>
      </div>

      {adding && <AddFoodPanel meal={meal} date={date} onAdded={() => setAdding(false)} />}

      {entries.length > 0 ? (
        <ul className="divide-y">
          {entries.map((entry) => (
            <EntryRow key={entry.id} entry={entry} />
          ))}
        </ul>
      ) : (
        !adding && <p className="text-sm text-muted-foreground">{t.empty}</p>
      )}
    </section>
  );
}
