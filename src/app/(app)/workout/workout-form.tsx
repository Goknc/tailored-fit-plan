"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  ArrowUp,
  ChevronDown,
  Flame,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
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
  loadSchema,
  MAX_LOAD_KG,
  repsSchema,
  splitKcalBySets,
  usesLoad,
  type LoadSuggestion,
} from "@/domain/training/workout-log";
import { formatDayMonth } from "@/domain/date";
import { TONE_ORDER, TONE_SOFT, TONE_TEXT } from "@/components/kit/kit";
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
  logged: {
    completedSets: number;
    reps: number | null;
    weightKg: number | null;
  } | null;
  /** Ağırlıkla yapılan hareket mi (vücut ağırlığı hareketlerinde kg alanı yok) */
  usesLoad: boolean;
  /** Bu tarihten önceki son yapılışı */
  last: { date: string; weightKg: number | null; reps: number | null } | null;
  suggestion: LoadSuggestion;
};

export type FormExtra = {
  exerciseId: string;
  name: string;
  image: string | null;
  completedSets: number;
  reps: number;
  weightKg: number | null;
  usesLoad: boolean;
};

/** Formdaki plan dışı hareket; alternatifle değiştirildiyse yerine geçtiği hareketin adı */
type EditableExtra = Omit<FormExtra, "reps" | "weightKg"> & {
  swappedFrom?: string;
};

const kgFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

/** "62,5" gibi virgüllü girişi sayıya çevirir; boşsa null */
function parseLoad(value: string | undefined): number | null {
  const trimmed = (value ?? "").trim();
  return trimmed === "" ? null : Number(trimmed.replace(",", "."));
}

function LoadInput({
  name,
  value,
  onChange,
}: {
  name: string;
  value: string;
  onChange: (next: string) => void;
}) {
  const invalid = !loadSchema.safeParse(parseLoad(value)).success;
  return (
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      <span>{t.fieldLoad}</span>
      <span className="flex items-center gap-2 text-sm">
        <Input
          aria-label={t.loadFor(name)}
          aria-invalid={invalid || undefined}
          type="text"
          inputMode="decimal"
          placeholder="—"
          max={MAX_LOAD_KG}
          className="h-9 w-20 text-center text-foreground"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        kg
      </span>
    </label>
  );
}

/** Son yapılış ve kademeli yüklenme önerisi; artış önerisi tek dokunuşla uygulanır */
function LoadHint({
  last,
  suggestion,
  onApply,
}: {
  last: FormExercise["last"];
  suggestion: LoadSuggestion;
  onApply: (kg: number) => void;
}) {
  const lastText =
    last && last.weightKg !== null && last.reps !== null
      ? t.lastLoad(
          kgFormat.format(last.weightKg),
          last.reps,
          formatDayMonth(last.date),
        )
      : null;
  return (
    <div className="space-y-1.5 text-xs">
      {lastText && <p className="text-muted-foreground">{lastText}</p>}
      {suggestion.kind === "start" && (
        <p className="text-muted-foreground">{t.loadStart}</p>
      )}
      {suggestion.kind === "increase" && (
        <button
          type="button"
          onClick={() => onApply(suggestion.to)}
          className="inline-flex items-center gap-1 border bg-tone-amber-soft px-2 py-1 font-semibold text-foreground transition-colors hover:bg-muted"
        >
          <ArrowUp className="size-3.5" aria-hidden />
          {t.loadIncrease(kgFormat.format(suggestion.to))}
        </button>
      )}
      {suggestion.kind === "hold" && (
        <p><span className="hl">{t.loadHold}</span></p>
      )}
    </div>
  );
}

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
    <div className="flex flex-col gap-1 text-xs text-muted-foreground">
      <span>{t.fieldSets}</span>
      <div className="flex items-center gap-1.5 text-foreground">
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
        <span
          className="min-w-16 text-center text-sm font-semibold tabular-nums"
          aria-live="polite"
        >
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
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      <span>{t.fieldReps}</span>
      <span className="flex items-center gap-2 text-sm">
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
      </span>
    </label>
  );
}

