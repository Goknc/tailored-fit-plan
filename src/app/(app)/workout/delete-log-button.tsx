"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { tr } from "@/i18n/tr";

const t = tr.workout;

export function DeleteLogButton({ url }: { url: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function remove() {
    setBusy(true);
    setError(false);
    const res = await fetch(url, { method: "DELETE" }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      setError(true);
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-1 text-right">
      <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => void remove()}>
        {t.delete}
      </Button>
      {error && <p className="text-sm text-destructive">{t.error}</p>}
    </div>
  );
}
