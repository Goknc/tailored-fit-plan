"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { tr } from "@/i18n/tr";

const t = tr.consent;
const texts = tr.onboarding.consent;

export function ConsentForm() {
  const router = useRouter();
  const [kvkk, setKvkk] = useState(false);
  const [disclaimer, setDisclaimer] = useState(false);
  const [crossBorder, setCrossBorder] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function submit() {
    setBusy(true);
    setError(false);
    const res = await fetch("/api/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kvkk, disclaimer, crossBorder }),
    }).catch(() => null);
    if (!res?.ok) {
      setBusy(false);
      setError(true);
      return;
    }
    router.replace("/today");
  }

  return (
    <div className="space-y-4">
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          className="mt-1 size-4"
          checked={kvkk}
          onChange={(e) => setKvkk(e.target.checked)}
        />
        <span className="text-sm">
          {texts.kvkk}{" "}
          <a href="/privacy" target="_blank" className="underline">
            {texts.readMore}
          </a>
        </span>
      </label>
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          className="mt-1 size-4"
          checked={disclaimer}
          onChange={(e) => setDisclaimer(e.target.checked)}
        />
        <span className="text-sm">{texts.disclaimer}</span>
      </label>
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          className="mt-1 size-4"
          checked={crossBorder}
          onChange={(e) => setCrossBorder(e.target.checked)}
        />
        <span className="text-sm">{texts.crossBorder}</span>
      </label>
      <Button disabled={busy || !kvkk || !disclaimer || !crossBorder} onClick={() => void submit()}>
        {busy ? t.submitting : t.submit}
      </Button>
      {error && <p className="text-sm text-destructive">{t.error}</p>}
    </div>
  );
}
