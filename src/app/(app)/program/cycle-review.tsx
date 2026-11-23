"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { formatSignedKcal, formatSignedKg } from "@/domain/training/program-view";
import type { AdjustmentSuggestion } from "@/domain/weight";
import { tr } from "@/i18n/tr";
import { GenerateProgramButton } from "./generate-program-button";

const t = tr.program.cycleEnd;

function suggestionText(suggestion: AdjustmentSuggestion | null): string {
  if (!suggestion) return t.noData;
  switch (suggestion.kind) {
    case "on_track":
      return t.onTrack;
    case "limited":
      return t.limited;
    case "adjust":
      return suggestion.deltaKcal > 0
        ? t.suggestMore(suggestion.deltaKcal)
        : t.suggestLess(-suggestion.deltaKcal);
  }
}

/** Biten döngünün özeti, kalori ayarı kararı ve ardından yeni program düğmesi */
export function CycleReview({
  expectedWeeklyChangeKg,
  observedWeeklyChangeKg,
  suggestion,
  reviewed,
}: {
  expectedWeeklyChangeKg: number;
  observedWeeklyChangeKg: number | null;
  suggestion: AdjustmentSuggestion | null;
  reviewed: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const needsDecision = !reviewed && suggestion?.kind === "adjust";

  async function decide(accept: boolean) {
    setBusy(true);
    setError(false);
    const res = await fetch("/api/program/adjustment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accept }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      setError(true);
      return;
    }
    const { deltaKcal } = (await res.json()) as { deltaKcal: number };
    setResult(deltaKcal === 0 ? t.kept : t.applied(formatSignedKcal(deltaKcal)));
    router.refresh();
  }

  return (
    <section aria-labelledby="cycle-end-title" className="space-y-3 border-2 border-riso-ink bg-riso-yellow/50 p-5 shadow-[4px_4px_0_rgb(255_72_176/0.35)] sm:p-6">
      <h2 id="cycle-end-title" className="text-2xl font-extrabold tracking-tight">
        {t.title}
      </h2>
      <div className="font-type space-y-1 text-sm">
        <p>{t.expected(formatSignedKg(expectedWeeklyChangeKg))}</p>
        {observedWeeklyChangeKg !== null && (
          <p>{t.observed(formatSignedKg(observedWeeklyChangeKg))}</p>
        )}
      </div>
      {/* Karar verildikten sonra öneri yeni toplam ayarla yeniden hesaplanır; artık gösterilmez */}
      {!reviewed && !result && (
        <>
          <p>{suggestionText(suggestion)}</p>
          {needsDecision && <p className="text-xs text-muted-foreground">{t.suggestNote}</p>}
        </>
      )}

      {needsDecision && !result ? (
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => void decide(true)}>
            {t.accept}
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => void decide(false)}>
            {t.skip}
          </Button>
        </div>
      ) : (
        <>
          <p aria-live="polite" className="text-sm">
            {result ?? t.next}
          </p>
          {/* Döngü bittiği için eski program arşive gider; ayrıca onay sorulmaz */}
          <GenerateProgramButton hasProgram={false} />
        </>
      )}
      {error && <p className="text-sm text-destructive">{t.error}</p>}
    </section>
  );
}
