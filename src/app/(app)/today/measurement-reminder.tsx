"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Ruler } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { tr } from "@/i18n/tr";

const t = tr.dashboard.measureReminder;

/** Pazartesiden itibaren, bu hafta ölçü girilene ya da atlanana kadar Panel'in üstünde görünür */
export function MeasurementReminder({ hasPrevious }: { hasPrevious: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"skip" | "same" | null>(null);
  const [error, setError] = useState(false);

  async function answer(action: "skip" | "same") {
    setBusy(action);
    setError(false);
    const res = await fetch("/api/measurements/weekly", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    }).catch(() => null);
    setBusy(null);
    if (!res?.ok) {
      setError(true);
      return;
    }
    router.refresh();
  }

  return (
    <section role="status" className="flex flex-col gap-4 rounded-xl border bg-card p-5 sm:flex-row sm:items-center">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-tone-blue-soft text-tone-blue-text">
        <Ruler className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold">{t.title}</h2>
        <p className="text-sm text-muted-foreground">{t.text}</p>
        {error && <p className="mt-1 text-sm text-destructive">{t.error}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href="/progress#measurements" className={buttonVariants()}>
          {t.enter}
        </Link>
        {hasPrevious && (
          <Button type="button" variant="outline" disabled={busy !== null} onClick={() => void answer("same")}>
            {t.same}
          </Button>
        )}
        <Button type="button" variant="ghost" disabled={busy !== null} onClick={() => void answer("skip")}>
          {t.skip}
        </Button>
      </div>
    </section>
  );
}
