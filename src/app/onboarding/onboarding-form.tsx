"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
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
  PACES,
  SEXES,
  SPLIT_TYPES,
  TRAINING_ENVS,
} from "@/domain/profile/enums";
import { canChooseWeightLoss } from "@/domain/profile/bmi";
import { onboardingSchema, type OnboardingValues } from "@/domain/profile/onboarding-schema";
import { tr } from "@/i18n/tr";

const t = tr.onboarding;
const e = tr.enums;

/** Her adımda "Devam"a basınca sadece o adımın alanları doğrulanır. */
const STEP_FIELDS: FieldPath<OnboardingValues>[][] = [
  ["kvkk", "disclaimer"],
  ["sex", "birthDate", "heightCm", "weightKg"],
  ["goal", "pace", "activityLevel"],
  ["trainingEnv", "daysPerWeek", "experience", "splitType"],
  ["dietPrefs", "excludedFoods"],
  [],
];
const LAST_STEP = STEP_FIELDS.length - 1;

function toOptions<T extends string>(
  values: readonly T[],
  labels: Record<T, string>,
  hints?: Record<T, string>,
): ChoiceOption<T>[] {
  return values.map((value) => ({ value, label: labels[value], description: hints?.[value] }));
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-red-600">{message}</p>;
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
      <FieldError message={error} />
    </div>
  );
}

