"use client";

import { useEffect, useId } from "react";
import { MEALS_PER_DAY_OPTIONS, PORTION_STYLES } from "@/domain/nutrition/meal-plan";
import { Controller, useWatch, type UseFormReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MultiChoice, SingleChoice, type ChoiceOption } from "@/components/choice-group";
import {
  ACTIVITY_LEVELS,
  DAYS_PER_WEEK,
  DIET_PREFS,
  EXPERIENCES,
  GOALS,
  CLASSIC_LIMITATIONS,
  PACES,
  SEXES,
  SPLIT_TYPES,
  TRAINING_ENVS,
} from "@/domain/profile/enums";
import { calculateBmi, canChooseWeightGain, canChooseWeightLoss, goalLimit, OBESE_BMI, OVERWEIGHT_BMI } from "@/domain/profile/bmi";
import { SPLIT_DAYS, splitFitsDays, splitFitsEnv } from "@/domain/training/split";
import { SOFT_CONDITIONS, SOFT_STYLES, softStyle, type SoftCondition } from "@/domain/training/soft-exercises";
import { MAX_AGE, MIN_AGE, type ProfileValues } from "@/domain/profile/onboarding-schema";
import { tr } from "@/i18n/tr";
import { formatDecimal } from "@/domain/format";

// Onboarding sihirbazı ve profil düzenleme sayfası bu bölümleri ortak kullanır.

const t = tr.onboarding;
const e = tr.enums;

const PROGRAM_STYLES = ["CLASSIC", ...SOFT_STYLES] as const;
type ProgramStyle = (typeof PROGRAM_STYLES)[number];
type ClassicLimitation = (typeof CLASSIC_LIMITATIONS)[number];

type ProfileForm = UseFormReturn<ProfileValues>;

function toOptions<T extends string>(
  values: readonly T[],
  labels: Record<T, string>,
  hints?: Record<T, string>,
): ChoiceOption<T>[] {
  return values.map((value) => ({ value, label: labels[value], description: hints?.[value] }));
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p role="alert" className="text-sm text-destructive">{message}</p>;
}

function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  /** Tek girişli alanlarda girişin id'si; seçeneklerden oluşan alanlarda boş bırakılır */
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  const labelId = useId();
  return (
    // Alanlar arasında ince ayraç: ilk alan hariç her alanın üstünde çizgi
    // Ayarlar sayfasında (.settings-soft) etiket solda, kontroller sağda; onboarding'de alt alta
    <div className="space-y-3 border-t pt-5 first:border-t-0 first:pt-0 in-[.settings-soft]:xl:grid in-[.settings-soft]:xl:grid-cols-[13rem_minmax(0,1fr)] in-[.settings-soft]:xl:gap-8 in-[.settings-soft]:xl:space-y-0">
      <div className="space-y-1">
        <Label id={labelId} htmlFor={htmlFor} className="text-[0.9375rem] font-semibold">{label}</Label>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      <div className="min-w-0 space-y-3" {...(htmlFor ? {} : { role: "group", "aria-labelledby": labelId })}>
        {children}
        <FieldError message={error} />
      </div>
    </div>
  );
}

