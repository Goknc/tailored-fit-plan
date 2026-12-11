"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Image from "next/image";
import { Dumbbell, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { exerciseImageUrl } from "@/domain/training/exercise-media";
import { muscleLabel } from "@/components/muscle-map";
import { tr } from "@/i18n/tr";

export type Alternative = {
  id: string;
  name: string;
  equipment: string | null;
  image: string | null;
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
};

function equipmentLabel(equipment: string | null): string {
  const key = equipment ?? "body only";
  return tr.enums.equipment[key] ?? key;
}

/**
 * Alternatif hareketleri büyük kartlarla gösteren pencere (native <dialog>).
 * Program sayfasında (kalıcı değişiklik) ve antrenman kaydında (yalnızca o kayıt) kullanılır.
 */
export function AlternativesDialog({
  open,
  onClose,
  title,
  intro,
  alternatives,
  loading,
  error,
  emptyText,
  busyId,
  onPick,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  intro: string;
  alternatives: Alternative[] | null;
  loading: boolean;
  error: string | null;
  emptyText: string;
  /** Kaydedilmekte olan seçim */
  busyId?: string | null;
  onPick: (alternative: Alternative) => void;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = tr.program.swap;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      aria-labelledby="alternatives-title"
      className="m-auto w-[calc(100%-2rem)] max-w-5xl rounded-xl border bg-card p-0 text-card-foreground shadow-xl"
    >
      <div className="flex max-h-[88svh] flex-col">
        <div className="flex items-start justify-between gap-3 border-b p-5">
          <div>
            <h2 id="alternatives-title" className="text-xl font-semibold tracking-tight">
              {title}
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{intro}</p>
          </div>
          <Button type="button" variant="outline" size="icon" aria-label={t.close} onClick={() => ref.current?.close()}>
            <X />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              {t.loading}
            </p>
          )}
          {alternatives?.length === 0 && <p className="text-sm text-muted-foreground">{emptyText}</p>}
          {alternatives && alternatives.length > 0 && (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-4">
              {alternatives.map((alt) => (
                <li key={alt.id}>
                  <button
                    type="button"
                    disabled={busyId != null}
                    onClick={() => onPick(alt)}
                    className="group flex h-full w-full flex-col overflow-hidden rounded-xl border bg-card text-left transition-shadow hover:shadow-md disabled:opacity-60"
                  >
                    <span className="relative block aspect-[4/3] w-full bg-white">
                      {alt.image ? (
                        <Image src={exerciseImageUrl(alt.image)} alt="" fill sizes="(min-width: 1024px) 20vw, 50vw" className="object-cover" />
                      ) : (
                        <Dumbbell className="absolute inset-0 m-auto size-8 text-muted-foreground" aria-hidden />
                      )}
                      {busyId === alt.id && (
                        <span className="absolute inset-0 flex items-center justify-center bg-card/70">
                          <Loader2 className="size-6 animate-spin" aria-hidden />
                        </span>
                      )}
                    </span>
                    <span className="flex flex-1 flex-col gap-1 p-3">
                      <span className="font-medium group-hover:underline">{alt.name}</span>
                      <span className="text-xs text-muted-foreground">{equipmentLabel(alt.equipment)}</span>
                      {alt.primaryMuscles && alt.primaryMuscles.length > 0 && (
                        <span className="mt-1 flex flex-wrap gap-1">
                          {alt.primaryMuscles.map((m) => (
                            <span key={m} className="rounded-md bg-red-50 px-1.5 py-0.5 text-[11px] font-medium text-red-700 dark:bg-red-500/15 dark:text-red-300">
                              {muscleLabel(m)}
                            </span>
                          ))}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div aria-live="polite">{error && <p className="mt-3 text-sm text-destructive">{error}</p>}</div>
        </div>

        {footer && <div className="border-t p-4">{footer}</div>}
      </div>
    </dialog>
  );
}
