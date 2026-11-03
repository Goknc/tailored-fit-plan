import { requireOnboardedUser } from "@/lib/session";
import { AppNav } from "@/components/app-nav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireOnboardedUser();
  return (
    <>
      {/* Alt menü sabit; içerik altında kalmasın */}
      <div className="pb-20">{children}</div>
      <AppNav />
    </>
  );
}