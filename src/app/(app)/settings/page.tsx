import { SignOutButton } from "@/components/sign-out-button";
import { AccountData } from "@/components/account-data";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { canChooseWeightLoss } from "@/domain/profile/bmi";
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
    dietPrefs: profile.dietPrefs,
    excludedFoods: profile.excludedFoods.join(", "),
    mealsPerDay: profile.mealsPerDay,
  };

  return (
    <main className="max-w-4xl space-y-5">
      <header className="space-y-1">
        <h1 className="font-hero text-2xl font-semibold tracking-tight sm:text-3xl">{t.title}</h1>
        <p className="text-sm text-muted-foreground">{t.intro}</p>
      </header>
      {goalBlocked && (
        <p role="alert" className="rounded-lg bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-200">
          {t.goalBlocked}
        </p>
      )}
      <ProfileEditForm defaultValues={defaultValues} />
      <ExcludedExercises
        items={excluded.map((e) => ({
          exerciseId: e.exerciseId,
          name: e.exercise.nameTr ?? e.exercise.nameEn,
        }))}
      />
      <AccountData />
      <SignOutButton />
    </main>
  );
}
