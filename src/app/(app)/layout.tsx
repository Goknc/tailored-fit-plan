import { requireOnboardedUser } from "@/lib/session";
import { AppSidebar } from "@/components/dashboard/app-sidebar";

/** Giriş yapmış kullanıcının paneli: koyu tema, solda menü, geniş içerik alanı */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireOnboardedUser();
  // Tema: "dark" (koyu yeşil, tasarim-v1) ya da "pop" (pop art denemesi)
  return (
    <div className="pop min-h-svh bg-background text-foreground lg:pl-64">
      <AppSidebar user={{ name: user.name, email: user.email }} />
      <div className="mx-auto w-full max-w-[110rem] px-4 py-6 sm:px-6 lg:px-10 lg:py-8">{children}</div>
    </div>
  );
}
