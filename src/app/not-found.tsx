import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { tr } from "@/i18n/tr";

const t = tr.notFound;

export const metadata: Metadata = { title: t.title };

/** app-fonts burada kullanılmaz: kök sayfa olduğu için fontları bütün sayfalara ön yükletir */
export default function NotFound() {
  return (
    <div className="app-theme theme-landing theme-cobalt bg-background text-foreground">
      <main className="mx-auto flex min-h-[calc(100svh-49px)] max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-6xl font-semibold text-primary" aria-hidden>
          404
        </p>
        <h1 className="text-2xl font-semibold">{t.title}</h1>
        <p className="text-muted-foreground">{t.body}</p>
        <Link href="/" className={buttonVariants({ size: "lg" })}>
          {t.home}
        </Link>
      </main>
    </div>
  );
}