export function BodyFields({ form }: { form: ProfileForm }) {
  const { errors } = form.formState;
  return (
    <div className="space-y-5">
      <Field label={t.body.sex} error={errors.sex?.message}>
        <Controller
          control={form.control}
          name="sex"
          render={({ field }) => (
            <SingleChoice
              columns={2}
              options={toOptions(SEXES, e.sex)}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </Field>
      <Field htmlFor="profile-age" label={t.body.age} hint={t.body.ageHint(MIN_AGE, MAX_AGE)} error={errors.age?.message}>
        <Input
          type="number"
          inputMode="numeric"
          id="profile-age"
          aria-invalid={!!errors.age}
          min={MIN_AGE}
          max={MAX_AGE}
          className="max-w-32"
          {...form.register("age", { valueAsNumber: true })}
        />
      </Field>
      <div className="grid grid-cols-2 gap-4 border-t pt-5 in-[.settings-soft]:xl:block in-[.settings-soft]:xl:space-y-5 [&>*]:border-t-0 [&>*]:pt-0">
        <Field htmlFor="profile-height" label={t.body.height} error={errors.heightCm?.message}>
          <Input
            type="number"
            inputMode="numeric"
            className="max-w-32"
            id="profile-height"
            aria-invalid={!!errors.heightCm}
            {...form.register("heightCm", { valueAsNumber: true })}
          />
        </Field>
        <Field htmlFor="profile-weight" label={t.body.weight} error={errors.weightKg?.message}>
          <Input
            type="number"
            inputMode="decimal"
            step="0.1"
            className="max-w-32"
            id="profile-weight"
            aria-invalid={!!errors.weightKg}
            {...form.register("weightKg", { valueAsNumber: true })}
          />
        </Field>
      </div>
      <Field label={t.body.track} error={errors.trackMeasurements?.message}>
        <Controller
          control={form.control}
          name="trackMeasurements"
          render={({ field }) => (
            <SingleChoice
              columns={2}
              options={[
                { value: "yes", label: t.body.trackYes, description: t.body.trackYesHint },
                { value: "no", label: t.body.trackNo, description: t.body.trackNoHint },
              ]}
              value={field.value === undefined ? undefined : field.value ? "yes" : "no"}
              onChange={(v) => field.onChange(v === "yes")}
            />
          )}
        />
      </Field>
    </div>
  );
}

export function GoalFields({ form }: { form: ProfileForm }) {
  const { errors } = form.formState;
  const [goal, weightKg, heightCm] = useWatch({
    control: form.control,
    name: ["goal", "weightKg", "heightCm"],
  });

  // Boy veya kilo henüz girilmediyse seçeneği gizlemiyoruz; girildiyse VKİ'ye bakıyoruz
  const lossAllowed =
    !Number.isFinite(weightKg) ||
    !Number.isFinite(heightCm) ||
    canChooseWeightLoss(weightKg, heightCm);
  const bodyKnown = Number.isFinite(weightKg) && Number.isFinite(heightCm) && heightCm > 0;
  const gainAllowed = !bodyKnown || canChooseWeightGain(weightKg, heightCm);
  const bmi = bodyKnown ? calculateBmi(weightKg, heightCm) : 0;
  const limit = bodyKnown ? goalLimit(goal, weightKg, heightCm) : null;
  const muscleBand = bmi >= OBESE_BMI ? "OBESE" : bmi >= OVERWEIGHT_BMI ? "OVERWEIGHT" : "NORMAL";

  // "Kilo vermek" seçiliyken kilo/boy VKİ'yi sınırın altına düşürürse seçimi temizle.
  // resetField kullanılmaz: profil düzenlemede varsayılan değer zaten "LOSE" olabilir.
  useEffect(() => {
    if ((!lossAllowed && goal === "LOSE") || (!gainAllowed && goal === "GAIN")) {
      form.setValue("goal", undefined as unknown as ProfileValues["goal"]);
    }
  }, [lossAllowed, gainAllowed, goal, form]);

  return (
    <div className="space-y-5">
      <Field label={t.goal.goal} error={errors.goal?.message}>
        <Controller
          control={form.control}
          name="goal"
          render={({ field }) => (
            <SingleChoice
              options={toOptions(GOALS, e.goal, e.goalHint).filter(
                (o) => (o.value !== "LOSE" || lossAllowed) && (o.value !== "GAIN" || gainAllowed),
              )}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
        {!lossAllowed && <p className="text-xs text-muted-foreground">{t.goal.lossBlocked}</p>}
        {!gainAllowed && <p className="text-xs text-muted-foreground">{t.goal.gainBlocked}</p>}
        {limit?.status === "near" && (
          <p role="status" className="rounded-md bg-tone-amber-soft p-2.5 text-xs text-tone-amber-text">
            {tr.goalLimit[limit.goal].near(formatDecimal(limit.limitKg), formatDecimal(weightKg))}
          </p>
        )}
        {goal === "MUSCLE" && bodyKnown && (
          <p className="rounded-md bg-muted/50 p-2.5 text-xs text-muted-foreground">{t.goal.muscleNote[muscleBand]}</p>
        )}
      </Field>
      {(goal === "LOSE" || goal === "GAIN") && (
        <Field label={t.goal.pace} error={errors.pace?.message}>
          <Controller
            control={form.control}
            name="pace"
            render={({ field }) => (
              <SingleChoice
                options={toOptions(PACES, e.pace, goal === "LOSE" ? e.paceHint : e.gainPaceHint)}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </Field>
      )}
      <Field label={t.goal.activity} hint={t.goal.activityHint} error={errors.activityLevel?.message}>
        <Controller
          control={form.control}
          name="activityLevel"
          render={({ field }) => (
            <SingleChoice
              options={toOptions(ACTIVITY_LEVELS, e.activityLevel, e.activityLevelHint)}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </Field>
    </div>
  );
}

export function TrainingFields({ form }: { form: ProfileForm }) {
  const { errors } = form.formState;
  const [days, split, env] = useWatch({ control: form.control, name: ["daysPerWeek", "splitType", "trainingEnv"] });
  const limitations = useWatch({ control: form.control, name: "limitations" }) ?? [];
  const style = softStyle(limitations);

  /** Tarz değişince yalnızca yeni tarzda sorulan durumlar kalır; bel ve omuz bilgisi karşılığıyla taşınır */
  function chooseStyle(next: ProgramStyle) {
    const kept = limitations.map((l) => (next === "CLASSIC" ? (l === "LUMBAR_DISC" ? "BACK" : l) : l === "BACK" ? "LUMBAR_DISC" : l));
    const allowed: readonly string[] = next === "CLASSIC" ? CLASSIC_LIMITATIONS : SOFT_CONDITIONS;
    const conditions = kept.filter((l) => allowed.includes(l));
    form.setValue("limitations", next === "CLASSIC" ? conditions : [next, ...conditions], { shouldDirty: true });
    form.clearErrors("limitations");
    if (next === "CLASSIC") return;
    // Hafif programda sorulmayan zorunlu alanlar
    if (!env) form.setValue("trainingEnv", "BODYWEIGHT");
    if (!form.getValues("experience")) form.setValue("experience", "BEGINNER");
  }

  // Uyumsuz seçimde program oluşturulurken önerilen tipe geçilir; kullanıcı önceden bilsin
  const splitMismatch = split && split !== "AUTO" && days ? !splitFitsDays(split, days) : false;
  const envMismatch = split && env ? !splitFitsEnv(split, env) : false;
  const daysField = (
    <Field label={t.training.days} error={errors.daysPerWeek?.message}>
      <Controller
        control={form.control}
        name="daysPerWeek"
        render={({ field }) => (
          <SingleChoice
            columns={3}
            options={DAYS_PER_WEEK.map((d) => ({ value: d, label: t.training.daysOption(d) }))}
            value={field.value ? String(field.value) : undefined}
            onChange={(v) => field.onChange(Number(v))}
          />
        )}
      />
    </Field>
  );
  const styleField = (
    <Field label={t.training.style}>
      <SingleChoice
        options={toOptions(PROGRAM_STYLES, e.programStyle, e.programStyleHint)}
        value={style ?? "CLASSIC"}
        onChange={chooseStyle}
      />
    </Field>
  );

  if (style) {
    return (
      <div className="space-y-5">
        {styleField}
        <Field
          label={style === "SOFT_CARE" ? t.training.softConditions : t.training.softConditionsOptional}
          error={errors.limitations?.message}
        >
          <MultiChoice
            options={toOptions(SOFT_CONDITIONS, e.limitation as Record<SoftCondition, string>)}
            value={SOFT_CONDITIONS.filter((c) => limitations.includes(c))}
            onChange={(v) => form.setValue("limitations", [style, ...v], { shouldDirty: true, shouldValidate: true })}
          />
          <p className="text-xs text-muted-foreground">{t.training.softHint}</p>
        </Field>
        {daysField}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {styleField}
      <Field label={t.training.env} error={errors.trainingEnv?.message}>
        <Controller
          control={form.control}
          name="trainingEnv"
          render={({ field }) => (
            <SingleChoice
              options={toOptions(TRAINING_ENVS, e.trainingEnv, e.trainingEnvHint)}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </Field>
      {daysField}
      <Field label={t.training.experience} error={errors.experience?.message}>
        <Controller
          control={form.control}
          name="experience"
          render={({ field }) => (
            <SingleChoice
              columns={3}
              options={toOptions(EXPERIENCES, e.experience)}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </Field>
      <Field label={t.training.split} error={errors.splitType?.message}>
        <Controller
          control={form.control}
          name="splitType"
          render={({ field }) => (
            <SingleChoice
              columns={2}
              options={toOptions(SPLIT_TYPES, e.splitType)}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
        {envMismatch && split && split !== "AUTO" && (
          <p role="status" className="rounded-lg border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
            {t.training.splitEnvMismatch(e.splitType[split])}
          </p>
        )}
        {!envMismatch && splitMismatch && split && split !== "AUTO" && (
          <p role="status" className="rounded-lg border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
            {t.training.splitMismatch(e.splitType[split], days, SPLIT_DAYS[split].join(", "))}
          </p>
        )}
      </Field>
      <Field label={t.training.limitations} error={errors.limitations?.message}>
        <Controller
          control={form.control}
          name="limitations"
          render={({ field }) => (
            <MultiChoice
              columns={2}
              options={toOptions(CLASSIC_LIMITATIONS, e.limitation as Record<ClassicLimitation, string>)}
              value={(field.value ?? []).filter((l): l is ClassicLimitation => (CLASSIC_LIMITATIONS as readonly string[]).includes(l))}
              onChange={field.onChange}
            />
          )}
        />
        <p className="text-xs text-muted-foreground">{t.training.limitationsHint} {t.training.classicHint}</p>
      </Field>
    </div>
  );
}

export function DietFields({ form }: { form: ProfileForm }) {
  const { errors } = form.formState;
  return (
    <div className="space-y-5">
      <Field label={t.diet.mealsPerDay} error={errors.mealsPerDay?.message}>
        <Controller
          control={form.control}
          name="mealsPerDay"
          render={({ field }) => (
            <SingleChoice
              columns={3}
              options={MEALS_PER_DAY_OPTIONS.map((n) => ({ value: String(n), label: t.diet.mealsOption(n) }))}
              value={field.value ? String(field.value) : undefined}
              onChange={(v) => field.onChange(Number(v))}
            />
          )}
        />
        <p className="text-xs text-muted-foreground">{t.diet.mealsHint}</p>
      </Field>
      <Field label={t.diet.portionStyle} error={errors.portionStyle?.message}>
        <Controller
          control={form.control}
          name="portionStyle"
          render={({ field }) => (
            <SingleChoice
              columns={2}
              options={PORTION_STYLES.map((s) => ({ value: s, label: t.diet.portionOptions[s].label, description: t.diet.portionOptions[s].description }))}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </Field>
      <Field label={t.diet.prefs} error={errors.dietPrefs?.message}>
        <Controller
          control={form.control}
          name="dietPrefs"
          render={({ field }) => (
            <MultiChoice
              columns={2}
              options={toOptions(DIET_PREFS, e.dietPref)}
              value={field.value ?? []}
              onChange={field.onChange}
            />
          )}
        />
        <p className="text-xs text-muted-foreground">{t.diet.prefsHint}</p>
      </Field>
      <Field htmlFor="profile-excluded" label={t.diet.excluded} error={errors.excludedFoods?.message}>
        <Textarea id="profile-excluded" aria-invalid={!!errors.excludedFoods} placeholder={t.diet.excludedHint} {...form.register("excludedFoods")} />
      </Field>
    </div>
  );
}
