"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { weightInputSchema } from "@/domain/weight";
import { toast } from "@/components/toaster";
import { tr } from "@/i18n/tr";
import { UnusualWeightAlert, type UnusualWeight } from "@/components/unusual-weight-alert";

const t = tr.today.weighIn;

function WeightForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  /** Sunucu farkı olağandışı bulduysa onay beklenen tartı */
  const [unusual, setUnusual] = useState<UnusualWeight | null>(null);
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
          <UnusualWeightAlert
            unusual={unusual}
            busy={busy}
            onConfirm={() => void save(true)}
            onFix={() => {
              setUnusual(null);
              inputRef.current?.select();
            }}
          />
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
