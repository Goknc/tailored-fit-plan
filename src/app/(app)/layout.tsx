import { requireOnboardedUser } from "@/lib/session";
import { AppSidebar } from "@/components/dashboard/app-sidebar";

/** Giriş yapmış kullanıcının paneli: risograph teması (kâğıt zemin), solda menü, geniş içerik alanı */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireOnboardedUser();
  return (
    <div className="riso min-h-svh bg-background text-foreground lg:pl-64">
      <AppSidebar user={{ name: user.name, email: user.email }} />
      <div className="mx-auto w-full max-w-[110rem] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</div>
    </div>
  );
}
