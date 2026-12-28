"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type FieldPath, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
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
import { softStyle } from "@/domain/training/soft-exercises";
import { isMatrix, isRedpill, isSuperhot, passive } from "@/lib/design";
import { tr } from "@/i18n/tr";

// Pasif tasarımların parçaları: kobalt açıkken pakete hiç girmez (src/lib/design.ts)
const CodeRain = dynamic(() => (process.env.APP_DESIGN === "cobalt" ? passive() : import("@/components/matrix/code-rain").then((m) => m.CodeRain)));
const Folds = dynamic(() => (process.env.APP_DESIGN === "cobalt" ? passive() : import("@/components/redpill/folds").then((m) => m.Folds)));
const Metal = dynamic(() => (process.env.APP_DESIGN === "cobalt" ? passive() : import("@/components/redpill/metal").then((m) => m.Metal)));
const Facets = dynamic(() => (process.env.APP_DESIGN === "cobalt" ? passive() : import("@/components/superhot/facets").then((m) => m.Facets)));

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
  const style = softStyle(values.limitations);
  const conditions = values.limitations.filter((l) => l !== style);

  const progress = ((step + 1) / STEP_FIELDS.length) * 100;
  const consentLabel = "flex cursor-pointer items-start gap-3 rounded-lg border bg-card p-4 transition-colors hover:border-primary/60 has-[:checked]:border-primary has-[:checked]:bg-accent";
  const summary: [string, string][] = [
    [t.body.sex, e.sex[values.sex]],
    [t.body.age, String(values.age ?? "")],
    [t.body.height, values.heightCm ? `${values.heightCm} cm` : ""],
    [t.body.weight, values.weightKg ? `${values.weightKg.toLocaleString("tr-TR")} kg` : ""],
    [t.goal.goal, `${e.goal[values.goal] ?? ""}${values.goal === "LOSE" || values.goal === "GAIN" ? ` · ${e.pace[values.pace]}` : ""}`],
    [t.goal.activity, e.activityLevel[values.activityLevel]],
    [t.training.style, e.programStyle[style ?? "CLASSIC"]],
    [t.training.days, t.training.daysOption(String(values.daysPerWeek))],
    ...(style
      ? []
      : ([
          [t.training.env, e.trainingEnv[values.trainingEnv]],
          [t.training.experience, e.experience[values.experience]],
          [t.training.split, e.splitType[values.splitType]],
        ] as [string, string][])),
    [t.summary.conditions, conditions.length ? conditions.map((l) => e.limitation[l]).join(", ") : t.summary.none],
    [t.diet.mealsPerDay, t.diet.mealsOption(values.mealsPerDay)],
    [t.diet.prefs, values.dietPrefs.length ? values.dietPrefs.map((p) => e.dietPref[p]).join(", ") : t.summary.none],
    [t.diet.excluded, values.excludedFoods || t.summary.none],
  ];

  return (
    <div className="grid min-h-svh lg:grid-cols-[22rem_minmax(0,1fr)] xl:grid-cols-[26rem_minmax(0,1fr)]">
      {/* Sol panel: marka ve adım listesi (masaüstü) */}
      <aside data-brand-panel className="relative isolate hidden flex-col justify-between overflow-hidden bg-primary px-10 py-12 text-primary-foreground lg:flex">
        {isRedpill && (
          <div aria-hidden className="absolute inset-0 -z-10">
            <Folds className="absolute inset-0 size-full" />
            <Metal code={0.6} wideOnly className="absolute inset-0" />
            <div className="rp-veil-app absolute inset-0 bg-[rgb(var(--rp-shade)/0.55)]" />
          </div>
        )}
        {isSuperhot && <Facets className="absolute inset-0 -z-10 size-full" />}
        {isMatrix && <CodeRain rain={0.32} className="-z-10 opacity-45" />}
        <div>
          <span className="font-script text-4xl">TailoredFit</span>
          <h1 className="mt-12 text-4xl leading-tight font-bold text-white">{t.title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-white/75">{t.intro}</p>
          <ol className="mt-10 space-y-1">
            {t.steps.map((label, i) => (
              <li
                key={label}
                data-step={i < step ? "done" : i === step ? "current" : "next"}
                className={`flex items-center gap-4 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                  i === step ? "bg-white/15 font-semibold text-white" : i < step ? "text-white/85" : "text-white/50"
                }`}
              >
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-full font-mono text-xs ${
                    i < step ? "bg-white text-primary" : i === step ? "bg-[#dce1ff] text-primary" : "border border-white/30"
                  }`}
                >
                  {i < step ? <Check className="size-4" aria-hidden /> : String(i + 1).padStart(2, "0")}
                </span>
                {label}
              </li>
            ))}
          </ol>
        </div>
        <p className="text-xs leading-relaxed text-white/60">{t.footnote}</p>
      </aside>

      {/* Sağ: form */}
      <main className="flex flex-col px-4 py-6 sm:px-8 sm:py-10 lg:px-12 lg:py-12 xl:px-20">
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col">
          <span className="font-script text-3xl text-primary lg:hidden">TailoredFit</span>
          <div className="mt-6 space-y-3 lg:mt-0">
            <p className="font-mono text-xs font-bold tracking-[0.2em] text-primary">
              {String(step + 1).padStart(2, "0")} / {String(STEP_FIELDS.length).padStart(2, "0")}
            </p>
            <h2 className="text-3xl font-bold sm:text-4xl">{t.steps[step]}</h2>
            <div className="h-1.5 rounded-full bg-muted">
              <div className="h-1.5 rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <form onSubmit={handleFormSubmit} className="mt-8 flex flex-1 flex-col gap-8" noValidate>
            <div className="rounded-xl border bg-card p-5 shadow-sm sm:p-8">
              {step === 0 && (
                <div className="space-y-4">
                  <p className="text-sm leading-relaxed text-muted-foreground">{t.consent.intro}</p>
                  <label className={consentLabel}>
                    <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-primary" {...form.register("kvkk")} />
                    <span className="text-sm leading-relaxed">
                      {t.consent.kvkk}{" "}
                      <a href="/privacy" target="_blank" className="font-medium text-primary underline">
                        {t.consent.readMore}
                      </a>
                    </span>
                  </label>
                  <FieldError message={errors.kvkk?.message} />
                  <label className={consentLabel}>
                    <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-primary" {...form.register("disclaimer")} />
                    <span className="text-sm leading-relaxed">{t.consent.disclaimer}</span>
                  </label>
                  <FieldError message={errors.disclaimer?.message} />
                  <label className={consentLabel}>
                    <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-primary" {...form.register("crossBorder")} />
                    <span className="text-sm leading-relaxed">{t.consent.crossBorder}</span>
                  </label>
                  <FieldError message={errors.crossBorder?.message} />
                </div>
              )}

              {step === 1 && <BodyFields form={profileForm} />}
              {step === 2 && <GoalFields form={profileForm} />}
              {step === 3 && <TrainingFields form={profileForm} />}
              {step === 4 && <DietFields form={profileForm} />}

              {step === 5 && (
                <div className="space-y-5">
                  <p className="text-sm text-muted-foreground">{t.summary.intro}</p>
                  <dl className="grid gap-3 sm:grid-cols-2">
                    {summary.map(([label, value]) => (
                      <div key={label} className="rounded-lg border bg-background px-4 py-3">
                        <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</dt>
                        <dd className="mt-1 font-semibold">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  {errors.goal?.message && <FieldError message={errors.goal.message} />}
                  {serverError && <FieldError message={serverError} />}
                </div>
              )}
            </div>

            <div className="sticky bottom-0 -mx-4 mt-auto flex gap-3 border-t bg-background/95 px-4 py-4 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
              {step > 0 && (
                <Button type="button" variant="outline" size="lg" className="h-12 px-6" onClick={() => setStep((s) => s - 1)}>
                  <ArrowLeft className="size-4" aria-hidden />
                  {t.back}
                </Button>
              )}
              {step < LAST_STEP ? (
                // Ayrı key: aynı düğme tıklama sırasında "submit"e dönüşürse özet görülmeden form gönderilir
                <Button key="next" type="button" size="lg" className="h-12 flex-1 text-base" onClick={() => void next()}>
                  {t.next}
                  <ArrowRight className="size-4" aria-hidden />
                </Button>
              ) : (
                <Button key="submit" type="submit" size="lg" className="h-12 flex-1 text-base" disabled={isSubmitting}>
                  {isSubmitting ? t.submitting : t.submit}
                </Button>
              )}
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
