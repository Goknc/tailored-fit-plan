import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";

/** Düz bağlantı: next/link sayfa açılırken ön yükleme yapıp kendiliğinden demo oturumu başlatırdı */
export function DemoLink({ className }: { className?: string }) {
  return (
    <a href="/demo" rel="nofollow" title={tr.demo.note} className={cn(buttonVariants({ variant: "outline" }), className)}>
      {tr.demo.open}
    </a>
  );
}
