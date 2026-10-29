"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { tr } from "@/i18n/tr";

const t = tr.program;

type ErrorCode = keyof typeof t.errors;

function errorMessage(code: unknown): string {
  return typeof code === "string" && code in t.errors
    ? t.errors[code as ErrorCode]
    : t.errors.unknown;
}

/** Programı API üzerinden üretir; mevcut program varsa önce onay ister. */
export function GenerateProgramButton({ hasProgram }: { hasProgram: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    if (hasProgram && !window.confirm(t.regenerateConfirm)) return;
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/program/generate", { method: "POST" });
      if (res.ok) {
        router.refresh();
        return;
      }
      const body = await res.json().catch(() => null);
      setError(errorMessage(body?.error));
    } catch {
      setError(t.errors.unknown);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      <Button
        variant={hasProgram ? "outline" : "default"}
        className="w-full"
        disabled={pending}
        onClick={generate}
      >
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {hasProgram ? t.regenerate : t.generate}
      </Button>
      <div aria-live="polite" className="text-sm">
        {pending && <p className="text-neutral-600">{t.generating}</p>}
        {error && <p className="text-red-600">{error}</p>}
      </div>
    </div>
  );
}
