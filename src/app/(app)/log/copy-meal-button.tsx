"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Loader2 } from "lucide-react";
import { toast } from "@/components/toaster";
import type { MEALS } from "@/domain/nutrition/meal-log";
import { tr } from "@/i18n/tr";

const t = tr.log;

/** Bir önceki günün aynı öğünü: ne kopyalanacağını göstermek için adlar ve kalori */
export type PreviousMeal = { names: string[]; kcal: number };

export function CopyMealButton({
  meal,
  date,
  previous,
  isToday,
}: {
  meal: (typeof MEALS)[number];
  date: string;
  previous: PreviousMeal;
  isToday: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function copy() {
    setBusy(true);
    const res = await fetch("/api/meals/copy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, meal }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      toast(t.error, "warning");
      return;
    }
    toast(t.copied((await res.json()).added));
    router.refresh();
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => void copy()}
      className="flex w-full items-center gap-3 rounded-lg border border-dashed p-3 text-left transition-colors hover:border-foreground/30 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
    >
      {busy ? (
        <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />
      ) : (
        <Copy className="size-4 shrink-0 text-primary" aria-hidden />
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{isToday ? t.copyYesterday : t.copyPrevious}</span>
        <span className="block truncate text-xs text-muted-foreground">{previous.names.join(", ")}</span>
      </span>
      <span className="shrink-0 text-xs text-muted-foreground">{previous.kcal} kcal</span>
    </button>
  );
}
