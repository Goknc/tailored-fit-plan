import Link from "next/link";
import { requireOnboardedUser } from "@/lib/session";
import { SignOutButton } from "@/components/sign-out-button";
import { buttonVariants } from "@/components/ui/button";
import { tr } from "@/i18n/tr";

const t = tr.today;

export default async function TodayPage() {
  const user = await requireOnboardedUser();

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <h1 className="text-2xl font-bold">{t.title}</h1>
      <p>{t.greeting(user.name)}</p>
      <Link href="/log" className={buttonVariants()}>
        {t.logLink}
      </Link>
      <Link href="/workout" className={buttonVariants()}>
        {t.workoutLink}
      </Link>
      <Link href="/progress" className={buttonVariants({ variant: "outline" })}>
        {t.progressLink}
      </Link>
      <Link href="/program" className={buttonVariants({ variant: "outline" })}>
        {t.programLink}
      </Link>
      <Link href="/settings" className={buttonVariants({ variant: "outline" })}>
        {t.settingsLink}
      </Link>
      <SignOutButton />
    </main>
  );
}
