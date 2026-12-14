import { Notice, PageHeader } from "@/components/dashboard/ui";
import { AccountData } from "@/components/account-data";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { calculateBmi, canChooseWeightGain, canChooseWeightLoss } from "@/domain/profile/bmi";
import { ageOn, type ProfileValues } from "@/domain/profile/onboarding-schema";
import { tr } from "@/i18n/tr";
import { ProfileEditForm } from "./profile-edit-form";
import { ExcludedExercises } from "./excluded-exercises";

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
    { label: t.summary.bmi, value: bmi === null ? "—" : bmi.toFixed(1) },
    { label: t.summary.weight, value: weightKg === undefined ? "—" : `${weightKg.toFixed(1)} kg` },
    { label: t.summary.meals, value: tr.onboarding.diet.mealsOption(profile.mealsPerDay) },
    { label: t.summary.days, value: tr.onboarding.training.daysOption(String(profile.daysPerWeek)) },
  ];

  return (
    <main className="space-y-6">
      <PageHeader title={t.title} subtitle={t.intro} />
      {goalBlocked && (
        <Notice role="alert">{t.goalBlocked}</Notice>
      )}

      {/* Her şey alt alta, tam genişlikte: önce özet, sonra profil formu, en sonda liste ve hesap işlemleri */}
      <section className="rounded-xl border bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
          <div className="flex min-w-0 items-center gap-3 lg:w-72 lg:shrink-0">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-tone-green-soft text-xl font-semibold text-tone-green-text">
              {(user.name || user.email).charAt(0).toLocaleUpperCase("tr")}
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold tracking-tight">{user.name}</p>
              <p className="truncate text-sm text-muted-foreground">{user.email}</p>
            </div>
          </div>
          <dl className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
            {summary.map((row) => (
              <div key={row.label} className="rounded-lg bg-muted/60 p-3">
                <dt className="text-xs text-muted-foreground">{row.label}</dt>
                <dd className="mt-1 text-lg font-semibold tracking-tight tabular-nums">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <ProfileEditForm defaultValues={defaultValues} />

      <ExcludedExercises
        items={excluded.map((e) => ({
          exerciseId: e.exerciseId,
          name: e.exercise.nameTr ?? e.exercise.nameEn,
        }))}
      />
      <AccountData />
    </main>
  );
}
