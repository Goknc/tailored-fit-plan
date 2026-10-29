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
    <section className="space-y-3 rounded-xl border p-4">
      <h2 className="font-semibold">{t.title}</h2>
      <p className="text-sm text-neutral-600">{items.length ? t.intro : t.empty}</p>
      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.exerciseId} className="flex items-center justify-between gap-2">
              <span className="text-sm">{item.name}</span>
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
        {error && <p className="text-sm text-red-600">{t.error}</p>}
      </div>
    </section>
  );
}
