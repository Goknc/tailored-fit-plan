"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DELETE_CONFIRM_WORD } from "@/domain/consent";
import { tr } from "@/i18n/tr";

const t = tr.account;

/** KVKK: verileri JSON olarak indirme ve hesabı kalıcı silme */
export function AccountData() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function remove() {
    setBusy(true);
    setError(false);
    const res = await fetch("/api/account", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: word }),
    }).catch(() => null);
    if (!res?.ok) {
      setBusy(false);
      setError(true);
      return;
    }
    // Oturum kaydı da silindi; ana sayfa giriş ekranını gösterir
    router.replace("/");
    router.refresh();
  }

  return (
    <section aria-labelledby="account-title" className="space-y-3 border bg-card p-5">
      <h2 id="account-title" className="relative inline-block text-lg font-extrabold tracking-tight">
        <span aria-hidden className="absolute inset-x-[-0.2em] bottom-[0.1em] h-[0.5em] mix-blend-multiply bg-riso-blue" />
        <span className="relative">{t.title}</span>
      </h2>
      <p className="font-type text-xs text-muted-foreground">
        {t.intro}{" "}
        <a href="/privacy" target="_blank" className="underline">
          {t.privacyLink}
        </a>
      </p>
      <a href="/api/account/export" download className={buttonVariants({ variant: "outline" })}>
        {t.export}
      </a>

      <div className="space-y-2 border-t-2 border-dashed border-riso-ink/30 pt-3">
        <h3 className="text-sm font-extrabold">{t.deleteTitle}</h3>
        <p className="font-type text-xs text-muted-foreground">{t.deleteWarning}</p>
        {!open ? (
          <Button variant="outline" className="text-destructive" onClick={() => setOpen(true)}>
            {t.deleteOpen}
          </Button>
        ) : (
          <div className="space-y-2">
            <label className="block space-y-1 text-sm">
              <span>{t.deleteConfirmLabel(DELETE_CONFIRM_WORD)}</span>
              <Input value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button
                className="border-2 border-riso-ink bg-destructive text-white hover:bg-destructive/85"
                disabled={busy || word !== DELETE_CONFIRM_WORD}
                onClick={() => void remove()}
              >
                {busy ? t.deleting : t.deleteSubmit}
              </Button>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => {
                  setOpen(false);
                  setWord("");
                }}
              >
                {t.cancel}
              </Button>
            </div>
            {error && <p className="text-sm text-destructive">{t.deleteError}</p>}
          </div>
        )}
      </div>
    </section>
  );
}
