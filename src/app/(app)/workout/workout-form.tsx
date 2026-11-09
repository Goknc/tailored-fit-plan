"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, Flame, Minus, Pencil, Plus, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DEFAULT_DURATION_MIN,
  DEFAULT_EXTRA_REPS,
  durationSchema,
  estimateKcalBurned,
  MAX_COMPLETED_SETS,
  MAX_DURATION_MIN,
  MAX_EXTRA_EXERCISES,
  MAX_REPS,
  MIN_DURATION_MIN,
  MIN_REPS,
  repsSchema,
  splitKcalBySets,
} from "@/domain/training/workout-log";
import { dayGradient } from "@/components/dashboard/day-style";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";
import { ActivityForm } from "./activity-form";
import { AddExercise } from "./add-exercise";
import { SwapPicker } from "./swap-picker";
import { ExerciseMediaTrigger } from "../program/exercise-dialog";

const t = tr.workout;
const DEFAULT_EXTRA_SETS = 3;

export type FormExercise = {
  id: string;
  /** Katalogdaki hareket; plan dışı eklemede aynı hareket tekrar seçilmesin */
  exerciseId: string;
  name: string;
  image: string | null;
  plannedSets: number;
  plannedReps: string;
  defaultReps: number;
  /** Daha önce kaydedildiyse o değerler */
  logged: { completedSets: number; reps: number | null } | null;
};

export type FormExtra = { exerciseId: string; name: string; image: string | null; completedSets: number; reps: number };

/** Formdaki plan dışı hareket; alternatifle değiştirildiyse yerine geçtiği hareketin adı */
type EditableExtra = Omit<FormExtra, "reps"> & { swappedFrom?: string };

function SetStepper({
  name,
  value,
  min,
  onChange,
  children,
}: {
  name: string;
  value: number;
  min: number;
  onChange: (next: number) => void;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={t.decreaseSets(name)}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        <Minus />
      </Button>
      <span className="min-w-16 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {children}
      </span>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={t.increaseSets(name)}
        disabled={value >= MAX_COMPLETED_SETS}
        onClick={() => onChange(value + 1)}
      >
        <Plus />
      </Button>
    </div>
  );
}

function RepsInput({ name, value, onChange }: { name: string; value: string; onChange: (next: string) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      <Input
        aria-label={t.repsFor(name)}
        type="number"
        inputMode="numeric"
        min={MIN_REPS}
        max={MAX_REPS}
        className="h-9 w-16 text-center text-foreground"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {t.repsUnit}
    </label>
  );
}

