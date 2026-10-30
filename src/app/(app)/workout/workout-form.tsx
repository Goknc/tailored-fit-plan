"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, X } from "lucide-react";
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
} from "@/domain/training/workout-log";
import { tr } from "@/i18n/tr";
import { ActivityForm } from "./activity-form";
import { AddExercise } from "./add-exercise";

const t = tr.workout;
const DEFAULT_EXTRA_SETS = 3;

export type FormExercise = {
  id: string;
  /** Katalogdaki hareket; plan dışı eklemede aynı hareket tekrar seçilmesin */
  exerciseId: string;
  name: string;
  plannedSets: number;
  plannedReps: string;
  defaultReps: number;
  /** Daha önce kaydedildiyse o değerler */
  logged: { completedSets: number; reps: number | null } | null;
};

export type FormExtra = { exerciseId: string; name: string; completedSets: number; reps: number };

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
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        aria-label={t.decreaseSets(name)}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        <Minus />
      </Button>
      <span className="min-w-14 text-center text-sm" aria-live="polite">
        {children}
      </span>
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        aria-label={t.increaseSets(name)}
        disabled={value >= MAX_COMPLETED_SETS}
        onClick={() => onChange(value + 1)}
      >
        <Plus />
      </Button>
    </div>
  );
}

function RepsInput({
  name,
  value,
  onChange,
}: {
  name: string;
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <label className="flex items-center gap-1 text-sm">
      <Input
        aria-label={t.repsFor(name)}
        type="number"
        inputMode="numeric"
        min={MIN_REPS}
        max={MAX_REPS}
        className="w-16"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {t.repsUnit}
    </label>
  );
}

