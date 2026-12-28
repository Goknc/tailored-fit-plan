import dynamic from "next/dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { APP_THEME, isMatrix, isRedpill, isRenaissance, isSuperhot, passive } from "@/lib/design";
import { tr } from "@/i18n/tr";

// Pasif tasarımların parçaları: kobalt açıkken pakete hiç girmez (src/lib/design.ts)
const CodeRain = dynamic(() => (process.env.APP_DESIGN === "cobalt" ? passive() : import("@/components/matrix/code-rain").then((m) => m.CodeRain)));
const Folds = dynamic(() => (process.env.APP_DESIGN === "cobalt" ? passive() : import("@/components/redpill/folds").then((m) => m.Folds)));
const Metal = dynamic(() => (process.env.APP_DESIGN === "cobalt" ? passive() : import("@/components/redpill/metal").then((m) => m.Metal)));
const Reach = dynamic(() => (process.env.APP_DESIGN === "cobalt" ? passive() : import("@/components/renaissance/reach").then((m) => m.Reach)));
const PolyScene = dynamic(() => (process.env.APP_DESIGN === "cobalt" ? passive() : import("@/components/superhot/poly-scene").then((m) => m.PolyScene)));

const t = tr.notFound;

export const metadata: Metadata = { title: t.title };

/** app-fonts burada kullanılmaz: kök sayfa olduğu için fontları bütün sayfalara ön yükletir */
export default function NotFound() {
  return (
    <div className={`${APP_THEME} relative isolate overflow-hidden bg-background text-foreground`}>
      {isRedpill && (
        <div aria-hidden className="absolute inset-0 -z-10">
          <Folds className="absolute inset-0 size-full" />
          <Metal className="absolute inset-0" />
          <div className="rp-veil-404 absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(var(--rp-shade)/0.85),rgb(var(--rp-shade)/0.25)_60%)]" />
        </div>
      )}
      {isRenaissance && (
        <div aria-hidden className="rn-lost rn-plaster absolute inset-0 -z-10">
          <Reach eager className="absolute inset-0" />
        </div>
      )}
      {isMatrix && <CodeRain rain={0.4} className="-z-10 [mask-image:radial-gradient(ellipse_at_center,transparent_18rem,black_34rem)]" />}
      {isSuperhot && <PolyScene scene="hero" wide={{ shift: [0, 0.4], zoom: 1.75 }} narrow={{ shift: [0, 0.4], zoom: 1.85 }} className="absolute inset-0 -z-10" />}
      <main className={`mx-auto flex min-h-[calc(100svh-49px)] max-w-md flex-col items-center gap-4 p-6 text-center ${isSuperhot || isRenaissance ? "justify-end pb-[9svh]" : "justify-center"}`}>
        <p className={isRenaissance ? "font-display text-9xl leading-none text-(--rn-lapis)" : isRedpill ? "font-hero text-9xl leading-none" : isSuperhot ? "font-hero text-7xl leading-none" : "text-6xl font-semibold text-primary"} aria-hidden>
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
