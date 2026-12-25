"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/toaster";
import type { FoodSearchResult } from "@/server/meal-log";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";

const t = tr.log;

type Favorites = {
  foods: FoodSearchResult[];
  pending: ReadonlySet<string>;
  toggle: (food: FoodSearchResult) => Promise<void>;
};

const FavoritesContext = createContext<Favorites | null>(null);

export function useFavorites(): Favorites {
  const value = useContext(FavoritesContext);
  if (!value) throw new Error("FavoritesProvider eksik");
  return value;
}

/** Sayfadaki bütün yıldızlar ve favori listeleri aynı durumu paylaşır */
export function FavoritesProvider({ initial, children }: { initial: FoodSearchResult[]; children: ReactNode }) {
  const [foods, setFoods] = useState(initial);
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());

  async function toggle(food: FoodSearchResult) {
    const adding = !foods.some((f) => f.id === food.id);
    const set = (on: boolean) =>
      setFoods((list) => {
        const rest = list.filter((f) => f.id !== food.id);
        return on ? [...rest, food].sort((a, b) => a.nameTr.localeCompare(b.nameTr, "tr")) : rest;
      });

    // Yıldız hemen değişir; kayıt başarısız olursa eski haline döner
    set(adding);
    setPending((p) => new Set(p).add(food.id));
    const res = await fetch(`/api/favorite-foods/${encodeURIComponent(food.id)}`, {
      method: adding ? "PUT" : "DELETE",
    }).catch(() => null);
    setPending((p) => new Set([...p].filter((id) => id !== food.id)));
    if (!res?.ok) {
      set(!adding);
      toast(t.error, "warning");
    }
  }

  return <FavoritesContext value={{ foods, pending, toggle }}>{children}</FavoritesContext>;
}

export function FavoriteButton({ food }: { food: FoodSearchResult }) {
  const { foods, pending, toggle } = useFavorites();
  const active = foods.some((f) => f.id === food.id);
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-pressed={active}
      aria-label={t.favoriteOf(food.nameTr)}
      title={active ? t.removeFavorite : t.addFavorite}
      disabled={pending.has(food.id)}
      onClick={() => void toggle(food)}
    >
      <Star className={cn(active ? "fill-tone-amber-text text-tone-amber-text" : "text-muted-foreground")} />
    </Button>
  );
}
