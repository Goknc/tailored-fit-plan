"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, Loader2, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { tr } from "@/i18n/tr";

const t = tr.dietPlan.swap;
const numberFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

type Alternative = { id: string; name: string; servingUnit: string; servings: number; kcal: number };

/**
 * Menüdeki bir besinin düğmeleri: aynı kategoriden bir alternatifle değiştir veya kaldır.
 * İkisinde de istenirse besin "yemediğim besinler" listesine eklenir; sonraki programlarda önerilmez.
 */
export function MenuItemActions({ menuItemId, name }: { menuItemId: string; name: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"swap" | "remove" | null>(null);
  const [alternatives, setAlternatives] = useState<Alternative[] | null>(null);
  const [exclude, setExclude] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function openSwap() {
    if (mode === "swap") return setMode(null);
    setMode("swap");
    setError(null);
    if (alternatives) return;
    const res = await fetch(`/api/program/menu-items/${menuItemId}/alternatives`).catch(() => null);
    if (!res?.ok) return setError(t.loadError);
    setAlternatives((await res.json()).alternatives);
  }

  function openRemove() {
    setMode(mode === "remove" ? null : "remove");
    setError(null);
  }

  async function send(key: string, request: Promise<Response | null>) {
    setBusy(key);
    setError(null);
    const res = await request;
    setBusy(null);
    if (!res?.ok) return setError(t.saveError);
    setMode(null);
    setAlternatives(null);
    setExclude(false);
    router.refresh();
  }

  const json = (body: unknown) => ({
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const excludeBox = (
    <label className="flex items-start gap-2 text-xs text-muted-foreground">
      <input type="checkbox" className="mt-0.5 size-4" checked={exclude} onChange={(e) => setExclude(e.target.checked)} />
      {t.exclude}
    </label>
  );

  return (
    <div className="space-y-2">
      <div className="flex gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="xs"
          aria-expanded={mode === "swap"}
          aria-label={t.swapLabel(name)}
          onClick={() => void openSwap()}
          className="border-primary/40 text-primary hover:bg-primary/10 hover:text-primary"
        >
          {mode === "swap" ? <X aria-hidden /> : <ArrowLeftRight aria-hidden />}
          {mode === "swap" ? t.close : t.swap}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="xs"
          aria-expanded={mode === "remove"}
          aria-label={t.removeLabel(name)}
          onClick={openRemove}
          className="text-muted-foreground hover:border-destructive/50 hover:text-destructive"
        >
          <Trash2 aria-hidden />
        </Button>
      </div>

      {mode === "swap" && (
        <div className="space-y-2 border-2 border-dashed border-riso-ink/40 bg-riso-paper p-2.5">
          {!alternatives && !error && (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
              {t.loading}
            </p>
          )}
          {alternatives?.length === 0 && <p className="text-xs text-muted-foreground">{t.empty}</p>}
          {alternatives && alternatives.length > 0 && (
            <>
              <p className="text-xs text-muted-foreground">{t.intro}</p>
              <ul className="max-h-60 space-y-1 overflow-y-auto pr-1">
                {alternatives.map((alt) => (
                  <li key={alt.id}>
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() =>
                        void send(
                          alt.id,
                          fetch(`/api/program/menu-items/${menuItemId}/replace`, {
                            method: "POST",
                            ...json({ foodId: alt.id, exclude }),
                          }).catch(() => null),
                        )
                      }
                      className="flex w-full items-center justify-between gap-2 border-2 border-riso-ink/25 bg-riso-sheet px-2.5 py-1.5 text-left text-sm transition-colors hover:border-riso-ink hover:bg-riso-yellow/40 disabled:opacity-50"
                    >
                      <span className="min-w-0">
                        <span className="block">{alt.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {numberFormat.format(alt.servings)} {tr.enums.servingUnit[alt.servingUnit as keyof typeof tr.enums.servingUnit] ?? ""}
                        </span>
                      </span>
                      {busy === alt.id ? (
                        <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />
                      ) : (
                        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{tr.program.menus.kcal(alt.kcal)}</span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
              {excludeBox}
            </>
          )}
        </div>
      )}

      {mode === "remove" && (
        <div className="space-y-2 border-2 border-dashed border-destructive/60 bg-riso-pink/15 p-2.5">
          <p className="text-xs">{t.removeConfirm(name)}</p>
          {excludeBox}
          <div className="flex gap-1.5">
            <Button
              type="button"
              variant="destructive"
              size="xs"
              disabled={busy !== null}
              onClick={() =>
                void send(
                  "remove",
                  fetch(`/api/program/menu-items/${menuItemId}`, { method: "DELETE", ...json({ exclude }) }).catch(() => null),
                )
              }
            >
              {busy === "remove" && <Loader2 className="animate-spin" aria-hidden />}
              {t.remove}
            </Button>
            <Button type="button" variant="outline" size="xs" disabled={busy !== null} onClick={() => setMode(null)}>
              {t.close}
            </Button>
          </div>
        </div>
      )}

      <div aria-live="polite">{error && <p className="text-xs text-destructive">{error}</p>}</div>
    </div>
  );
}
