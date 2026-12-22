import { Notice } from "@/components/dashboard/ui";
import { getGoalLimit } from "@/server/goal-limit";
import { tr } from "@/i18n/tr";
import { SwitchGoalButton } from "./switch-goal-button";

const t = tr.goalLimit;

/** Kilo hedefi VKİ sınırına yaklaşınca uyarır; sınır geçilince hedefi değiştirmeyi önerir */
export async function GoalLimitNotice({ userId }: { userId: string }) {
  const limit = await getGoalLimit(userId);
  if (!limit) return null;
  const texts = t[limit.goal];
  if (limit.status === "near") return <Notice role="status">{texts.near(limit.limitKg.toFixed(1), limit.weightKg.toFixed(1))}</Notice>;
  return (
    <Notice role="alert" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p>{texts.crossed(limit.limitKg.toFixed(1), limit.weightKg.toFixed(1))}</p>
      <SwitchGoalButton label={texts.action} />
    </Notice>
  );
}
