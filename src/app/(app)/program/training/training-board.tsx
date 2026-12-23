"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Dumbbell } from "lucide-react";
import { ExerciseThumb } from "@/components/dashboard/exercise-thumb";
import { MuscleFigures, muscleLabel } from "@/components/muscle-map";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";
import { ExerciseMediaTrigger } from "../exercise-dialog";
import { SwapExercise } from "../swap-exercise";

const p = tr.program;
const t = tr.trainingPlan;

export type BoardExercise = {
  id: string;
  exerciseId: string;
  name: string;
  image: string | null;
  /** Set × tekrar, hazır yazı (ör. "3 × 8–12", "2–3 kez") */
  reps: string;
  /** Hafif hareketlerde süre ve taraf bilgisi (ör. "5 sn tut · her bacak") */
  repsNote: string | null;
  restSec: number;
  primary: string[];
  secondary: string[];
  instructions: string[];
  instructionsInEnglish: boolean;
};

export type BoardDay = { id: string; tag: string; name: string; meta: string; sets: number; exercises: BoardExercise[] };

/** Antrenman planı: üstte günler, solda seçili günün hareketleri, sağda seçili hareketin detayı */
export function TrainingBoard({ days }: { days: BoardDay[] }) {
  const [dayIndex, setDayIndex] = useState(0);
  const [exerciseIndex, setExerciseIndex] = useState(0);
  const detailRef = useRef<HTMLElement>(null);
  const day = days[dayIndex];
  const exercise = day.exercises[Math.min(exerciseIndex, day.exercises.length - 1)];
  const dayMuscleLabels = [...new Set(day.exercises.flatMap((e) => e.primary))].slice(0, 4).map(muscleLabel);

  return (
    <div className="space-y-6">
      {/* Günler */}
      <div role="tablist" aria-label={t.days} className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {days.map((d, i) => (
          <button
            key={d.id}
            type="button"
            role="tab"
            aria-selected={i === dayIndex}
            onClick={() => {
              setDayIndex(i);
              setExerciseIndex(0);
            }}
            className={cn(
              "flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:p-5",
              i === dayIndex ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50",
            )}
          >
            <span className="min-w-0">
              <span className={cn("block text-xs font-medium tracking-wide uppercase", i === dayIndex ? "text-primary-foreground/80" : "text-muted-foreground")}>
                {d.tag}
              </span>
              <span className="font-hero mt-1 block text-xl leading-tight sm:text-2xl">{d.name}</span>
              <span className={cn("mt-1.5 block text-xs tabular-nums", i === dayIndex ? "text-primary-foreground/80" : "text-muted-foreground")}>{d.meta}</span>
            </span>
            <span
              aria-hidden
              className={cn("hidden size-11 shrink-0 items-center justify-center rounded-full sm:flex", i === dayIndex ? "bg-primary-foreground/15" : "bg-muted")}
            >
              <Dumbbell className="size-5" />
            </span>
          </button>
        ))}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        {/* Seçili günün hareketleri */}
        <section className="rounded-2xl border bg-card p-5 lg:p-7">
          <div className="flex flex-col gap-3 border-b pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider text-primary uppercase">{dayMuscleLabels.join(" · ")}</p>
              <h2 className="mt-1 text-3xl leading-tight lg:text-4xl">{day.name}</h2>
            </div>
            <span className="self-start rounded-full bg-muted px-4 py-1.5 text-sm tabular-nums sm:self-auto">{p.totalSets(day.sets)}</span>
          </div>
          <ol className="mt-5 space-y-3">
            {day.exercises.map((e, i) => {
              const active = e.id === exercise.id;
              return (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setExerciseIndex(i);
                      // Dar ekranda detay listenin altında kalır: oraya kaydır
                      if (window.matchMedia("(max-width: 1023px)").matches) {
                        requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
                      }
                    }}
                    aria-pressed={active}
                    className={cn(
                      "flex w-full items-center gap-4 rounded-2xl border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                      active ? "border-primary bg-accent/50" : "border-transparent bg-muted/70 hover:border-primary/40",
                    )}
                  >
                    <ExerciseThumb image={e.image} width={64} className="shrink-0 rounded-lg sm:hidden" />
                    <ExerciseThumb image={e.image} width={96} className="hidden shrink-0 rounded-xl sm:flex" />
                    <span className="min-w-0 flex-1">
                      <span className="block leading-snug font-semibold sm:text-lg">{e.name}</span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                        {e.primary[0] && (
                          <span className={cn("rounded-full px-2.5 py-1 font-medium", active ? "bg-card text-primary" : "bg-card")}>{muscleLabel(e.primary[0])}</span>
                        )}
                        <span className="text-muted-foreground tabular-nums">{p.rest(e.restSec)}</span>
                        <span className={cn("font-semibold tabular-nums sm:hidden", active && "text-primary")}>
                          {e.reps}
                          {e.repsNote && <span className="font-normal text-muted-foreground"> · {e.repsNote}</span>}
                        </span>
                      </span>
                    </span>
                    <span className={cn("hidden shrink-0 font-semibold tabular-nums text-right sm:block sm:text-lg", active && "text-primary")}>
                      {e.reps}
                      {e.repsNote && <span className="block text-xs font-normal text-muted-foreground">{e.repsNote}</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="mt-6 border-t pt-5">
            <Link href="/workout" className={buttonVariants({ className: "w-full rounded-full sm:w-auto sm:px-6" })}>
              {t.logWorkout}
            </Link>
          </div>
        </section>

        {/* Seçili hareketin detayı */}
        <aside key={exercise.id} ref={detailRef} className="scroll-mt-20 overflow-hidden rounded-2xl border bg-card lg:sticky lg:top-6">
          <ExerciseMediaTrigger
            exerciseId={exercise.exerciseId}
            name={exercise.name}
            image={exercise.image}
            thumbClassName="aspect-[16/10] h-auto w-full rounded-none"
          />
          <div className="space-y-5 p-5 lg:p-6">
            <div>
              <p className="text-xs font-semibold tracking-wider text-primary uppercase">{p.selectedExercise}</p>
              <h3 className="mt-1 text-2xl leading-tight">{exercise.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                {[exercise.reps, exercise.repsNote].filter(Boolean).join(" · ")} · {p.rest(exercise.restSec)}
              </p>
            </div>
            {exercise.primary.length > 0 && (
              <div className="flex items-center gap-4 rounded-2xl bg-muted/70 p-4">
                <MuscleFigures primary={exercise.primary} secondary={exercise.secondary} height={96} className="shrink-0" />
                <ul className="space-y-1 text-sm">
                  <li className="flex items-center gap-2">
                    <span aria-hidden className="size-2.5 rounded-full bg-red-600" />
                    {exercise.primary.map(muscleLabel).join(", ")}
                  </li>
                  {exercise.secondary.length > 0 && (
                    <li className="flex items-center gap-2 text-muted-foreground">
                      <span aria-hidden className="size-2.5 rounded-full bg-red-300" />
                      {exercise.secondary.map(muscleLabel).join(", ")}
                    </li>
                  )}
                </ul>
              </div>
            )}
            {exercise.instructions.length > 0 && (
              <div className="space-y-2">
                <p className="font-semibold">{p.exercise.howTo}</p>
                <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground marker:font-semibold marker:text-primary">
                  {exercise.instructions.slice(0, 4).map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
                {exercise.instructionsInEnglish && <p className="text-xs text-muted-foreground">{p.exercise.instructionsNote}</p>}
              </div>
            )}
            <div className="border-t pt-4">
              <p className="mb-2 font-semibold">{p.swapTitle}</p>
              <SwapExercise workoutExerciseId={exercise.id} name={exercise.name} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