/** Programdaki bir günü kaydeder; setler plandaki sayıyla dolu gelir, yapılmayan azaltılır */
export function WorkoutForm({
  date,
  workoutDayId,
  exercises,
  loggedExtras,
  loggedDuration,
  weightKg,
}: {
  date: string;
  workoutDayId: string;
  exercises: FormExercise[];
  loggedExtras: FormExtra[];
  loggedDuration: number | null;
  weightKg: number | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [duration, setDuration] = useState("");
  const [sets, setSets] = useState<Record<string, number>>({});
  // Plandaki hareketler program kimliğiyle, plan dışılar katalog kimliğiyle tutulur
  const [reps, setReps] = useState<Record<string, string>>({});
  const [extras, setExtras] = useState<Omit<FormExtra, "reps">[]>([]);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const durationId = `duration-${workoutDayId}`;

  // Form her açılışta kaydın güncel halinden başlar
  function openForm() {
    setDuration(String(loggedDuration ?? DEFAULT_DURATION_MIN));
    setSets(
      Object.fromEntries(exercises.map((e) => [e.id, e.logged?.completedSets ?? e.plannedSets])),
    );
    setReps({
      ...Object.fromEntries(
        exercises.map((e) => [e.id, String(e.logged?.reps ?? e.defaultReps)]),
      ),
      ...Object.fromEntries(loggedExtras.map((e) => [e.exerciseId, String(e.reps)])),
    });
    setExtras(loggedExtras);
    setSearching(false);
    setError(false);
    setOpen(true);
  }

  function changeReps(id: string, value: string) {
    setReps((current) => ({ ...current, [id]: value }));
  }

  function setExtraSets(exerciseId: string, completedSets: number) {
    setExtras((current) =>
      current.map((e) => (e.exerciseId === exerciseId ? { ...e, completedSets } : e)),
    );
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
          completedSets: sets[e.id],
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

  if (!open) {
    return (
      <Button type="button" size="sm" variant="outline" onClick={openForm}>
        {loggedDuration === null ? t.logDay : t.editDay}
      </Button>
    );
  }

  const durationMin = Number(duration);
  const durationValid = durationSchema.safeParse(durationMin).success;
  const anySets = extras.length > 0 || Object.values(sets).some((n) => n > 0);
  const repsValid = [...exercises.map((e) => e.id), ...extras.map((e) => e.exerciseId)].every(
    (id) => repsSchema.safeParse(Number(reps[id])).success,
  );

  return (
    <div className="space-y-3 rounded-lg bg-muted/50 p-3">
      <div className="flex items-center gap-3">
        <Label htmlFor={durationId}>{t.durationLabel}</Label>
        <Input
          id={durationId}
          type="number"
          inputMode="numeric"
          min={MIN_DURATION_MIN}
          max={MAX_DURATION_MIN}
          className="w-24"
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
        />
      </div>

      <ul className="space-y-3">
        {exercises.map((e) => (
          <li key={e.id} className="space-y-1">
            <p className="text-sm">{e.name}</p>
            <div className="flex flex-wrap items-center gap-3">
              <SetStepper
                name={e.name}
                value={sets[e.id]}
                min={0}
                onChange={(next) => setSets((current) => ({ ...current, [e.id]: next }))}
              >
                {t.setsOf(sets[e.id], e.plannedSets)}
              </SetStepper>
              <RepsInput
                name={e.name}
                value={reps[e.id]}
                onChange={(value) => changeReps(e.id, value)}
              />
            </div>
            <p className="text-xs text-neutral-600">{t.plannedReps(e.plannedReps)}</p>
          </li>
        ))}
        {extras.map((e) => (
          <li key={e.exerciseId} className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm">
                {e.name}
                <span className="ml-2 rounded bg-muted px-1 text-xs text-neutral-600">{t.extraTag}</span>
              </p>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t.removeExercise(e.name)}
                onClick={() =>
                  setExtras((current) => current.filter((x) => x.exerciseId !== e.exerciseId))
                }
              >
                <X />
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <SetStepper
                name={e.name}
                value={e.completedSets}
                min={1}
                onChange={(next) => setExtraSets(e.exerciseId, next)}
              >
                {t.setsDone(e.completedSets)}
              </SetStepper>
              <RepsInput
                name={e.name}
                value={reps[e.exerciseId]}
                onChange={(value) => changeReps(e.exerciseId, value)}
              />
            </div>
          </li>
        ))}
      </ul>

      {searching ? (
        <AddExercise
          inputId={`exercise-search-${workoutDayId}`}
          takenIds={[...exercises.map((e) => e.exerciseId), ...extras.map((e) => e.exerciseId)]}
          onPick={(exercise) => {
            setExtras((current) => [
              ...current,
              {
                exerciseId: exercise.id,
                name: exercise.name,
                completedSets: DEFAULT_EXTRA_SETS,
              },
            ]);
            changeReps(exercise.id, String(DEFAULT_EXTRA_REPS));
            setSearching(false);
          }}
        />
      ) : (
        extras.length < MAX_EXTRA_EXERCISES && (
          <Button type="button" size="sm" variant="outline" onClick={() => setSearching(true)}>
            <Plus aria-hidden /> {t.addExercise}
          </Button>
        )
      )}

      {weightKg !== null && durationValid && (
        <p className="text-sm text-neutral-600">
          {t.burnPreview(estimateKcalBurned(weightKg, durationMin))}
        </p>
      )}
      {!anySets && <p className="text-sm text-neutral-600">{t.noSets}</p>}

      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          disabled={busy || !durationValid || !anySets || !repsValid}
          onClick={() => void save(durationMin)}
        >
          {t.save}
        </Button>
        <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => setOpen(false)}>
          {t.cancel}
        </Button>
      </div>
      {error && <p className="text-sm text-red-600">{t.error}</p>}

      <div className="space-y-2 border-t pt-3">
        <p className="text-sm font-medium">{t.activitiesTitle}</p>
        <ActivityForm date={date} workoutDayId={workoutDayId} weightKg={weightKg} />
      </div>
    </div>
  );
}
