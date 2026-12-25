"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/toaster";
import { tr } from "@/i18n/tr";

const t = tr.goalLimit;

/** Hedefi güvenli olana çevirir ve programı yeni hedefle yeniden oluşturur */
export function SwitchGoalButton({ label }: { label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    let ok = false;
    let limited = false;
    try {
      if ((await fetch("/api/profile/goal", { method: "POST" })).ok) {
        const res = await fetch("/api/program/generate", { method: "POST" });
        ok = res.ok;
        limited = res.status === 429;
      }
    } catch {
      // ok false kalır
    }
    setBusy(false);
    if (!ok) return setError(limited ? tr.program.errors.daily_limit : t.error);
    toast(t.done);
    router.refresh();
  }

  return (
    <div className="shrink-0 space-y-1">
      <Button size="sm" disabled={busy} onClick={() => void run()}>
        {busy && <Loader2 className="animate-spin" aria-hidden />}
        {busy ? t.busy : label}
      </Button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
