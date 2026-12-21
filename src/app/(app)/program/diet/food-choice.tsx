"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Trash2 } from "lucide-react";
import { FoodThumb } from "@/components/food-thumb";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";
import type { FoodAlternative } from "@/server/menu-swap";

const t = tr.dietPlan.swap;
const numberFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });
/** İlk bakışta gösterilen alternatif sayısı; fazlası "+N seçenek" ile açılır */
const VISIBLE = 4;

type Props = {
  menuItemId: string;
  group: string;
  food: { key: string; name: string; category: string };
  amount: string;
  kcal: number;
  alternatives: readonly FoodAlternative[];
};

const unit = (u: string) => tr.enums.servingUnit[u as keyof typeof tr.enums.servingUnit] ?? "";

/**
 * Menüdeki bir kalem: üstte genel grup ("Çorba"), ortada seçili besin, altında aynı gruptan
 * tek tıkla seçilebilen alternatifler. Seçince porsiyon kalori korunacak şekilde ayarlanır.
 */
export function FoodChoice({ menuItemId, group, food, amount, kcal, alternatives }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(key: string, url: string, method: "POST" | "DELETE", body: unknown) {
    setBusy(key);
    setError(null);
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    setBusy(null);
    if (!res?.ok) return setError(t.saveError);
    setConfirmRemove(false);
    router.refresh();
  }

  const shown = expanded ? alternatives : alternatives.slice(0, VISIBLE);
  const hidden = alternatives.length - VISIBLE;

  return (
    <li className="flex flex-col rounded-2xl border bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold tracking-[0.14em] text-primary uppercase">{group}</p>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={t.removeLabel(food.name)}
          onClick={() => setConfirmRemove((v) => !v)}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 aria-hidden />
        </Button>
      </div>

      {/* Seçili besin */}
      <div className="mt-3 flex items-center gap-4">
        <FoodThumb foodKey={food.key} category={food.category} size={72} className="shrink-0 rounded-full ring-2 ring-primary/30" />
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-primary">
            <Check className="size-3.5" aria-hidden />
            {t.chosen}
          </p>
          <p className="font-hero text-lg leading-snug">{food.name}</p>
          <p className="text-sm text-muted-foreground tabular-nums">
            {amount} · {kcal} kcal
          </p>
        </div>
      </div>

      {confirmRemove && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-destructive/50 p-3 text-xs">
          <span className="flex-1">{t.removeConfirm(food.name)}</span>
          <Button
            type="button"
            variant="destructive"
            size="xs"
            disabled={busy !== null}
            onClick={() => void send("remove", `/api/program/menu-items/${menuItemId}`, "DELETE", { exclude: false })}
          >
            {busy === "remove" && <Loader2 className="animate-spin" aria-hidden />}
            {t.remove}
          </Button>
          <Button type="button" variant="outline" size="xs" onClick={() => setConfirmRemove(false)}>
            {t.close}
          </Button>
        </div>
      )}

      {/* Alternatifler */}
      <div className="mt-4 border-t pt-3">
        <p className="text-xs text-muted-foreground">{alternatives.length > 0 ? t.alternatives : t.noAlternatives}</p>
        {alternatives.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {shown.map((alt) => (
              <li key={alt.id}>
                <button
                  type="button"
                  disabled={busy !== null}
                  title={`${numberFormat.format(alt.servings)} ${unit(alt.servingUnit)} · ${alt.kcal} kcal`}
                  onClick={() =>
                    void send(alt.id, `/api/program/menu-items/${menuItemId}/replace`, "POST", { foodId: alt.id, exclude: false })
                  }
                  className={cn(
                    "flex items-center gap-2 rounded-full border bg-background py-1 pr-3 pl-1 text-left text-sm transition-colors",
                    "hover:border-primary hover:bg-accent disabled:opacity-50",
                  )}
                >
                  {busy === alt.id ? (
                    <span className="grid size-7 place-items-center">
                      <Loader2 className="size-4 animate-spin" aria-hidden />
                    </span>
                  ) : (
                    <FoodThumb foodKey={alt.key} category={alt.category} size={28} className="rounded-full" />
                  )}
                  <span>{alt.name}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{alt.kcal}</span>
                </button>
              </li>
            ))}
            {hidden > 0 && (
              <li>
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  className="rounded-full px-3 py-1.5 text-sm font-medium text-primary hover:bg-accent"
                >
                  {expanded ? t.less : t.more(hidden)}
                </button>
              </li>
            )}
          </ul>
        )}
      </div>

      <div aria-live="polite">{error && <p className="mt-2 text-xs text-destructive">{error}</p>}</div>
    </li>
  );
}
