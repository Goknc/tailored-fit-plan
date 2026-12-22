"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/toaster";
import { tr } from "@/i18n/tr";

const t = tr.program;

type ErrorCode = keyof typeof t.errors;
type GenerateError = { message: string; fixInProfile: boolean };

/** Bu hatalar profil düzenlenerek giderilir; mesajın yanına profil linki konur */
const PROFILE_FIXABLE: readonly string[] = ["weight_loss_blocked", "weight_gain_blocked", "profile_incomplete"];

function toError(code: unknown): GenerateError {
  if (typeof code !== "string" || !(code in t.errors)) {
    return { message: t.errors.unknown, fixInProfile: false };
  }
  return { message: t.errors[code as ErrorCode], fixInProfile: PROFILE_FIXABLE.includes(code) };
}

/** Programı API üzerinden üretir; mevcut program varsa önce onay ister. */
export function GenerateProgramButton({ hasProgram, inline = false }: { hasProgram: boolean; inline?: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<GenerateError | null>(null);

  async function generate() {
    if (hasProgram && !window.confirm(t.regenerateConfirm)) return;
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/program/generate", { method: "POST" });
      if (res.ok) {
        toast(hasProgram ? t.regenerated : t.generated);
        router.refresh();
        return;
      }
      const body = await res.json().catch(() => null);
      setError(toError(body?.error));
    } catch {
      setError(toError(null));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={inline ? "space-y-2" : "space-y-3"}>
      {/* Belirgin, dolu buton; sayfa başlığında (inline) yan yana, kartta tam genişlik */}
      <Button size={inline ? "default" : "lg"} className={inline ? undefined : "w-full"} disabled={pending} onClick={generate}>
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : <RefreshCw aria-hidden />}
        {hasProgram ? t.regenerate : t.generate}
      </Button>
      <div aria-live="polite" className="text-sm">
        {pending && <p className="text-muted-foreground">{t.generating}</p>}
        {error && (
          <p className="text-destructive">
            {error.message}
            {error.fixInProfile && (
              <>
                {" "}
                <Link href="/settings" className="underline">
                  {t.editProfile}
                </Link>
              </>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
