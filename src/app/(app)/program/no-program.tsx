import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader, Panel } from "@/components/dashboard/ui";
import { tr } from "@/i18n/tr";

/** Aktif program yokken diyet ve antrenman sayfalarında gösterilir */
export function NoProgram({ title }: { title: string }) {
  return (
    <main className="space-y-6">
      <PageHeader title={title} />
      <Panel>
        <p className="text-sm text-muted-foreground">{tr.program.empty}</p>
        <Link href="/program" className={`${buttonVariants()} mt-4`}>
          {tr.dashboard.createProgram}
        </Link>
      </Panel>
    </main>
  );
}
