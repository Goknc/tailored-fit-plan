"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SERVING_STEP } from "@/domain/nutrition/foods";
import { MAX_GRAMS, MAX_SERVINGS, type Amount } from "@/domain/nutrition/meal-log";
import type { LoggedEntry } from "@/server/meal-log";
import { FoodThumb } from "@/components/food-thumb";
import { FavoriteButton } from "./favorites";
import { tr } from "@/i18n/tr";

const t = tr.log;
const numberFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

function amountLabel(entry: LoggedEntry): string {
  if (entry.grams !== null) return `${entry.grams} g`;
  return `${numberFormat.format(entry.servings)} ${tr.enums.servingUnit[entry.food.servingUnit]}`;
}

/** Gramla girilmiş kaydı porsiyona çevirirken en yakın 0.5'e yuvarlar (izin verilen aralıkta) */
function nearestStep(servings: number): number {
  const rounded = Math.round(servings / SERVING_STEP) * SERVING_STEP;
  return Math.min(MAX_SERVINGS, Math.max(SERVING_STEP, rounded));
}

export function EntryRow({ entry }: { entry: LoggedEntry }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [mode, setMode] = useState<"servings" | "grams">(entry.grams !== null ? "grams" : "servings");
  const [servings, setServings] = useState(nearestStep(entry.servings));
  const [grams, setGrams] = useState(String(entry.grams ?? entry.food.servingGrams));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const gramsId = `grams-${entry.id}`;

  async function send(method: "PATCH" | "DELETE", amount?: Amount) {
    setBusy(true);
    setError(false);
    const res = await fetch(`/api/meals/${entry.id}`, {
      method,
      headers: amount ? { "Content-Type": "application/json" } : undefined,
      body: amount ? JSON.stringify({ amount }) : undefined,
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      setError(true);
      return;
    }
    setEditing(false);
    router.refresh();
  }

  // Form her açılışta kaydın güncel halinden başlar (kaydet/vazgeç sonrası eski değer kalmasın)
  function openEditor() {
    setMode(entry.grams !== null ? "grams" : "servings");
    setServings(nearestStep(entry.servings));
    setGrams(String(entry.grams ?? entry.food.servingGrams));
    setError(false);
    setEditing(true);
  }

  const gramsValue = Number(grams);
  const gramsValid = Number.isInteger(gramsValue) && gramsValue >= 1 && gramsValue <= MAX_GRAMS;

  return (
    <li className="py-2">
      {/* Dar ekranda miktar ve düzenle butonları alt satıra iner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FoodThumb foodKey={entry.food.key} category={entry.food.category} size={80} />
        <div className="min-w-[9rem] flex-1">
          <p className="text-sm font-semibold">
            {entry.food.name}
            {entry.food.estimated && (
              <span className="ml-2 border border-border px-1 text-[11px] text-muted-foreground">{t.estimated}</span>
            )}
          </p>
          <p className="text-xs text-muted-foreground">
            {amountLabel(entry)} · {entry.nutrition.kcal} kcal
          </p>
        </div>
        {!editing && (
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <FavoriteButton food={entry.food} />
            {/* Porsiyonla girilen kayıtta miktar tek dokunuşla değişir; kalori yeniden hesaplanır */}
            {entry.grams === null && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label={t.decreaseOf(entry.food.name)}
                  disabled={busy || entry.servings <= SERVING_STEP}
                  onClick={() => void send("PATCH", { servings: nearestStep(entry.servings - SERVING_STEP) })}
                >
                  <Minus />
                </Button>
                <span className="min-w-8 text-center text-sm font-semibold tabular-nums">
                  {numberFormat.format(entry.servings)}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label={t.increaseOf(entry.food.name)}
                  disabled={busy || entry.servings >= MAX_SERVINGS}
                  onClick={() => void send("PATCH", { servings: nearestStep(entry.servings + SERVING_STEP) })}
                >
                  <Plus />
                </Button>
              </>
            )}
            <Button type="button" variant="ghost" size="sm" onClick={openEditor}>
              {t.edit}
            </Button>
          </div>
        )}
      </div>

      {editing && (
        <div className="rounded-lg mt-2 space-y-3 border border-dashed bg-muted/50 p-3">
          {mode === "servings" ? (
            <div className="flex items-center gap-3">
              <span className="text-sm">{t.amountLabel}</span>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label={t.decrease}
                disabled={servings <= SERVING_STEP}
                onClick={() => setServings((s) => s - SERVING_STEP)}
              >
                <Minus />
              </Button>
              <span className="min-w-20 text-center text-sm" aria-live="polite">
                {numberFormat.format(servings)} {tr.enums.servingUnit[entry.food.servingUnit]}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label={t.increase}
                disabled={servings >= MAX_SERVINGS}
                onClick={() => setServings((s) => s + SERVING_STEP)}
              >
                <Plus />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Label htmlFor={gramsId}>{t.gramsLabel}</Label>
              <Input
                id={gramsId}
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_GRAMS}
                className="w-28"
                value={grams}
                onChange={(e) => setGrams(e.target.value)}
              />
            </div>
          )}
          <button
            type="button"
            className="text-xs underline decoration-primary decoration-2 underline-offset-2"
            onClick={() => setMode((m) => (m === "servings" ? "grams" : "servings"))}
          >
            {mode === "servings" ? t.useGrams : t.useServings}
          </button>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              disabled={busy || (mode === "grams" && !gramsValid)}
              onClick={() =>
                void send("PATCH", mode === "servings" ? { servings } : { grams: gramsValue })
              }
            >
              {t.save}
            </Button>
            <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => setEditing(false)}>
              {t.cancel}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              className="ml-auto"
              disabled={busy}
              onClick={() => void send("DELETE")}
            >
              {t.delete}
            </Button>
          </div>
          {error && <p className="text-sm text-destructive">{t.error}</p>}
        </div>
      )}
    </li>
  );
}
