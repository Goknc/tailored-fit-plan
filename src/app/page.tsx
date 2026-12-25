import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { LandingHero } from "@/components/landing-hero";
import { LandingSections } from "@/components/landing-sections";
import { LandingFooter } from "@/components/landing-footer";
import { DarkLanding } from "@/components/landing-dark";
import { tr } from "@/i18n/tr";

/**
 * Ana sayfa tasarımı: "cobalt" (açık zemin, kobalt mavisi + turuncu) ya da önceki "dark"
 * (siyah zemin, zümrüt yeşili). Eski tasarıma dönmek için "dark" yazmak yeterli.
 */
const LANDING_DESIGN: "cobalt" | "dark" = "cobalt";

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

export default async function LandingPage() {
  const session = await getSession();
  if (session) redirect("/today");

  if (LANDING_DESIGN === "dark") return <DarkLanding />;

  return (
    <div className="bg-[#f8f9fc] text-[#191c22]" style={cobaltVars}>
      <main>
        <LandingHero />
        <LandingSections />
      </main>
      <LandingFooter />
    </div>
  );
}
