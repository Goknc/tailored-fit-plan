"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { tr } from "@/i18n/tr";

const t = tr.settings.excluded;

type ExcludedItem = { exerciseId: string; name: string };

export function ExcludedExercises({ items }: { items: ExcludedItem[] }) {
  const router = useRouter();
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState(false);

  async function remove(exerciseId: string) {
    setRemovingId(exerciseId);
    setError(false);
    const res = await fetch(`/api/excluded-exercises/${exerciseId}`, { method: "DELETE" }).catch(
      () => null,
    );
    setRemovingId(null);
    if (!res?.ok) {
      setError(true);
      return;
    }
    router.refresh();
  }

  return (
    <section className="space-y-3 border bg-card p-5">
      <h2 className="relative inline-block text-lg font-extrabold tracking-tight">
        <span aria-hidden className="absolute inset-x-[-0.2em] bottom-[0.1em] h-[0.5em] mix-blend-multiply bg-riso-pink" />
        <span className="relative">{t.title}</span>
      </h2>
      <p className="font-type text-xs text-muted-foreground">{items.length ? t.intro : t.empty}</p>
      {items.length > 0 && (
        <ul className="divide-y divide-dashed divide-riso-ink/30">
          {items.map((item) => (
            <li key={item.exerciseId} className="flex items-center justify-between gap-2 py-2">
              <span className="text-sm font-semibold">{item.name}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={removingId !== null}
                onClick={() => void remove(item.exerciseId)}
              >
                {removingId === item.exerciseId ? t.removing : t.remove}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div aria-live="polite">
        {error && <p className="text-sm text-destructive">{t.error}</p>}
      </div>
    </section>
  );
}
