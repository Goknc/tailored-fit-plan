import { requireOnboardedUser } from "@/lib/session";
import { SignOutButton } from "@/components/sign-out-button";

export default async function TodayPage() {
  const user = await requireOnboardedUser();

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <h1 className="text-2xl font-bold">Bugün</h1>
      <p>Merhaba {user.name}, ana sayfa yakında burada.</p>
      <SignOutButton />
    </main>
  );
}