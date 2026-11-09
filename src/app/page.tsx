import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { LandingHero } from "@/components/landing-hero";
import { LandingSections } from "@/components/landing-sections";
import { LandingFooter } from "@/components/landing-footer";

// Sayfa zaten koyu tasarlandı; Dark Reader gibi eklentilerin renkleri (ör. beyaz noktaları) koyulaştırmasını engeller
export const metadata: Metadata = {
  other: { "darkreader-lock": "true" },
};

export default async function LandingPage() {
  const session = await getSession();
  if (session) redirect("/today");

  return (
    <div className="bg-black text-white">
      <main>
        <LandingHero />
        <LandingSections />
      </main>
      <LandingFooter />
    </div>
  );
}
