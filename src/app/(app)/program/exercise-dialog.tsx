"use client";

import { useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { Loader2, Maximize, Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ExerciseThumb } from "@/components/dashboard/exercise-thumb";
import { cn } from "@/lib/utils";
import { youtubeEmbedUrl } from "@/domain/training/exercise-media";
import type { ExerciseDetail } from "@/server/exercise-detail";
import { MuscleMap } from "@/components/muscle-map";
import { tr } from "@/i18n/tr";

const t = tr.program.exercise;

/**
 * Tıklayınca video, görseller ve anlatımla bir pencere açar.
 * Varsayılan tetikleyici hareket adıdır; `trigger` ile başka içerik (ör. görsel) verilebilir.
 */
export function ExerciseDialog(props: {
  exerciseId: string;
  name: string;
  trigger?: ReactNode;
  triggerClassName?: string;
}) {
  // Hareket değiştirilince (aynı kartta başka hareket) yüklenmiş eski video ve anlatım kalmasın
  return <ExerciseDialogInner key={props.exerciseId} {...props} />;
}

function ExerciseDialogInner({
  exerciseId,
  name,
  trigger,
  triggerClassName,
}: {
  exerciseId: string;
  name: string;
  trigger?: ReactNode;
  triggerClassName?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLDivElement>(null);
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
        aria-label={trigger ? t.videoTitle(name) : undefined}
        className={triggerClassName ?? "text-left underline decoration-dotted underline-offset-4 hover:decoration-solid"}
      >
        {trigger ?? name}
      </button>

      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        // Pencere dışına (arka plana) tıklayınca kapanır
        onClick={(e) => e.target === dialogRef.current && dialogRef.current.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-3xl rounded-xl border bg-card p-0 text-card-foreground shadow-xl"
        aria-labelledby={`exercise-${exerciseId}-title`}
      >
        <div className="max-h-[85svh] space-y-4 overflow-y-auto p-5">
          <div className="flex items-start justify-between gap-2">
            <h2 id={`exercise-${exerciseId}-title`} className="relative text-2xl font-semibold tracking-tight">
              <span className="relative">{name}</span>
            </h2>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={t.close}
              onClick={() => dialogRef.current?.close()}
            >
              <X />
            </Button>
          </div>

          {!detail && !error && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              {t.loading}
            </p>
          )}
          {error && <p className="text-sm text-destructive">{t.loadError}</p>}

          {detail && (
            <>
              {/* Pencere kapanınca iframe kaldırılır, video arkada çalmaya devam etmez */}
              {detail.videoId && open && (
                <div className="space-y-2">
                  <div ref={videoRef} className="aspect-video overflow-hidden border bg-foreground">
                    <iframe
                      src={youtubeEmbedUrl(detail.videoId)}
                      title={t.videoTitle(name)}
                      className="size-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                  </div>
                  {/* Oynatıcının kendi tam ekran düğmesi pencere içinde çalışmayabiliyor */}
                  <Button type="button" variant="outline" size="sm" onClick={() => void videoRef.current?.requestFullscreen()}>
                    <Maximize aria-hidden /> {t.fullscreen}
                  </Button>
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
                      className="h-auto w-full border bg-white"
                    />
                  ))}
                </div>
              )}

              <div className="space-y-2 rounded-lg border p-4">
                <h3 className="font-semibold">{tr.muscleMap.title}</h3>
                <MuscleMap primary={detail.primaryMuscles} secondary={detail.secondaryMuscles} />
              </div>

              {detail.instructions.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-semibold">{t.howTo}</h3>
                  <ol className="list-decimal space-y-1.5 pl-5 text-sm marker: marker:font-semibold marker:text-tone-green-text">
                    {detail.instructions.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                  {detail.instructionsInEnglish && <p className="text-xs text-muted-foreground">{t.instructionsNote}</p>}
                </div>
              )}
            </>
          )}
        </div>
      </dialog>
    </>
  );
}

/** Hareketin üst görseli; üzerinde video rozeti, tıklayınca hareket penceresi açılır */
export function ExerciseMediaTrigger({
  exerciseId,
  name,
  image,
  className,
  thumbClassName,
}: {
  exerciseId: string;
  name: string;
  image: string | null;
  className?: string;
  thumbClassName?: string;
}) {
  return (
    <ExerciseDialog
      exerciseId={exerciseId}
      name={name}
      triggerClassName={cn("group relative block w-full cursor-pointer text-left", className)}
      trigger={
        <>
          <ExerciseThumb image={image} className={thumbClassName} />
          <span aria-hidden className="absolute inset-0 transition-colors group-hover:bg-black/10" />
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white">
            <Play className="size-3 fill-current" aria-hidden />
            {t.watch}
          </span>
        </>
      }
    />
  );
}
