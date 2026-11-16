import { PageHeader } from "@/components/dashboard/ui";
import { AccountData } from "@/components/account-data";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { calculateBmi, canChooseWeightLoss } from "@/domain/profile/bmi";
import type { ProfileValues } from "@/domain/profile/onboarding-schema";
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
    profile.goal === "LOSE" &&
    weightKg !== undefined &&
    !canChooseWeightLoss(weightKg, profile.heightCm);

  const defaultValues: Partial<ProfileValues> = {
    sex: profile.sex,
    birthDate: profile.birthDate.toISOString().slice(0, 10),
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
        <p role="alert" className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          {t.goalBlocked}
        </p>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <ProfileEditForm defaultValues={defaultValues} />

        <aside className="space-y-5 xl:sticky xl:top-6">
          <section className="rounded-2xl border bg-card p-5">
            <div className="flex items-center gap-3">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/15 font-hero text-lg font-semibold text-primary">
                {(user.name || user.email).charAt(0).toLocaleUpperCase("tr")}
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold">{user.name}</p>
                <p className="truncate text-sm text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-3">
              {summary.map((row) => (
                <div key={row.label} className="rounded-xl border bg-background/40 p-3">
                  <dt className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{row.label}</dt>
                  <dd className="mt-1 font-hero font-semibold tabular-nums">{row.value}</dd>
                </div>
              ))}
            </dl>
          </section>
          <ExcludedExercises
            items={excluded.map((e) => ({
              exerciseId: e.exerciseId,
              name: e.exercise.nameTr ?? e.exercise.nameEn,
            }))}
          />
          <AccountData />
        </aside>
      </div>
    </main>
  );
}
