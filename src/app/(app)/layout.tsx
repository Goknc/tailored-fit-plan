import dynamic from "next/dynamic";
import { requireOnboardedUser } from "@/lib/session";
import { tr } from "@/i18n/tr";
import { AppSidebar } from "@/components/dashboard/app-sidebar";
import { todayIn } from "@/domain/date";
import { getWeeklyMeasurementStatus } from "@/server/measurements";
import { Toaster } from "@/components/toaster";
import { DemoBanner } from "@/components/demo-banner";
import { isDemoUser } from "@/domain/demo";
import { appFontVariables } from "@/components/app-fonts";
import { APP_THEME, isRedpill, isRenaissance, isSuperhot, passive } from "@/lib/design";

// Pasif tasarımların parçaları: kobalt açıkken pakete hiç girmez (src/lib/design.ts)
const Folds = dynamic(() => (process.env.APP_DESIGN === "cobalt" ? passive() : import("@/components/redpill/folds").then((m) => m.Folds)));
const Metal = dynamic(() => (process.env.APP_DESIGN === "cobalt" ? passive() : import("@/components/redpill/metal").then((m) => m.Metal)));
const PageArt = dynamic(() => (process.env.APP_DESIGN === "cobalt" ? passive() : import("@/components/renaissance/page-art").then((m) => m.PageArt)));
const ShardBurst = dynamic(() => (process.env.APP_DESIGN === "cobalt" ? passive() : import("@/components/superhot/shard-burst").then((m) => m.ShardBurst)));

/** Giriş yapmış kullanıcının paneli: sade tema, solda menü, geniş içerik alanı */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireOnboardedUser();
  const { due } = await getWeeklyMeasurementStatus(user.id, todayIn());
  return (
    <div className={`${APP_THEME} ${appFontVariables} mx-app min-h-svh bg-background text-foreground lg:pl-64`}>
      {isRedpill && (
        <div aria-hidden className="fixed inset-0 -z-10 h-lvh">
          <Folds tone="deep" className="absolute inset-0 size-full" />
          <Metal code={0.4} idleFps={15} wideOnly className="absolute inset-0" />
          <div className="rp-veil-app absolute inset-0 bg-[linear-gradient(to_bottom,rgb(var(--rp-shade)/0.6),rgb(var(--rp-shade)/0.42)_22rem)]" />
        </div>
      )}
      {isRenaissance && <PageArt />}
      <AppSidebar user={{ name: user.name, email: user.email }} badges={due ? { "/progress": tr.dashboard.measureReminder.badge } : {}} />
      {isDemoUser(user.id) && <DemoBanner />}
      <div className="w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8 2xl:px-12">{children}</div>
      <Toaster />
      {isSuperhot && <ShardBurst />}
    </div>
  );
}
