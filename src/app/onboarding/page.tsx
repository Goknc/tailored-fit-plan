import { redirect } from "next/navigation";
import { hasProfile, requireUser } from "@/lib/session";
import { SignOutButton } from "@/components/sign-out-button";

export default async function OnboardingPage() {
  const user = await requireUser();
  if (await hasProfile(user.id)) redirect("/today");

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <h1 className="text-2xl font-bold">Hoş geldin, {user.name}</h1>
      <p>Onboarding formu buraya gelecek.</p>
      <SignOutButton />
    </main>
  );
}