import type { Metadata } from "next";
import { Notice, PageHeader } from "@/components/dashboard/ui";
import { AccountData } from "@/components/account-data";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { calculateBmi, canChooseWeightGain, canChooseWeightLoss } from "@/domain/profile/bmi";
import { ageOn, type ProfileValues } from "@/domain/profile/onboarding-schema";
import { tr } from "@/i18n/tr";
import { ProfileEditForm } from "./profile-edit-form";
import { SectionNav } from "./section-nav";
import { ExcludedExercises } from "./excluded-exercises";
import { formatDecimal } from "@/domain/format";

export const metadata: Metadata = { title: tr.nav.profile };

const t = tr.settings;

export default async function SettingsPage() {
  const user = await requireOnboardedUser();

  const [profile, weight, excluded] = await Promise.all([
    prisma.profile.findUniqueOrThrow({ where: { userId: user.id } }),
    prisma.weightEntry.findFirst({ where: { userId: user.id }, orderBy: { date: "desc" } }),
    prisma.excludedExercise.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: { exercise: { select: { nameEn: true, nameTr: true } } },
    }),
  ]);
  const weightKg = weight ? Number(weight.weightKg) : undefined;
  // VKİ kuralından önce kaydedilmiş "kilo vermek" hedefi forma gelmez; kullanıcı yeniden seçer
  const goalBlocked =
    weightKg !== undefined &&
    ((profile.goal === "LOSE" && !canChooseWeightLoss(weightKg, profile.heightCm)) ||
      (profile.goal === "GAIN" && !canChooseWeightGain(weightKg, profile.heightCm)));

  const defaultValues: Partial<ProfileValues> = {
    sex: profile.sex,
    age: ageOn(profile.birthDate.toISOString().slice(0, 10)),
    heightCm: profile.heightCm,
    weightKg,
    goal: goalBlocked ? undefined : profile.goal,
    pace: profile.pace,
    activityLevel: profile.activityLevel,
    trainingEnv: profile.trainingEnv,
    daysPerWeek: profile.daysPerWeek,
    experience: profile.experience,
    splitType: profile.splitType,
    limitations: profile.limitations as ProfileValues["limitations"],
    dietPrefs: profile.dietPrefs,
    excludedFoods: profile.excludedFoods.join(", "),
    mealsPerDay: profile.mealsPerDay,
    portionStyle: profile.portionStyle,
    trackMeasurements: profile.trackMeasurements,
  };

  const bmi = weightKg !== undefined ? calculateBmi(weightKg, profile.heightCm) : null;
  const summary = [
    { label: t.summary.bmi, value: bmi === null ? "—" : formatDecimal(bmi) },
    { label: t.summary.weight, value: weightKg === undefined ? "—" : `${formatDecimal(weightKg)} kg` },
    { label: t.summary.meals, value: tr.onboarding.diet.mealsOption(profile.mealsPerDay) },
    { label: t.summary.days, value: tr.onboarding.training.daysOption(String(profile.daysPerWeek)) },
  ];

  return (
    <main className="settings-soft space-y-8">
      <PageHeader title={t.title} subtitle={t.intro} />
      {goalBlocked && (
        <Notice role="alert">{t.goalBlocked}</Notice>
      )}

      {/* Kimlik ve özet: tek yumuşak şerit */}
      <section className="flex flex-col gap-6 rounded-2xl border bg-linear-to-r from-accent to-card p-5 sm:p-7 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-xl font-semibold text-primary-foreground">
            {(user.name || user.email).charAt(0).toLocaleUpperCase("tr")}
          </span>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold tracking-tight">{user.name}</p>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4 xl:gap-x-12">
          {summary.map((row) => (
            <div key={row.label}>
              <dt className="text-xs text-muted-foreground">{row.label}</dt>
              <dd className="stat-value mt-1 text-xl">{row.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
        <SectionNav />
        <div className="min-w-0 space-y-6">
          <ProfileEditForm defaultValues={defaultValues} />
          <ExcludedExercises
            items={excluded.map((e) => ({
              exerciseId: e.exerciseId,
              name: e.exercise.nameTr ?? e.exercise.nameEn,
            }))}
          />
          <AccountData />
        </div>
      </div>
    </main>
  );
}
