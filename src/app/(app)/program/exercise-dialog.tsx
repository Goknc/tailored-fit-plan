"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { youtubeEmbedUrl } from "@/domain/training/exercise-media";
import type { ExerciseDetail } from "@/server/exercise-detail";
import { tr } from "@/i18n/tr";

const t = tr.program.exercise;

/** Hareket adı; tıklayınca video, görseller ve anlatımla bir pencere açar. */
export function ExerciseDialog({ exerciseId, name }: { exerciseId: string; name: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [detail, setDetail] = useState<ExerciseDetail | null>(null);
  const [error, setError] = useState(false);
  const [open, setOpen] = useState(false);

  async function show() {
    dialogRef.current?.showModal();
    setOpen(true);
    if (detail) return;
    setError(false);
    const res = await fetch(`/api/exercises/${exerciseId}`).catch(() => null);
    if (!res?.ok) {
      setError(true);
      return;
    }
    setDetail(await res.json());
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void show()}
        className="text-left underline decoration-dotted underline-offset-4 hover:decoration-solid"
      >
        {name}
      </button>

      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        // Pencere dışına (arka plana) tıklayınca kapanır
        onClick={(e) => e.target === dialogRef.current && dialogRef.current.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl bg-background p-0 text-foreground backdrop:bg-black/60"
        aria-labelledby={`exercise-${exerciseId}-title`}
      >
        <div className="space-y-4 p-4">
          <div className="flex items-start justify-between gap-2">
            <h2 id={`exercise-${exerciseId}-title`} className="text-lg font-semibold">
              {name}
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t.close}
              onClick={() => dialogRef.current?.close()}
            >
              <X />
            </Button>
          </div>

          {!detail && !error && (
            <p className="flex items-center gap-2 text-sm text-neutral-600">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              {t.loading}
            </p>
          )}
          {error && <p className="text-sm text-red-600">{t.loadError}</p>}

          {detail && (
            <>
              {/* Pencere kapanınca iframe kaldırılır, video arkada çalmaya devam etmez */}
              {detail.videoId && open && (
                <div className="aspect-video overflow-hidden rounded-lg bg-black">
                  <iframe
                    src={youtubeEmbedUrl(detail.videoId)}
                    title={t.videoTitle(name)}
                    className="size-full"
                    allow="encrypted-media; picture-in-picture; fullscreen"
                    allowFullScreen
                  />
                </div>
              )}
              <a
                href={detail.searchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-sm underline"
              >
                {detail.videoId ? t.moreVideos : t.searchVideo}
              </a>

              {detail.images.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {detail.images.map((src, i) => (
                    <Image
                      key={src}
                      src={src}
                      alt={t.imageAlt(name, i + 1)}
                      width={300}
                      height={200}
                      className="h-auto w-full rounded-lg bg-white"
                    />
                  ))}
                </div>
              )}

              {detail.instructions.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-medium">{t.howTo}</h3>
                  <ol className="list-decimal space-y-1 pl-5 text-sm">
                    {detail.instructions.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                  <p className="text-xs text-neutral-600">{t.instructionsNote}</p>
                </div>
              )}
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
