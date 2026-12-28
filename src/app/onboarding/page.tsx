import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasProfile, requireUser } from "@/lib/session";
import { appFontVariables } from "@/components/app-fonts";
import { OnboardingForm } from "./onboarding-form";
import { tr } from "@/i18n/tr";
import { APP_THEME } from "@/lib/design";

export const metadata: Metadata = { title: tr.onboarding.title };

/** İlk kurulum: uygulamayla aynı kobalt tema, geniş iki sütunlu düzen */
export default async function OnboardingPage() {
  const user = await requireUser();
  if (await hasProfile(user.id)) redirect("/today");

  return (
    <div className={`${APP_THEME} ${appFontVariables} min-h-svh bg-background text-foreground`}>
      <OnboardingForm />
    </div>
  );
}
