import { redirect } from "next/navigation";
import { hasProfile, requireUser } from "@/lib/session";
import { OnboardingForm } from "./onboarding-form";
import { tr } from "@/i18n/tr";

export default async function OnboardingPage() {
  const user = await requireUser();
  if (await hasProfile(user.id)) redirect("/today");

  return (
    <main className="mx-auto max-w-md space-y-6 p-6">
      <h1 className="text-2xl font-bold">{tr.onboarding.title}</h1>
      <OnboardingForm />
    </main>
  );
}