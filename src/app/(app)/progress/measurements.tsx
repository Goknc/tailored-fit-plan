"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TrendChart } from "@/components/dashboard/weight-trend-chart";
import { MEASUREMENT_KEYS, MEASUREMENTS, measurementInputSchema, type MeasurementKey, type MeasurementValues } from "@/domain/measurements";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";

const t = tr.tracking.measurements;

/** Bugünün ölçüleri; bugün kayıt varsa değerleriyle dolu gelir, tekrar kaydetmek üzerine yazar */
export function MeasurementForm({ today }: { today: MeasurementValues | null }) {
  const router = useRouter();
  const initial = () => Object.fromEntries(MEASUREMENT_KEYS.map((k) => [k, today?.[k]?.toString() ?? ""]));
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const input = Object.fromEntries(
    MEASUREMENT_KEYS.map((k) => [k, values[k].trim() === "" ? null : Number(values[k].replace(",", "."))]),
  );
  const parsed = measurementInputSchema.safeParse(input);
  const fieldError = (k: MeasurementKey) => {
    if (values[k].trim() === "") return false;
    const { min, max } = MEASUREMENTS[k];
    const n = input[k];
    return n === null || Number.isNaN(n) || n < min || n > max;
  };

  async function save() {
    setStatus("saving");
    const res = await fetch("/api/measurements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }).catch(() => null);
    if (!res?.ok) return setStatus("error");
    setStatus("saved");
    router.refresh();
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (parsed.success) void save();
      }}
    >
      <p className="text-sm text-muted-foreground">{today ? t.todayHint : t.formHint}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {MEASUREMENT_KEYS.map((k) => (
          <label key={k} className="space-y-1.5">
            <span className="font-type text-xs font-semibold uppercase">{t.labels[k]}</span>
            <div className="relative">
              <Input
                type="text"
                inputMode="decimal"
                placeholder="—"
                aria-invalid={fieldError(k) || undefined}
                className="pr-10 tabular-nums"
                value={values[k]}
                onChange={(e) => {
                  setValues((v) => ({ ...v, [k]: e.target.value }));
                  setStatus("idle");
                }}
              />
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">cm</span>
            </div>
            {fieldError(k) && (
              <span className="text-xs text-destructive">{t.range(MEASUREMENTS[k].min, MEASUREMENTS[k].max)}</span>
            )}
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={!parsed.success || status === "saving"}>
          {status === "saving" ? t.saving : t.save}
        </Button>
        <p aria-live="polite" className="text-sm">
          {status === "saved" && <span className="text-primary">{t.saved}</span>}
          {status === "error" && <span className="text-destructive">{t.error}</span>}
        </p>
      </div>
    </form>
  );
}

/** Seçilen ölçünün zaman içindeki değişimi */
export function MeasurementChart({ entries }: { entries: ({ date: string } & MeasurementValues)[] }) {
  const available = MEASUREMENT_KEYS.filter((k) => entries.filter((e) => e[k] != null).length >= 2);
  const [selected, setSelected] = useState<MeasurementKey | null>(null);
  const key = selected && available.includes(selected) ? selected : available[0];

  if (!key) return <p className="text-sm text-muted-foreground">{t.chartEmpty}</p>;

  const points = entries.flatMap((e) => (e[key] == null ? [] : [{ date: e.date, value: e[key] }]));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label={t.chartPick}>
        {available.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={k === key}
            onClick={() => setSelected(k)}
            className={cn(
              "font-type border-2 px-3 py-1.5 text-xs font-semibold transition-colors",
              k === key ? "border-riso-ink bg-riso-yellow text-riso-ink" : "border-riso-ink/30 text-muted-foreground hover:border-riso-ink hover:text-foreground",
            )}
          >
            {t.labels[k]}
          </button>
        ))}
      </div>
      <TrendChart points={points} unit="cm" height={240} />
    </div>
  );
}
