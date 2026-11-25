"use client";

import { useEffect, useState } from "react";
import { AlternativesDialog, type Alternative } from "@/components/alternatives-dialog";
import { tr } from "@/i18n/tr";

const t = tr.workout;

export type SwapAlternative = Alternative;

/**
 * Programdaki hareketin alternatiflerini pencerede gösterir; seçim sadece bu kayda uygulanır
 * (program değişmez). Zaten formda olan hareketler listelenmez.
 */
export function SwapPicker({
  workoutExerciseId,
  name,
  takenIds,
  onPick,
  onClose,
}: {
  workoutExerciseId: string;
  name: string;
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

  return (
    <AlternativesDialog
      open
      onClose={onClose}
      title={tr.program.swap.title(name)}
      intro={t.swapHint}
      alternatives={alternatives?.filter((a) => !takenIds.includes(a.id)) ?? null}
      loading={!alternatives && !error}
      error={error ? t.swapError : null}
      emptyText={t.swapEmpty}
      onPick={onPick}
    />
  );
}
