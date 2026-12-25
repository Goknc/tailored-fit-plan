"use client";

import { Button } from "@/components/ui/button";
import { formatDayMonth } from "@/domain/date";
import { formatDecimal } from "@/domain/format";
import { tr } from "@/i18n/tr";

const t = tr.today.weighIn;

export type UnusualWeight = { weightKg: number; previous: { date: string; weightKg: number } };

/** Tartı öncekinden inandırıcı olmayacak kadar farklıysa kaydetmeden önce sorulur */
export function UnusualWeightAlert({
  unusual,
  busy,
  onConfirm,
  onFix,
}: {
  unusual: UnusualWeight;
  busy: boolean;
  onConfirm: () => void;
  onFix: () => void;
}) {
  const { weightKg, previous } = unusual;
  return (
    <div role="alert" className="space-y-2 border bg-tone-amber-soft p-3 text-sm text-foreground">
      <p>{t.unusual(formatDecimal(previous.weightKg), formatDayMonth(previous.date), formatDecimal(Math.abs(weightKg - previous.weightKg)))}</p>
      <div className="flex gap-2">
        <Button type="button" size="sm" disabled={busy} onClick={onConfirm}>
          {t.confirm}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={onFix}>
          {t.fix}
        </Button>
      </div>
    </div>
  );
}