export function OnboardingForm() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<OnboardingValues>({
    resolver: zodResolver(onboardingSchema),
    mode: "onTouched",
    defaultValues: {
      kvkk: false,
      disclaimer: false,
      pace: "SLOW",
      splitType: "AUTO",
      dietPrefs: [],
      excludedFoods: "",
    },
  });
  const { errors, isSubmitting } = form.formState;
  const goal = form.watch("goal");
  const weightKg = form.watch("weightKg");
  const heightCm = form.watch("heightCm");

  // Boy veya kilo henüz girilmediyse seçeneği gizlemiyoruz; girildiyse VKİ'ye bakıyoruz
  const lossAllowed =
    !Number.isFinite(weightKg) ||
    !Number.isFinite(heightCm) ||
    canChooseWeightLoss(weightKg, heightCm);

  // "Kilo vermek" seçilip sonra geri dönülerek kilo/boy değiştirilirse seçimi temizle
  useEffect(() => {
    if (!lossAllowed && goal === "LOSE") form.resetField("goal");
  }, [lossAllowed, goal, form]);

  async function next() {
    const valid = await form.trigger(STEP_FIELDS[step]);
    if (valid) setStep((s) => s + 1);
  }

  const submit = form.handleSubmit(async (values) => {
    setServerError(null);
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    // 409: profil zaten var (ör. başka sekmede tamamlanmış) → yine içeri al
    if (res.ok || res.status === 409) {
      router.replace("/program");
      router.refresh();
      return;
    }
    setServerError(t.submitError);
  });

  function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    // Ara adımlarda Enter'a basılınca formu göndermek yerine bir sonraki adıma geç
    if (step < LAST_STEP) {
      event.preventDefault();
      void next();
      return;
    }
    void submit(event);
  }

  const values = form.getValues();

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6" noValidate>
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          {step + 1} / {STEP_FIELDS.length} · {t.steps[step]}
        </p>
        <div className="h-2 rounded-full bg-muted">
          <div
            className="h-2 rounded-full bg-primary transition-all"
            style={{ width: `${((step + 1) / STEP_FIELDS.length) * 100}%` }}
          />
        </div>
      </div>

      {step === 0 && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">{t.consent.intro}</p>
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1 size-4" {...form.register("kvkk")} />
            <span className="text-sm">
              {t.consent.kvkk}{" "}
              <a href="/privacy" target="_blank" className="underline">
                {t.consent.readMore}
              </a>
            </span>
          </label>
          <FieldError message={errors.kvkk?.message} />
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1 size-4" {...form.register("disclaimer")} />
            <span className="text-sm">{t.consent.disclaimer}</span>
          </label>
          <FieldError message={errors.disclaimer?.message} />
        </div>
      )}

      {step === 1 && (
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
          <Field label={t.body.birthDate} error={errors.birthDate?.message}>
            <Input type="date" {...form.register("birthDate")} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label={t.body.height} error={errors.heightCm?.message}>
              <Input
                type="number"
                inputMode="numeric"
                {...form.register("heightCm", { valueAsNumber: true })}
              />
            </Field>
            <Field label={t.body.weight} error={errors.weightKg?.message}>
              <Input
                type="number"
                inputMode="decimal"
                step="0.1"
                {...form.register("weightKg", { valueAsNumber: true })}
              />
            </Field>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-5">
          <Field label={t.goal.goal} error={errors.goal?.message}>
            <Controller
              control={form.control}
              name="goal"
              render={({ field }) => (
                <SingleChoice
                  options={toOptions(GOALS, e.goal).filter(
                    (o) => o.value !== "LOSE" || lossAllowed,
                  )}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            {!lossAllowed && (
              <p className="text-xs text-muted-foreground">{t.goal.lossBlocked}</p>
            )}
          </Field>
          {goal && goal !== "MAINTAIN" && (
            <Field label={t.goal.pace} error={errors.pace?.message}>
              <Controller
                control={form.control}
                name="pace"
                render={({ field }) => (
                  <SingleChoice
                    options={toOptions(PACES, e.pace, goal === "LOSE" ? e.paceHint : undefined)}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </Field>
          )}
          <Field label={t.goal.activity} error={errors.activityLevel?.message}>
            <Controller
              control={form.control}
              name="activityLevel"
              render={({ field }) => (
                <SingleChoice
                  options={toOptions(ACTIVITY_LEVELS, e.activityLevel)}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </Field>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-5">
          <Field label={t.training.env} error={errors.trainingEnv?.message}>
            <Controller
              control={form.control}
              name="trainingEnv"
              render={({ field }) => (
                <SingleChoice
                  options={toOptions(TRAINING_ENVS, e.trainingEnv)}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </Field>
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
          </Field>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-5">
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
          <Field label={t.diet.excluded} error={errors.excludedFoods?.message}>
            <Textarea placeholder={t.diet.excludedHint} {...form.register("excludedFoods")} />
          </Field>
        </div>
      )}

      {step === 5 && (
        <div className="space-y-3 text-sm">
          <p className="text-muted-foreground">{t.summary.intro}</p>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
            <dt className="text-muted-foreground">{t.body.sex}</dt>
            <dd>{e.sex[values.sex]}</dd>
            <dt className="text-muted-foreground">{t.body.birthDate}</dt>
            <dd>{values.birthDate}</dd>
            <dt className="text-muted-foreground">{t.body.height}</dt>
            <dd>{values.heightCm}</dd>
            <dt className="text-muted-foreground">{t.body.weight}</dt>
            <dd>{values.weightKg}</dd>
            <dt className="text-muted-foreground">{t.goal.goal}</dt>
            <dd>
              {e.goal[values.goal]}
              {values.goal !== "MAINTAIN" && ` · ${e.pace[values.pace]}`}
            </dd>
            <dt className="text-muted-foreground">{t.goal.activity}</dt>
            <dd>{e.activityLevel[values.activityLevel]}</dd>
            <dt className="text-muted-foreground">{t.training.env}</dt>
            <dd>{e.trainingEnv[values.trainingEnv]}</dd>
            <dt className="text-muted-foreground">{t.training.days}</dt>
            <dd>{t.training.daysOption(String(values.daysPerWeek))}</dd>
            <dt className="text-muted-foreground">{t.training.experience}</dt>
            <dd>{e.experience[values.experience]}</dd>
            <dt className="text-muted-foreground">{t.training.split}</dt>
            <dd>{e.splitType[values.splitType]}</dd>
            <dt className="text-muted-foreground">{t.diet.prefs}</dt>
            <dd>
              {values.dietPrefs.length
                ? values.dietPrefs.map((p) => e.dietPref[p]).join(", ")
                : t.summary.none}
            </dd>
            <dt className="text-muted-foreground">{t.diet.excluded}</dt>
            <dd>{values.excludedFoods || t.summary.none}</dd>
          </dl>
          {errors.goal?.message && <FieldError message={errors.goal.message} />}
          {serverError && <FieldError message={serverError} />}
        </div>
      )}

      <div className="flex gap-3">
        {step > 0 && (
          <Button type="button" variant="outline" onClick={() => setStep((s) => s - 1)}>
            {t.back}
          </Button>
        )}
        {step < LAST_STEP ? (
          <Button type="button" className="flex-1" onClick={() => void next()}>
            {t.next}
          </Button>
        ) : (
          <Button type="submit" className="flex-1" disabled={isSubmitting}>
            {isSubmitting ? t.submitting : t.submit}
          </Button>
        )}
      </div>
    </form>
  );
}
