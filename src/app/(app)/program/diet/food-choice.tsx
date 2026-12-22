"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Trash2 } from "lucide-react";
import { FoodThumb } from "@/components/food-thumb";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "@/components/toaster";
import { tr } from "@/i18n/tr";
import type { FoodAlternative } from "@/server/menu-swap";

const t = tr.dietPlan.swap;
const numberFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });
/** İlk bakışta gösterilen seçenek sayısı; fazlası "+N seçenek" ile açılır */
const VISIBLE = 5;

type Props = {
  menuItemId: string;
  group: string;
  food: FoodAlternative;
  /** Seçili besinin listedeki sırası */
  position: number;
  alternatives: readonly FoodAlternative[];
};

const amount = (f: FoodAlternative) =>
  `${numberFormat.format(f.servings)} ${tr.enums.servingUnit[f.servingUnit as keyof typeof tr.enums.servingUnit] ?? ""}`;

/**
 * Menüdeki bir kalem: başlıkta genel grup ("Çorba"), altında liste hâlinde seçenekler
 * (mercimek, ezogelin, tarhana...). İşaretli olan menüye sayılır; başka satıra dokununca değişir.
 */
export function FoodChoice({ menuItemId, group, food, position, alternatives }: Props) {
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
    toast(method === "DELETE" ? t.removedToast : t.changedToast);
    router.refresh();
  }

  const options = alternatives.toSpliced(position, 0, food);
  // Seçili besin ilk satırların dışındaysa son görünen satırda yer alır
  const shown = expanded ? options : position < VISIBLE ? options.slice(0, VISIBLE) : [...options.slice(0, VISIBLE - 1), food];
  const hidden = options.length - VISIBLE;

  return (
    <li className="flex flex-col rounded-2xl border bg-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="font-hero text-xl leading-snug">{group}</h4>
          <p className="text-sm text-muted-foreground tabular-nums">
            {amount(food)} · {food.kcal} kcal
          </p>
        </div>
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

      <ul aria-label={t.pickOne(group)} className="mt-3 divide-y border-t">
        {shown.map((option) => {
          const selected = option.id === food.id;
          return (
            <li key={option.id} className="py-1">
              <button
                type="button"
                aria-pressed={selected}
                disabled={busy !== null}
                onClick={() => {
                  if (!selected) void send(option.id, `/api/program/menu-items/${menuItemId}/replace`, "POST", { foodId: option.id, exclude: false });
                }}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors",
                  selected ? "bg-accent text-accent-foreground" : "hover:bg-muted disabled:opacity-60",
                )}
              >
                <FoodThumb foodKey={option.key} category={option.category} size={36} className="rounded-full" />
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-sm leading-snug", selected && "font-semibold")}>{option.name}</span>
                  <span className={cn("block text-xs tabular-nums", !selected && "text-muted-foreground")}>
                    {amount(option)} · {option.kcal} kcal
                  </span>
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "grid size-5 shrink-0 place-items-center rounded-full border",
                    selected && "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {busy === option.id ? <Loader2 className="size-3.5 animate-spin" /> : selected && <Check className="size-3.5" />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {hidden > 0 && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
          className="mt-1 self-start rounded-full px-2 py-1.5 text-sm font-medium text-primary hover:bg-accent"
        >
          {expanded ? t.less : t.more(hidden)}
        </button>
      )}

      <div aria-live="polite">{error && <p className="mt-2 text-xs text-destructive">{error}</p>}</div>
    </li>
  );
}
