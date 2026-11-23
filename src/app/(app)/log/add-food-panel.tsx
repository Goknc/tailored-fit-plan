"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MEALS } from "@/domain/nutrition/meal-log";
import type { FoodSearchResult } from "@/server/meal-log";
import { FoodThumb } from "@/components/food-thumb";
import { tr } from "@/i18n/tr";

const t = tr.log;
const SEARCH_DELAY_MS = 250;

/** Besin arar; sonuca dokununca 1 porsiyon ekler (miktar sonradan düzenlenir). */
export function AddFoodPanel({
  meal,
  date,
  onAdded,
}: {
  meal: (typeof MEALS)[number];
  date: string;
  onAdded: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FoodSearchResult[] | null>(null);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const inputId = `food-search-${meal}`;
  const trimmed = query.trim();

  // Yazmayı bırakınca ara; eski bir aramanın cevabı yenisinin üzerine yazılmasın
  useEffect(() => {
    if (!trimmed) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const res = await fetch(`/api/foods?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      }).catch(() => null);
      if (controller.signal.aborted) return;
      if (res?.ok) {
        setResults((await res.json()).foods);
        setError(false);
      } else {
        setError(true);
      }
    }, SEARCH_DELAY_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed]);

  async function add(foodId: string) {
    setAddingId(foodId);
    setError(false);
    const res = await fetch("/api/meals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, meal, foodId, amount: { servings: 1 } }),
    }).catch(() => null);
    setAddingId(null);
    if (!res?.ok) {
      setError(true);
      return;
    }
    router.refresh();
    onAdded();
  }

  const shown = trimmed ? results : null;

  return (
    <div className="space-y-2 border-2 border-dashed border-riso-ink/40 bg-riso-paper p-3">
      <Label htmlFor={inputId}>{t.searchLabel}</Label>
      <Input
        id={inputId}
        type="search"
        autoFocus
        autoComplete="off"
        placeholder={t.searchPlaceholder}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          if (!e.target.value.trim()) setResults(null);
        }}
      />

      <div aria-live="polite">
        {trimmed && results === null && !error && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden /> {t.searching}
          </p>
        )}
        {shown?.length === 0 && <p className="text-sm text-muted-foreground">{t.noResults}</p>}
        {error && <p className="text-sm text-destructive">{t.error}</p>}
      </div>

      {shown && shown.length > 0 && (
        <ul className="space-y-1">
          {shown.map((food) => (
            <li key={food.id}>
              <button
                type="button"
                disabled={addingId !== null}
                onClick={() => void add(food.id)}
                className="flex w-full items-center gap-3 border-2 border-riso-ink/25 bg-riso-sheet p-2 text-left text-sm transition-colors hover:border-riso-ink hover:bg-riso-yellow/40 disabled:opacity-50"
              >
                <FoodThumb foodKey={food.key} size={48} />
                <span className="min-w-0 flex-1">
                  <span className="block">
                    {food.nameTr}
                    {food.source === "ESTIMATE" && (
                      <span className="font-type ml-2 border border-riso-ink/40 px-1 text-[11px] text-muted-foreground uppercase">
                        {t.estimated}
                      </span>
                    )}
                  </span>
                  <span className="font-type text-xs text-muted-foreground">
                    {t.perServing(tr.enums.servingUnit[food.servingUnit], food.kcal)}
                  </span>
                </span>
                {addingId === food.id && <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
