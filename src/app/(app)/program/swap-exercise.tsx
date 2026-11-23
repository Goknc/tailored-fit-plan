"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ExerciseThumb } from "@/components/dashboard/exercise-thumb";
import { tr } from "@/i18n/tr";

const t = tr.program.swap;

type Alternative = { id: string; name: string; equipment: string | null; image: string | null };

function equipmentLabel(equipment: string | null): string {
  const key = equipment ?? "body only";
  return tr.enums.equipment[key] ?? key;
}

/** Programdaki bir hareketi aynı kas grubundan bir alternatifle değiştirir (AI çağrısı yok). */
export function SwapExercise({ workoutExerciseId }: { workoutExerciseId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [alternatives, setAlternatives] = useState<Alternative[] | null>(null);
  const [exclude, setExclude] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    const next = !open;
    setOpen(next);
    setError(null);
    if (!next || alternatives) return;
    const res = await fetch(`/api/program/exercises/${workoutExerciseId}/alternatives`).catch(
      () => null,
    );
    if (!res?.ok) {
      setError(t.loadError);
      return;
    }
    setAlternatives((await res.json()).alternatives);
  }

  async function choose(exerciseId: string) {
    setSavingId(exerciseId);
    setError(null);
    const res = await fetch(`/api/program/exercises/${workoutExerciseId}/replace`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exerciseId, exclude }),
    }).catch(() => null);
    setSavingId(null);
    if (!res?.ok) {
      setError(t.saveError);
      return;
    }
    // Yeni hareketin alternatifleri farklı olur; panel kapanır ve liste sıfırlanır
    setOpen(false);
    setAlternatives(null);
    setExclude(false);
    router.refresh();
  }

  return (
    <div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-expanded={open}
        onClick={() => void toggle()}
        className="border-primary/40 text-primary hover:bg-primary/10 hover:text-primary"
      >
        {open ? <X aria-hidden /> : <ArrowLeftRight aria-hidden />}
        {open ? t.close : t.open}
      </Button>

      {open && (
        <div className="mt-3 space-y-3 border-2 border-dashed border-riso-ink/40 bg-riso-paper p-3">
          {!alternatives && !error && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              {t.loading}
            </p>
          )}
          {alternatives?.length === 0 && <p className="text-sm">{t.empty}</p>}
          {alternatives && alternatives.length > 0 && (
            <>
              <p className="text-sm text-muted-foreground">{t.intro}</p>
              <ul className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                {alternatives.map((alt) => (
                  <li key={alt.id}>
                    <button
                      type="button"
                      disabled={savingId !== null}
                      onClick={() => void choose(alt.id)}
                      className="flex w-full items-center gap-3 border-2 border-riso-ink/25 bg-riso-sheet p-2 text-left text-sm transition-colors hover:border-riso-ink hover:bg-riso-yellow/40 disabled:opacity-50"
                    >
                      <ExerciseThumb image={alt.image} width={60} />
                      <span className="min-w-0 flex-1">
                        <span className="block">{alt.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {equipmentLabel(alt.equipment)}
                        </span>
                      </span>
                      {savingId === alt.id && (
                        <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4"
                  checked={exclude}
                  onChange={(e) => setExclude(e.target.checked)}
                />
                {t.exclude}
              </label>
            </>
          )}
          <div aria-live="polite">
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
