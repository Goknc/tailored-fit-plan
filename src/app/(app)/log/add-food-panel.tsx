"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MEALS } from "@/domain/nutrition/meal-log";
import type { FoodSearchResult } from "@/server/meal-log";
import { FoodThumb } from "@/components/food-thumb";
import { cn } from "@/lib/utils";
import { FavoriteButton, useFavorites } from "./favorites";
import { tr } from "@/i18n/tr";

const t = tr.log;
const SEARCH_DELAY_MS = 250;

/** Besin arar, arama boşken favorileri gösterir; sonuca dokununca 1 porsiyon ekler (miktar sonradan düzenlenir). */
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
  const { foods: favorites } = useFavorites();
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
  const options = trimmed ? (results ?? []) : favorites;

  return (
    <div className="rounded-lg space-y-2 border border-dashed bg-muted/50 p-3">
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

      {/* Arama boşken favoriler: sık yenenler aramadan eklenir */}
      {!trimmed && <p className="text-xs font-medium text-muted-foreground">{t.favorites}</p>}
      {!trimmed && favorites.length === 0 && <p className="text-xs text-muted-foreground">{t.noFavorites}</p>}

      {options.length > 0 && (
        <ul className={cn("space-y-1", !trimmed && "max-h-96 overflow-y-auto")}>
          {options.map((food) => (
            <li key={food.id} className="flex items-center gap-1 rounded-lg border bg-card pr-2">
              <button
                type="button"
                disabled={addingId !== null}
                onClick={() => void add(food.id)}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-2 text-left text-sm transition-colors hover:bg-muted disabled:opacity-50"
              >
                <FoodThumb foodKey={food.key} category={food.category} size={56} />
                <span className="min-w-0 flex-1">
                  <span className="block">
                    {food.nameTr}
                    {food.source === "ESTIMATE" && (
                      <span className="ml-2 border border-border px-1 text-[11px] text-muted-foreground">
                        {t.estimated}
                      </span>
                    )}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {t.perServing(tr.enums.servingUnit[food.servingUnit], food.kcal)}
                  </span>
                </span>
                {addingId === food.id && <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />}
              </button>
              <FavoriteButton food={food} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