/** Formun numaralı adımı: başlık ve açıklama, altında içerik */
function Step({
  n,
  title,
  hint,
  children,
}: {
  n: number;
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
          {n}
        </span>
        <div>
          <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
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
    // Yatay kart: solda görsel, sağda ad ve set/tekrar; geniş ekranda 2–3 sütun yan yana
    <li className="flex flex-col overflow-hidden rounded-xl border bg-card sm:flex-row">
      {/* Geniş ekranda görsel kartın tüm yüksekliğini kaplar */}
      <div className="relative sm:min-h-40 sm:w-52 sm:shrink-0 2xl:w-60">
        <ExerciseMediaTrigger
          exerciseId={exerciseId}
          name={name}
          image={image}
          className="sm:absolute sm:inset-0"
          thumbClassName="sm:aspect-auto sm:h-full"
        />
        {tag && (
          <span className="absolute top-2 left-2 rounded-md bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white">
            {tag}
          </span>
        )}
        <div className="absolute top-2 right-2 flex gap-1.5">
          {onSwap && (
            <Button
              type="button"
              variant="secondary"
              size="icon-sm"
              aria-label={t.swapExercise(name)}
              title={t.swapOpen}
              onClick={onSwap}
              className="rounded-lg border bg-card text-foreground hover:bg-muted"
            >
              <ArrowLeftRight aria-hidden />
            </Button>
          )}
          {onRemove && (
            <Button
              type="button"
              variant="secondary"
              size="icon-sm"
              aria-label={t.removeExercise(name)}
              onClick={onRemove}
              className="rounded-lg border bg-card text-foreground hover:bg-muted"
            >
              <X />
            </Button>
          )}
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-3 p-4">
        <div>
          <p className="font-semibold text-foreground sm:text-base">{name}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {hint && <span>{hint}</span>}
            {kcal !== null && kcal > 0 && (
              <span className="inline-flex items-center gap-1 font-semibold text-tone-blue-text">
                <Flame className="size-3.5" aria-hidden />
                {t.exerciseKcal(kcal)}
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-x-4 gap-y-3 rounded-lg bg-muted/50 p-3">
          {children}
        </div>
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
  dayIndex,
  softMinutes,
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
  dayIndex: number;
  /** Hafif ev programı günüyse tahmini süresi (dakika); klasik günde null */
  softMinutes: number | null;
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
  // Kayıtlı günün özeti kapalı gelir; başlığa tıklayınca açılır
  const [expanded, setExpanded] = useState(false);
  const [duration, setDuration] = useState("");
  const [sets, setSets] = useState<Record<string, number>>({});
  // Plandaki hareketler program kimliğiyle, plan dışılar katalog kimliğiyle tutulur
  const [reps, setReps] = useState<Record<string, string>>({});
  // Ağırlık girişleri (kg, metin); anahtarlar tekrarla aynı
  const [loads, setLoads] = useState<Record<string, string>>({});
  const [extras, setExtras] = useState<EditableExtra[]>([]);
  // Bu antrenmanda yapılmayan plan hareketleri (0 set olarak kaydedilir)
  const [removed, setRemoved] = useState<string[]>([]);
  const [swapFor, setSwapFor] = useState<string | null>(null);
  const [showActivity, setShowActivity] = useState(false);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const durationId = `duration-${workoutDayId}`;
  const logged = loggedDuration !== null;
  const dayInk = TONE_ORDER[(dayIndex - 1) % TONE_ORDER.length];

  // Form her açılışta kaydın güncel halinden başlar
  function openForm() {
    setDuration(String(loggedDuration ?? softMinutes ?? DEFAULT_DURATION_MIN));
    setSets(
      Object.fromEntries(
        exercises.map((e) => [e.id, e.logged?.completedSets ?? e.plannedSets]),
      ),
    );
    setReps({
      ...Object.fromEntries(
        exercises.map((e) => [e.id, String(e.logged?.reps ?? e.defaultReps)]),
      ),
      ...Object.fromEntries(
        loggedExtras.map((e) => [e.exerciseId, String(e.reps)]),
      ),
    });
    // Kayıt varsa onun ağırlığı, yoksa son yapılıştaki ağırlık; artışı kullanıcı seçer
    const loadText = (kg: number | null | undefined) =>
      kg == null ? "" : kgFormat.format(kg);
    setLoads({
      ...Object.fromEntries(
        exercises.map((e) => [
          e.id,
          loadText(e.logged ? e.logged.weightKg : e.last?.weightKg),
        ]),
      ),
      ...Object.fromEntries(
        loggedExtras.map((e) => [e.exerciseId, loadText(e.weightKg)]),
      ),
    });
    setExtras(
      loggedExtras.map((e) => ({
        exerciseId: e.exerciseId,
        name: e.name,
        image: e.image,
        completedSets: e.completedSets,
        usesLoad: e.usesLoad,
      })),
    );
    setRemoved(
      exercises.filter((e) => e.logged?.completedSets === 0).map((e) => e.id),
    );
    setSwapFor(null);
    setShowActivity(false);
    setSearching(false);
    setError(false);
    setOpen(true);
  }

  function toggle() {
    if (open) setOpen(false);
    else if (summary) setExpanded((v) => !v);
    else openForm();
  }

  function changeReps(id: string, value: string) {
    setReps((current) => ({ ...current, [id]: value }));
  }

  function changeLoad(id: string, value: string) {
    setLoads((current) => ({ ...current, [id]: value }));
  }

  function setExtraSets(exerciseId: string, completedSets: number) {
    setExtras((current) =>
      current.map((e) =>
        e.exerciseId === exerciseId ? { ...e, completedSets } : e,
      ),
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
          completedSets: removed.includes(e.id) ? 0 : sets[e.id],
          reps: Number(reps[e.id]),
          weightKg: e.usesLoad ? parseLoad(loads[e.id]) : null,
        })),
        extras: extras.map(
          ({ exerciseId, completedSets, usesLoad: loaded }) => ({
            exerciseId,
            completedSets,
            reps: Number(reps[exerciseId]),
            weightKg: loaded ? parseLoad(loads[exerciseId]) : null,
          }),
        ),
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
  const takenIds = [
    ...exercises.map((e) => e.exerciseId),
    ...extras.map((e) => e.exerciseId),
  ];
  const anySets =
    extras.length > 0 || activeExercises.some((e) => (sets[e.id] ?? 0) > 0);
  const repsValid = [
    ...activeExercises.map((e) => e.id),
    ...extras.map((e) => e.exerciseId),
  ].every((id) => repsSchema.safeParse(Number(reps[id])).success);
  const totalSetCount =
    activeExercises.reduce((sum, e) => sum + (sets[e.id] ?? 0), 0) +
    extras.reduce((sum, e) => sum + e.completedSets, 0);
  const loadsValid = [
    ...activeExercises.filter((e) => e.usesLoad).map((e) => e.id),
    ...extras.filter((e) => e.usesLoad).map((e) => e.exerciseId),
  ].every((id) => loadSchema.safeParse(parseLoad(loads[id])).success);
  const totalKcal =
    open && weightKg !== null && durationValid
      ? estimateKcalBurned(weightKg, durationMin, softMinutes !== null)
      : null;
  const kcalParts =
    totalKcal === null
      ? null
      : splitKcalBySets(totalKcal, [
          ...activeExercises.map((e) => sets[e.id] ?? 0),
          ...extras.map((e) => e.completedSets),
        ]);

  function removeExercise(id: string) {
    setRemoved((current) => [...current, id]);
    if (swapFor === id) setSwapFor(null);
  }

  // Alternatif bu kayıtta plan dışı hareket olarak eklenir; asıl hareket yapılmadı sayılır
  function swapExercise(
    e: FormExercise,
    alt: {
      id: string;
      name: string;
      image: string | null;
      equipment: string | null;
    },
  ) {
    setExtras((current) => [
      ...current,
      {
        exerciseId: alt.id,
        name: alt.name,
        image: alt.image,
        completedSets: Math.max(1, sets[e.id] || e.plannedSets),
        usesLoad: usesLoad(alt.equipment),
        swappedFrom: e.name,
      },
    ]);
    changeReps(alt.id, reps[e.id] || String(e.defaultReps));
    removeExercise(e.id);
    setSwapFor(null);
  }

  return (
    <section
      aria-labelledby={`day-${workoutDayId}`}
      className={cn(
        "overflow-hidden rounded-xl border bg-card",
        // Kapalı günler ızgarada yan yana; açılan gün (form ya da özet) tam genişliğe yayılır
        (open || expanded) && "xl:col-span-2",
      )}
    >
      {/* Başlığın tamamı tıklanır: kayıtsız günde formu, kayıtlı günde özeti açıp kapatır */}
      <header
        className="flex cursor-pointer flex-wrap items-center gap-4 p-5 transition-colors hover:bg-muted"
        onClick={(e) => {
          if (busy || (e.target as HTMLElement).closest("button")) return;
          toggle();
        }}
      >
        <span
          aria-hidden
          className="flex size-12 shrink-0 items-center justify-center rounded-full text-xl font-semibold"
          style={{ background: TONE_SOFT[dayInk], color: TONE_TEXT[dayInk] }}
        >
          {dayIndex}
        </span>
        <div className="min-w-0 flex-1">
          <h2
            id={`day-${workoutDayId}`}
            className="text-xl font-semibold tracking-tight"
          >
            {title}
          </h2>
          <p className="text-xs text-muted-foreground">{meta}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-expanded={open || expanded}
          aria-label={
            open || expanded
              ? t.collapse(title)
              : logged
                ? t.expand(title)
                : t.logDay
          }
          disabled={busy}
          onClick={toggle}
        >
          <ChevronDown
            className={cn(
              "transition-transform",
              (open || expanded) && "rotate-180",
            )}
          />
        </Button>
      </header>

      {!open && expanded && summary && (
        <div className="space-y-4 border-t border-dashed px-5 py-4">
          <div className="flex flex-wrap items-center justify-end gap-2">
            {headerExtra}
            <Button type="button" variant="outline" onClick={openForm}>
              <Pencil /> {t.editDay}
            </Button>
          </div>
          {summary}
        </div>
      )}

      {open && (
        <div className="space-y-6 border-t border-dashed p-5">
          <Step n={1} title={t.steps.duration}>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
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
                  <Flame className="size-4 text-tone-green-text" aria-hidden />
                  {t.burnPreview(totalKcal)}
                </p>
              )}
            </div>
          </Step>

          <Step n={2} title={t.steps.exercises} hint={t.steps.exercisesHint}>
            <ul className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
              {activeExercises.map((e, i) => (
                <ExerciseRow
                  key={e.id}
                  exerciseId={e.exerciseId}
                  name={e.name}
                  image={e.image}
                  hint={t.plannedReps(e.plannedReps)}
                  kcal={kcalParts?.[i] ?? null}
                  onRemove={() => removeExercise(e.id)}
                  onSwap={
                    extras.length < MAX_EXTRA_EXERCISES
                      ? () => setSwapFor(swapFor === e.id ? null : e.id)
                      : undefined
                  }
                  panel={
                    swapFor === e.id && (
                      <SwapPicker
                        workoutExerciseId={e.id}
                        name={e.name}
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
                    onChange={(next) =>
                      setSets((current) => ({ ...current, [e.id]: next }))
                    }
                  >
                    {t.setsOf(sets[e.id], e.plannedSets)}
                  </SetStepper>
                  <RepsInput
                    name={e.name}
                    value={reps[e.id]}
                    onChange={(value) => changeReps(e.id, value)}
                  />
                  {e.usesLoad && (
                    <>
                      <LoadInput
                        name={e.name}
                        value={loads[e.id] ?? ""}
                        onChange={(value) => changeLoad(e.id, value)}
                      />
                      <div className="basis-full">
                        <LoadHint
                          last={e.last}
                          suggestion={e.suggestion}
                          onApply={(kg) =>
                            changeLoad(e.id, kgFormat.format(kg))
                          }
                        />
                      </div>
                    </>
                  )}
                </ExerciseRow>
              ))}
              {extras.map((e, i) => (
                <ExerciseRow
                  key={e.exerciseId}
                  exerciseId={e.exerciseId}
                  name={e.name}
                  image={e.image}
                  tag={
                    e.swappedFrom ? t.swappedFrom(e.swappedFrom) : t.extraTag
                  }
                  kcal={kcalParts?.[activeExercises.length + i] ?? null}
                  onRemove={() =>
                    setExtras((current) =>
                      current.filter((x) => x.exerciseId !== e.exerciseId),
                    )
                  }
                >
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
                  {e.usesLoad && (
                    <LoadInput
                      name={e.name}
                      value={loads[e.exerciseId] ?? ""}
                      onChange={(value) => changeLoad(e.exerciseId, value)}
                    />
                  )}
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
                    onClick={() =>
                      setRemoved((current) =>
                        current.filter((id) => id !== e.id),
                      )
                    }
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
                    {
                      exerciseId: exercise.id,
                      name: exercise.name,
                      image: exercise.image,
                      completedSets: DEFAULT_EXTRA_SETS,
                      usesLoad: usesLoad(exercise.equipment),
                    },
                  ]);
                  changeReps(exercise.id, String(DEFAULT_EXTRA_REPS));
                  setSearching(false);
                }}
              />
            ) : (
              extras.length < MAX_EXTRA_EXERCISES && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSearching(true)}
                >
                  <Plus aria-hidden /> {t.addExercise}
                </Button>
              )
            )}
          </Step>

          <Step n={3} title={t.steps.extra}>
            {showActivity ? (
              <div className="rounded-lg space-y-3 border border-dashed bg-muted/50 p-4">
                <ActivityForm
                  date={date}
                  workoutDayId={workoutDayId}
                  weightKg={weightKg}
                />
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowActivity(true)}
              >
                <Plus aria-hidden /> {t.activitiesTitle}
              </Button>
            )}
          </Step>

          {/* Kaydet çubuğu formun altında sabit kalır; uzun listede yukarı kaydırmaya gerek yok */}
          <div className="rounded-lg sticky bottom-4 z-10 flex flex-wrap items-center gap-3 border bg-card p-4">
            <div className="min-w-0 flex-1 text-sm">
              {!anySets ? (
                <p className="text-muted-foreground">{t.noSets}</p>
              ) : !loadsValid ? (
                <p className="text-destructive">{t.loadInvalid}</p>
              ) : error ? (
                <p className="text-destructive">{t.error}</p>
              ) : (
                <p className="text-muted-foreground">
                  {t.saveSummary(
                    activeExercises.length + extras.length,
                    totalSetCount,
                  )}
                  {totalKcal !== null && ` · ${t.burnPreview(totalKcal)}`}
                </p>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => setOpen(false)}
            >
              {t.cancel}
            </Button>
            <Button
              type="button"
              disabled={
                busy || !durationValid || !anySets || !repsValid || !loadsValid
              }
              onClick={() => void save(durationMin)}
            >
              {t.save}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
