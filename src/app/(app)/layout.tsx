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
      <AppNav />
      {children}
    </>
  );
}