import { requireOnboardedUser } from "@/lib/session";
import { tr } from "@/i18n/tr";
import { AppSidebar } from "@/components/dashboard/app-sidebar";
import { todayIn } from "@/domain/date";
import { getWeeklyMeasurementStatus } from "@/server/measurements";
import { Toaster } from "@/components/toaster";
import { DemoBanner } from "@/components/demo-banner";
import { isDemoUser } from "@/domain/demo";
import { appFontVariables } from "@/components/app-fonts";

/** Giriş yapmış kullanıcının paneli: sade tema, solda menü, geniş içerik alanı */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireOnboardedUser();
  const { due } = await getWeeklyMeasurementStatus(user.id, todayIn());
  return (
    <div className={`app-theme theme-landing theme-cobalt ${appFontVariables} min-h-svh bg-background text-foreground lg:pl-64`}>
      <AppSidebar user={{ name: user.name, email: user.email }} badges={due ? { "/progress": tr.dashboard.measureReminder.badge } : {}} />
      {isDemoUser(user.id) && <DemoBanner />}
      <div className="w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8 2xl:px-12">{children}</div>
      <Toaster />
    </div>
  );
}
