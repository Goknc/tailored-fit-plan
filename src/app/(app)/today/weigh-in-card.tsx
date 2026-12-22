"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDayMonth } from "@/domain/date";
import { weightInputSchema } from "@/domain/weight";
import { toast } from "@/components/toaster";
import { tr } from "@/i18n/tr";

const t = tr.today.weighIn;

type Previous = { date: string; weightKg: number };

function WeightForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  /** Sunucu farkı olağandışı bulduysa onay beklenen tartı */
  const [unusual, setUnusual] = useState<{ weightKg: number; previous: Previous } | null>(null);
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  async function save(confirmed: boolean) {
    // Türkçe klavyede ondalık ayıracı virgül olabilir
    const weightKg = Number(value.replace(",", "."));
    if (!weightInputSchema.safeParse({ weightKg }).success) {
      setError(t.invalid);
      return;
    }
    setBusy(true);
    setError(null);
    setSaved(false);
    setUnusual(null);
    const res = await fetch("/api/weights", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ weightKg, confirmed }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      const body = await res?.json().catch(() => null);
      if (body?.error === "unusual_change") setUnusual({ weightKg, previous: body.previous });
      else setError(t.error);
      return;
    }
    const { limit } = (await res.json()) as { limit: "near" | "crossed" | null };
    if (limit) toast(tr.goalLimit.toast[limit], "warning");
    else toast(t.saved);
    setValue("");
    setSaved(true);
    router.refresh();
  }

  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        void save(false);
      }}
    >
      <Label htmlFor={inputId}>{t.label}</Label>
      <div className="flex gap-2">
        <Input
          id={inputId}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          className="w-28"
          value={value}
          ref={inputRef}
          onChange={(e) => {
            setValue(e.target.value);
            setUnusual(null);
          }}
          aria-invalid={error === t.invalid || undefined}
        />
        <Button type="submit" disabled={busy || value.trim() === ""}>
          {t.save}
        </Button>
      </div>
      <div aria-live="polite" className="text-sm">
        {saved && <p className="text-muted-foreground">{t.saved}</p>}
        {unusual && (
          <div role="alert" className="space-y-2 border bg-tone-amber-soft p-3 text-foreground">
            <p>
              {t.unusual(
                unusual.previous.weightKg.toFixed(1),
                formatDayMonth(unusual.previous.date),
                Math.abs(unusual.weightKg - unusual.previous.weightKg).toFixed(1),
              )}
            </p>
            <div className="flex gap-2">
              <Button type="button" size="sm" disabled={busy} onClick={() => void save(true)}>
                {t.confirm}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setUnusual(null);
                  inputRef.current?.select();
                }}
              >
                {t.fix}
              </Button>
            </div>
          </div>
        )}
        {error && <p className="text-destructive">{error}</p>}
      </div>
    </form>
  );
}

/** Son 7 günde tartı yoksa kilo ister; varsa son tartıyı ve düzeltme seçeneğini gösterir */
export function WeighInCard({
  due,
  last,
}: {
  due: boolean;
  /** Son tartı, gösterime hazır */
  last: { weightKg: string; date: string } | null;
}) {
  return (
    <section aria-labelledby="weigh-in-title" className="rounded-xl space-y-3 border bg-card p-5 sm:p-6">
      <h2 id="weigh-in-title" className="font-semibold">
        <span className="relative">{t.title}</span>
      </h2>
      {due || !last ? (
        <>
          <p className="text-sm text-muted-foreground">{t.prompt}</p>
          <WeightForm />
        </>
      ) : (
        <>
          <p className="text-sm">{t.done(last.weightKg, last.date)}</p>
          <details>
            <summary className="cursor-pointer text-sm text-muted-foreground underline">{t.edit}</summary>
            <div className="pt-2">
              <WeightForm />
            </div>
          </details>
        </>
      )}
    </section>
  );
}
