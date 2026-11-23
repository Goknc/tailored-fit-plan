"use client";

import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ExerciseThumb } from "@/components/dashboard/exercise-thumb";
import { tr } from "@/i18n/tr";

const t = tr.workout;

export type SwapAlternative = { id: string; name: string; equipment: string | null; image: string | null };

function equipmentLabel(equipment: string | null): string {
  const key = equipment ?? "body only";
  return tr.enums.equipment[key] ?? key;
}

/**
 * Programdaki hareketin alternatiflerini listeler; seçim sadece bu kayda uygulanır
 * (program değişmez). Zaten formda olan hareketler listelenmez.
 */
export function SwapPicker({
  workoutExerciseId,
  takenIds,
  onPick,
  onClose,
}: {
  workoutExerciseId: string;
  takenIds: string[];
  onPick: (alternative: SwapAlternative) => void;
  onClose: () => void;
}) {
  const [alternatives, setAlternatives] = useState<SwapAlternative[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/program/exercises/${workoutExerciseId}/alternatives`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((body: { alternatives: SwapAlternative[] }) => {
        if (!cancelled) setAlternatives(body.alternatives);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [workoutExerciseId]);

  const visible = alternatives?.filter((a) => !takenIds.includes(a.id)) ?? null;

  return (
    <div className="space-y-3 border-2 border-dashed border-riso-ink/40 bg-riso-paper p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">{t.swapTitle}</p>
          <p className="text-xs text-muted-foreground">{t.swapHint}</p>
        </div>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={t.closeForm} onClick={onClose}>
          <X />
        </Button>
      </div>
      {!visible && !error && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          {t.swapLoading}
        </p>
      )}
      {error && <p className="text-sm text-destructive">{t.swapError}</p>}
      {visible?.length === 0 && <p className="text-sm text-muted-foreground">{t.swapEmpty}</p>}
      {visible && visible.length > 0 && (
        <ul className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
          {visible.map((alt) => (
            <li key={alt.id}>
              <button
                type="button"
                onClick={() => onPick(alt)}
                className="flex w-full items-center gap-3 border-2 border-riso-ink/25 bg-riso-sheet p-2 text-left text-sm transition-colors hover:border-riso-ink hover:bg-riso-yellow/40"
              >
                <ExerciseThumb image={alt.image} width={60} />
                <span className="min-w-0">
                  <span className="block font-medium">{alt.name}</span>
                  <span className="text-xs text-muted-foreground">{equipmentLabel(alt.equipment)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