/** Formdaki bir hareket kartı: üstte büyük görsel, altında ad, plan/yakım ve set-tekrar girişi */
function ExerciseRow({
  exerciseId,
  name,
  image,
  hint,
  tag,
  kcal,
  onRemove,
  onSwap,
  panel,
  children,
}: {
  exerciseId: string;
  name: string;
  image: string | null;
  hint?: string;
  tag?: string;
  kcal: number | null;
  onRemove?: () => void;
  onSwap?: () => void;
  /** Kartın altında açılan alan (ör. alternatif seçimi) */
  panel?: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className="flex flex-col overflow-hidden rounded-xl border bg-background/40">
      <div className="relative">
        <ExerciseMediaTrigger exerciseId={exerciseId} name={name} image={image} />
        {tag && (
          <span className="absolute top-2 left-2 rounded-md bg-black/70 px-2 py-0.5 text-xs font-medium text-white">{tag}</span>
        )}
        <div className="absolute top-2 right-2 flex gap-1.5">
          {onSwap && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-label={t.swapExercise(name)}
              onClick={onSwap}
              className="bg-black/70 text-white hover:bg-black/85"
            >
              <ArrowLeftRight aria-hidden /> {t.swapOpen}
            </Button>
          )}
          {onRemove && (
            <Button
              type="button"
              variant="secondary"
              size="icon-sm"
              aria-label={t.removeExercise(name)}
              onClick={onRemove}
              className="bg-black/70 text-white hover:bg-black/85"
            >
              <X />
            </Button>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <p className="font-semibold text-foreground sm:text-base">{name}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            {hint && <span>{hint}</span>}
            {kcal !== null && kcal > 0 && (
              <span className="inline-flex items-center gap-1 text-primary">
                <Flame className="size-3.5" aria-hidden />
                {t.exerciseKcal(kcal)}
              </span>
            )}
          </p>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-3 border-t pt-3">{children}</div>
        {panel}
      </div>
    </li>
  );
}

/**
 * Programdaki bir günün kartı. Kapalıyken başlık (+ kayıt özeti), açılınca kayıt formu.
 * Setler plandaki sayıyla dolu gelir, yapılmayan azaltılır.
 */
export function WorkoutDayCard({
  date,
  workoutDayId,
  dayKey,
  dayIndex,
  title,
  meta,
  exercises,
  loggedExtras,
  loggedDuration,
  weightKg,
  summary,
  headerExtra,
}: {
  date: string;
  workoutDayId: string;
  dayKey: string;
  dayIndex: number;
  title: string;
  meta: string;
  exercises: FormExercise[];
  loggedExtras: FormExtra[];
  loggedDuration: number | null;
  weightKg: number | null;
  /** Kayıtlı günün özeti (sunucuda üretilir); form kapalıyken gösterilir */
  summary?: ReactNode;
  /** Kapalıyken başlıkta düzenle düğmesinin yanında (ör. sil) */
  headerExtra?: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [duration, setDuration] = useState("");
  const [sets, setSets] = useState<Record<string, number>>({});
  // Plandaki hareketler program kimliğiyle, plan dışılar katalog kimliğiyle tutulur
  const [reps, setReps] = useState<Record<string, string>>({});
  const [extras, setExtras] = useState<EditableExtra[]>([]);
  // Bu antrenmanda yapılmayan plan hareketleri (0 set olarak kaydedilir)
  const [removed, setRemoved] = useState<string[]>([]);
  const [swapFor, setSwapFor] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const durationId = `duration-${workoutDayId}`;
  const logged = loggedDuration !== null;
  const gradient = dayGradient(dayKey);

  // Form her açılışta kaydın güncel halinden başlar
  function openForm() {
    setDuration(String(loggedDuration ?? DEFAULT_DURATION_MIN));
    setSets(Object.fromEntries(exercises.map((e) => [e.id, e.logged?.completedSets ?? e.plannedSets])));
    setReps({
      ...Object.fromEntries(exercises.map((e) => [e.id, String(e.logged?.reps ?? e.defaultReps)])),
      ...Object.fromEntries(loggedExtras.map((e) => [e.exerciseId, String(e.reps)])),
    });
    setExtras(loggedExtras);
    setRemoved(exercises.filter((e) => e.logged?.completedSets === 0).map((e) => e.id));
    setSwapFor(null);
    setSearching(false);
    setError(false);
    setOpen(true);
  }

  function changeReps(id: string, value: string) {
    setReps((current) => ({ ...current, [id]: value }));
  }

  function setExtraSets(exerciseId: string, completedSets: number) {
    setExtras((current) => current.map((e) => (e.exerciseId === exerciseId ? { ...e, completedSets } : e)));
  }

  async function save(durationMin: number) {
    setBusy(true);
    setError(false);
    const res = await fetch("/api/workouts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date,
        workoutDayId,
        durationMin,
        exercises: exercises.map((e) => ({
          workoutExerciseId: e.id,
          completedSets: removed.includes(e.id) ? 0 : sets[e.id],
          reps: Number(reps[e.id]),
        })),
        extras: extras.map(({ exerciseId, completedSets }) => ({
          exerciseId,
          completedSets,
          reps: Number(reps[exerciseId]),
        })),
      }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      setError(true);
      return;
    }
    setOpen(false);
    router.refresh();
  }

  const durationMin = Number(duration);
  const durationValid = durationSchema.safeParse(durationMin).success;
  const activeExercises = exercises.filter((e) => !removed.includes(e.id));
  const removedExercises = exercises.filter((e) => removed.includes(e.id));
  const takenIds = [...exercises.map((e) => e.exerciseId), ...extras.map((e) => e.exerciseId)];
  const anySets = extras.length > 0 || activeExercises.some((e) => (sets[e.id] ?? 0) > 0);
  const repsValid = [...activeExercises.map((e) => e.id), ...extras.map((e) => e.exerciseId)].every(
    (id) => repsSchema.safeParse(Number(reps[id])).success,
  );
  const totalKcal = open && weightKg !== null && durationValid ? estimateKcalBurned(weightKg, durationMin) : null;
  const kcalParts =
    totalKcal === null ? null : splitKcalBySets(totalKcal, [...activeExercises.map((e) => sets[e.id] ?? 0), ...extras.map((e) => e.completedSets)]);

  function removeExercise(id: string) {
    setRemoved((current) => [...current, id]);
    if (swapFor === id) setSwapFor(null);
  }

  // Alternatif bu kayıtta plan dışı hareket olarak eklenir; asıl hareket yapılmadı sayılır
  function swapExercise(e: FormExercise, alt: { id: string; name: string; image: string | null }) {
    setExtras((current) => [
      ...current,
      { exerciseId: alt.id, name: alt.name, image: alt.image, completedSets: Math.max(1, sets[e.id] || e.plannedSets), swappedFrom: e.name },
    ]);
    changeReps(alt.id, reps[e.id] || String(e.defaultReps));
    removeExercise(e.id);
    setSwapFor(null);
  }

  return (
    <section aria-labelledby={`day-${workoutDayId}`} className={cn("overflow-hidden rounded-2xl border bg-card", open && "ring-1 ring-primary/30")}>
      <header className="flex flex-wrap items-center gap-4 p-5">
        <span
          aria-hidden
          className={cn("flex size-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br font-hero text-lg font-semibold text-white", gradient)}
        >
          {dayIndex}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={`day-${workoutDayId}`} className="font-hero text-lg font-semibold">
            {title}
          </h2>
          <p className="text-sm text-muted-foreground">{meta}</p>
        </div>
        {open ? (
          <Button type="button" variant="outline" size="icon" aria-label={t.closeForm} disabled={busy} onClick={() => setOpen(false)}>
            <X />
          </Button>
        ) : (
          <div className="flex items-center gap-2">
            {headerExtra}
            {logged ? (
              <Button type="button" variant="outline" onClick={openForm}>
                <Pencil /> {t.editDay}
              </Button>
            ) : (
              <Button type="button" onClick={openForm}>
                <Plus /> {t.logDay}
              </Button>
            )}
          </div>
        )}
      </header>

      {!open && summary && <div className="border-t px-5 py-4">{summary}</div>}

      {open && (
        <div className="space-y-5 border-t p-5">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl bg-muted/40 px-4 py-3">
            <div className="flex items-center gap-3">
              <Label htmlFor={durationId}>{t.durationLabel}</Label>
              <Input
                id={durationId}
                type="number"
                inputMode="numeric"
                min={MIN_DURATION_MIN}
                max={MAX_DURATION_MIN}
                className="h-9 w-24"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              />
            </div>
            {totalKcal !== null && (
              <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                <Flame className="size-4 text-primary" aria-hidden />
                {t.burnPreview(totalKcal)}
              </p>
            )}
          </div>

          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activeExercises.map((e, i) => (
              <ExerciseRow
                key={e.id}
                exerciseId={e.exerciseId}
                name={e.name}
                image={e.image}
                hint={t.plannedReps(e.plannedReps)}
                kcal={kcalParts?.[i] ?? null}
                onRemove={() => removeExercise(e.id)}
                onSwap={extras.length < MAX_EXTRA_EXERCISES ? () => setSwapFor(swapFor === e.id ? null : e.id) : undefined}
                panel={
                  swapFor === e.id && (
                    <SwapPicker
                      workoutExerciseId={e.id}
                      takenIds={takenIds}
                      onPick={(alt) => swapExercise(e, alt)}
                      onClose={() => setSwapFor(null)}
                    />
                  )
                }
              >
                <SetStepper
                  name={e.name}
                  value={sets[e.id]}
                  min={0}
                  onChange={(next) => setSets((current) => ({ ...current, [e.id]: next }))}
                >
                  {t.setsOf(sets[e.id], e.plannedSets)}
                </SetStepper>
                <RepsInput name={e.name} value={reps[e.id]} onChange={(value) => changeReps(e.id, value)} />
              </ExerciseRow>
            ))}
            {extras.map((e, i) => (
              <ExerciseRow
                key={e.exerciseId}
                exerciseId={e.exerciseId}
                name={e.name}
                image={e.image}
                tag={e.swappedFrom ? t.swappedFrom(e.swappedFrom) : t.extraTag}
                kcal={kcalParts?.[activeExercises.length + i] ?? null}
                onRemove={() => setExtras((current) => current.filter((x) => x.exerciseId !== e.exerciseId))}
              >
                <SetStepper name={e.name} value={e.completedSets} min={1} onChange={(next) => setExtraSets(e.exerciseId, next)}>
                  {t.setsDone(e.completedSets)}
                </SetStepper>
                <RepsInput name={e.name} value={reps[e.exerciseId]} onChange={(value) => changeReps(e.exerciseId, value)} />
              </ExerciseRow>
            ))}
          </ul>

          {removedExercises.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">{t.removedTitle}</span>
              {removedExercises.map((e) => (
                <Button
                  key={e.id}
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={t.restoreExercise(e.name)}
                  onClick={() => setRemoved((current) => current.filter((id) => id !== e.id))}
                >
                  <RotateCcw aria-hidden /> {e.name}
                </Button>
              ))}
            </div>
          )}

          {searching ? (
            <AddExercise
              inputId={`exercise-search-${workoutDayId}`}
              takenIds={takenIds}
              onPick={(exercise) => {
                setExtras((current) => [
                  ...current,
                  { exerciseId: exercise.id, name: exercise.name, image: exercise.image, completedSets: DEFAULT_EXTRA_SETS },
                ]);
                changeReps(exercise.id, String(DEFAULT_EXTRA_REPS));
                setSearching(false);
              }}
            />
          ) : (
            extras.length < MAX_EXTRA_EXERCISES && (
              <Button type="button" variant="outline" onClick={() => setSearching(true)}>
                <Plus aria-hidden /> {t.addExercise}
              </Button>
            )
          )}

          {!anySets && <p className="text-sm text-muted-foreground">{t.noSets}</p>}

          <div className="flex flex-wrap gap-2 border-t pt-5">
            <Button type="button" disabled={busy || !durationValid || !anySets || !repsValid} onClick={() => void save(durationMin)}>
              {t.save}
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(false)}>
              {t.cancel}
            </Button>
          </div>
          {error && <p className="text-sm text-destructive">{t.error}</p>}

          <div className="space-y-3 rounded-xl border bg-background/40 p-4">
            <p className="text-sm font-semibold">{t.activitiesTitle}</p>
            <ActivityForm date={date} workoutDayId={workoutDayId} weightKg={weightKg} />
          </div>
        </div>
      )}
    </section>
  );
}
