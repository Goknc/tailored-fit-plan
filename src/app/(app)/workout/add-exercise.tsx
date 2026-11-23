"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ExerciseSearchResult } from "@/server/workout-log";
import { tr } from "@/i18n/tr";

const t = tr.workout;
const SEARCH_DELAY_MS = 250;

/** Katalogda hareket arar; zaten formda olan hareketler sonuçlarda çıkmaz */
export function AddExercise({
  inputId,
  takenIds,
  onPick,
}: {
  inputId: string;
  takenIds: string[];
  onPick: (exercise: ExerciseSearchResult) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ExerciseSearchResult[] | null>(null);
  const [error, setError] = useState(false);
  const trimmed = query.trim();

  // Yazmayı bırakınca ara; eski bir aramanın cevabı yenisinin üzerine yazılmasın
  useEffect(() => {
    if (!trimmed) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const res = await fetch(`/api/exercises?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      }).catch(() => null);
      if (controller.signal.aborted) return;
      if (res?.ok) {
        setResults((await res.json()).exercises);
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

  const shown = trimmed ? results?.filter((e) => !takenIds.includes(e.id)) : null;

  return (
    <div className="space-y-2">
      <Label htmlFor={inputId}>{t.exerciseSearchLabel}</Label>
      <Input
        id={inputId}
        type="search"
        autoFocus
        autoComplete="off"
        placeholder={t.exerciseSearchPlaceholder}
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

      {shown && shown.length > 0 && (
        <ul className="space-y-1">
          {shown.map((exercise) => (
            <li key={exercise.id}>
              <button
                type="button"
                onClick={() => onPick(exercise)}
                className="w-full border-2 border-riso-ink/25 bg-riso-sheet p-2 text-left text-sm transition-colors hover:border-riso-ink hover:bg-riso-yellow/40"
              >
                {exercise.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
