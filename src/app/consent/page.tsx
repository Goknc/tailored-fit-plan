import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasProfile, requireUser } from "@/lib/session";
import { hasCurrentConsents } from "@/server/consent";
import { AccountData } from "@/components/account-data";
import { SignOutButton } from "@/components/sign-out-button";
import { tr } from "@/i18n/tr";
import { ConsentForm } from "./consent-form";

export const metadata: Metadata = { title: tr.consent.title };

const t = tr.consent;

/** Onay metinleri güncellenince (CONSENT_VERSION) kullanıcı buraya yönlendirilir */
export default async function ConsentPage() {
  const user = await requireUser();
  if (!(await hasProfile(user.id))) redirect("/onboarding");
  if (await hasCurrentConsents(user.id)) redirect("/today");

  return (
    <main className="mx-auto max-w-md space-y-6 p-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <p className="text-sm text-muted-foreground">{t.intro}</p>
      </header>
      <ConsentForm />
      <p className="text-sm text-muted-foreground">{t.decline}</p>
      <AccountData />
      <SignOutButton />
    </main>
  );
}
