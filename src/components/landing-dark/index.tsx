import { LandingHero } from "./hero";
import { LandingSections } from "./sections";
import { LandingFooter } from "./footer";

/**
 * Ana sayfanın önceki koyu tasarımı (siyah zemin, zümrüt yeşili). Yedek olarak duruyor;
 * geri almak için src/app/page.tsx'te LANDING_DESIGN = "dark" yapmak yeterli.
 */
export function DarkLanding() {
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
