"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlternativesDialog, type Alternative } from "@/components/alternatives-dialog";
import { toast } from "@/components/toaster";
import { tr } from "@/i18n/tr";

const t = tr.program.swap;

/** Programdaki bir hareketi aynı kas grubundan bir alternatifle değiştirir (AI çağrısı yok); seçenekler pencerede açılır. */
export function SwapExercise({ workoutExerciseId, name }: { workoutExerciseId: string; name: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [alternatives, setAlternatives] = useState<Alternative[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [exclude, setExclude] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function show() {
    setOpen(true);
    setError(null);
    if (alternatives) return;
    setLoading(true);
    const res = await fetch(`/api/program/exercises/${workoutExerciseId}/alternatives`).catch(() => null);
    setLoading(false);
    if (!res?.ok) {
      setError(t.loadError);
      return;
    }
    setAlternatives((await res.json()).alternatives);
  }

  async function choose(alt: Alternative) {
    setSavingId(alt.id);
    setError(null);
    const res = await fetch(`/api/program/exercises/${workoutExerciseId}/replace`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exerciseId: alt.id, exclude }),
    }).catch(() => null);
    setSavingId(null);
    if (!res?.ok) {
      setError(t.saveError);
      return;
    }
    // Yeni hareketin alternatifleri farklı olur; pencere kapanır ve liste sıfırlanır
    setOpen(false);
    setAlternatives(null);
    setExclude(false);
    toast(t.changedToast);
    router.refresh();
  }

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => void show()}>
        <ArrowLeftRight aria-hidden />
        {t.open}
      </Button>
      <AlternativesDialog
        open={open}
        onClose={() => setOpen(false)}
        title={t.title(name)}
        intro={t.intro}
        alternatives={alternatives}
        loading={loading}
        error={error}
        emptyText={t.empty}
        busyId={savingId}
        onPick={(alt) => void choose(alt)}
        footer={
          alternatives && alternatives.length > 0 ? (
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-0.5 size-4" checked={exclude} onChange={(e) => setExclude(e.target.checked)} />
              {t.exclude}
            </label>
          ) : undefined
        }
      />
    </>
  );
}
