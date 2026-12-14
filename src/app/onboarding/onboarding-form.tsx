"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type FieldPath, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import {
  BodyFields,
  DietFields,
  FieldError,
  GoalFields,
  TrainingFields,
} from "@/components/profile-fields";
import {
  onboardingSchema,
  type OnboardingValues,
  type ProfileValues,
} from "@/domain/profile/onboarding-schema";
import { tr } from "@/i18n/tr";

const t = tr.onboarding;
const e = tr.enums;

/** Her adımda "Devam"a basınca sadece o adımın alanları doğrulanır. */
const STEP_FIELDS: FieldPath<OnboardingValues>[][] = [
  ["kvkk", "disclaimer", "crossBorder"],
  ["sex", "age", "heightCm", "weightKg", "trackMeasurements"],
  ["goal", "pace", "activityLevel"],
  ["trainingEnv", "daysPerWeek", "experience", "splitType", "limitations"],
  ["mealsPerDay", "portionStyle", "dietPrefs", "excludedFoods"],
  [],
];
const LAST_STEP = STEP_FIELDS.length - 1;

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
      crossBorder: false,
      pace: "SLOW",
      splitType: "AUTO",
      dietPrefs: [],
      limitations: [],
      excludedFoods: "",
      mealsPerDay: 4,
      portionStyle: "VARIED",
    },
  });
  const { errors, isSubmitting } = form.formState;
  // Onboarding değerleri profil alanlarının üst kümesi; ortak bölümler profil tipiyle çalışır
  const profileForm = form as unknown as UseFormReturn<ProfileValues>;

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
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1 size-4" {...form.register("crossBorder")} />
            <span className="text-sm">{t.consent.crossBorder}</span>
          </label>
          <FieldError message={errors.crossBorder?.message} />
        </div>
      )}

      {step === 1 && <BodyFields form={profileForm} />}
      {step === 2 && <GoalFields form={profileForm} />}
      {step === 3 && <TrainingFields form={profileForm} />}
      {step === 4 && <DietFields form={profileForm} />}

      {step === 5 && (
        <div className="space-y-3 text-sm">
          <p className="text-muted-foreground">{t.summary.intro}</p>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
            <dt className="text-muted-foreground">{t.body.sex}</dt>
            <dd>{e.sex[values.sex]}</dd>
            <dt className="text-muted-foreground">{t.body.age}</dt>
            <dd>{values.age}</dd>
            <dt className="text-muted-foreground">{t.body.height}</dt>
            <dd>{values.heightCm}</dd>
            <dt className="text-muted-foreground">{t.body.weight}</dt>
            <dd>{values.weightKg}</dd>
            <dt className="text-muted-foreground">{t.goal.goal}</dt>
            <dd>
              {e.goal[values.goal]}
              {(values.goal === "LOSE" || values.goal === "GAIN") && ` · ${e.pace[values.pace]}`}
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
            <dt className="text-muted-foreground">{t.diet.mealsPerDay}</dt>
            <dd>{t.diet.mealsOption(values.mealsPerDay)}</dd>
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
