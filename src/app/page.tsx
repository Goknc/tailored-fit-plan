import dynamic from "next/dynamic";
import type { Metadata } from "next";
import { DarkLanding } from "@/components/landing-dark";
import { LandingHero } from "@/components/landing-hero";
import { LandingSections } from "@/components/landing-sections";
import { LandingFooter } from "@/components/landing-footer";
import { WarmServer } from "@/components/warm-server";
import { isMatrix, isRedpill, isRenaissance, isSuperhot, passive } from "@/lib/design";
import { tr } from "@/i18n/tr";

// Pasif tasarımların parçaları: kobalt açıkken pakete hiç girmez (src/lib/design.ts)
const MatrixLanding = dynamic(() => (process.env.APP_DESIGN === "cobalt" ? passive() : import("@/components/matrix/landing").then((m) => m.MatrixLanding)));
const RedpillLanding = dynamic(() => (process.env.APP_DESIGN === "cobalt" ? passive() : import("@/components/redpill/landing").then((m) => m.RedpillLanding)));
const RenaissanceLanding = dynamic(() => (process.env.APP_DESIGN === "cobalt" ? passive() : import("@/components/renaissance/landing").then((m) => m.RenaissanceLanding)));
const SuperhotLanding = dynamic(() => (process.env.APP_DESIGN === "cobalt" ? passive() : import("@/components/superhot/landing").then((m) => m.SuperhotLanding)));

/**
 * src/lib/design.ts "cobalt" iken gösterilen ana sayfa: "cobalt" (açık zemin, kobalt mavisi + turuncu) ya da önceki "dark"
 * (siyah zemin, zümrüt yeşili). Eski tasarıma dönmek için "dark" yazmak yeterli.
 */
const LANDING_DESIGN = "cobalt" as "cobalt" | "dark";

// Kobalt tasarımda butonların ana rengi (ör. Google ile giriş) uygulamadaki paletle aynı
const cobaltVars = {
  "--primary": "#0037b0",
  "--primary-foreground": "#ffffff",
  "--brand": "#0037b0",
  "--brand-foreground": "#ffffff",
  "--ring": "#1d4ed8",
} as React.CSSProperties;

// Dark Reader gibi eklentilerin sayfanın kendi renklerini (ör. noktalı zeminleri) bozmasını engeller
export const metadata: Metadata = {
  title: { absolute: tr.meta.homeTitle },
  alternates: { canonical: "/" },
  other: { "darkreader-lock": "true" },
};

/** Statik sayfa: giriş yapmış olanı src/proxy.ts panele yönlendirir */
export default function LandingPage() {
  if (isRenaissance) return <RenaissanceLanding />;
  if (isRedpill) return <RedpillLanding />;
  if (isSuperhot) return <SuperhotLanding />;
  if (isMatrix) return <MatrixLanding />;
  if (LANDING_DESIGN === "dark") return <DarkLanding />;

  return (
    <div className="bg-[#f8f9fc] text-[#191c22]" style={cobaltVars}>
      <main>
        <LandingHero />
        <LandingSections />
      </main>
      <LandingFooter />
      <WarmServer />
    </div>
  );
}
