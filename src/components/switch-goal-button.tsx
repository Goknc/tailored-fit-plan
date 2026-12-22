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
  const [error, setError] = useState(false);

  async function run() {
    setBusy(true);
    setError(false);
    let ok = false;
    try {
      ok =
        (await fetch("/api/profile/goal", { method: "POST" })).ok &&
        (await fetch("/api/program/generate", { method: "POST" })).ok;
    } catch {
      // ok false kalır
    }
    setBusy(false);
    if (!ok) return setError(true);
    toast(t.done);
    router.refresh();
  }

  return (
    <div className="shrink-0 space-y-1">
      <Button size="sm" disabled={busy} onClick={() => void run()}>
        {busy && <Loader2 className="animate-spin" aria-hidden />}
        {busy ? t.busy : label}
      </Button>
      {error && <p role="alert">{t.error}</p>}
    </div>
  );
}
