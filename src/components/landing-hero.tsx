import Image from "next/image";
import { Sparkles } from "lucide-react";
import { DemoLink } from "@/components/demo-link";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { Stats } from "@/components/landing-sections";
import { tr } from "@/i18n/tr";

const t = tr.landing;

const navLinks = [
  { href: "#nasil-calisir", label: t.nav.how },
  { href: "#beslenme", label: t.nav.nutrition },
  { href: "#antrenman", label: t.nav.training },
  { href: "#takip", label: t.nav.tracking },
];

/**
 * "DE[N]GELİ" → köşeli parantezdeki harfler dolu, diğerleri kontur.
 * Harfler satır genişliğine yayılır; böylece tüm satırların başı ve sonu hizalı olur.
 */
function HeroLine({ line }: { line: string }) {
  const letters: { char: string; filled: boolean }[] = [];
  let filled = false;
  for (const char of line) {
    if (char === "[") filled = true;
    else if (char === "]") filled = false;
    else letters.push({ char, filled });
  }
  return (
    <span className="flex justify-between">
      {letters.map(({ char, filled }, i) =>
        char === " " ? (
          <span key={i} className="w-[0.3em]" />
        ) : (
          <span key={i} className={filled ? "text-white" : "text-outline"}>
            {char}
          </span>
        ),
      )}
    </span>
  );
}

/**
 * Ana sayfa banner'ı: çapraz bölünmüş iki fotoğraf (kadın / erkek),
 * ortada içi dolu ve boş harflerle büyük başlık.
 * Mobilde bölünme yatay-çapraz (üst/alt), masaüstünde dikey-çapraz (sol/sağ).
 */
export function LandingHero() {
  return (
    <section className="relative isolate flex min-h-svh flex-col overflow-hidden bg-[#191c22] text-white">
      {/* Sol / üst: erkek */}
      <div className="absolute inset-x-0 top-0 h-[58%] [clip-path:polygon(0_0,100%_0,100%_100%,0_72.4%)] md:inset-x-auto md:inset-y-0 md:left-0 md:h-auto md:w-[58%] md:[clip-path:polygon(0_0,72.4%_0,100%_100%,0_100%)]">
        <Image
          src="/hero/man.jpg"
          alt=""
          fill
          loading="eager"
          fetchPriority="high"
          quality={75}
          sizes="(min-width: 768px) 58vw, 100vw"
          className="object-cover object-[50%_35%] saturate-[0.8]"
        />
      </div>

      {/* Sağ / alt: kadın */}
      <div className="absolute inset-x-0 bottom-0 h-[58%] [clip-path:polygon(0_0,100%_27.6%,100%_100%,0_100%)] md:inset-x-auto md:inset-y-0 md:right-0 md:h-auto md:w-[58%] md:[clip-path:polygon(0_0,100%_0,100%_100%,27.6%_100%)]">
        <Image
          src="/hero/woman.jpg"
          alt=""
          fill
          loading="eager"
          fetchPriority="high"
          quality={75}
          sizes="(min-width: 768px) 58vw, 100vw"
          className="object-cover object-[68%_30%] saturate-[0.85]"
        />
      </div>

      {/* Ayırıcı çizgi */}
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <line x1="0" y1="42" x2="100" y2="58" className="stroke-[#dce1ff] md:hidden" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        <line x1="42" y1="0" x2="58" y2="100" className="hidden stroke-[#dce1ff] md:block" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>

      {/* Karartma ve kobalt ton */}
      <div aria-hidden className="absolute inset-0 bg-[#0037b0]/35 mix-blend-multiply" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#0b1640]/65 via-black/10 to-[#0b1640]/75" />

      {/* Üst bar */}
      <header className="relative z-10 flex items-center justify-between px-4 py-4 sm:px-8 lg:px-16">
        <span className="font-script text-3xl sm:text-4xl">TailoredFit</span>
        <nav aria-label={tr.nav.label} className="hidden items-center gap-8 text-xs font-semibold tracking-[0.2em] uppercase lg:flex">
          {navLinks.map((l) => (
            <a key={l.href} href={l.href} className="text-white/80 transition-colors hover:text-white">
              {l.label}
            </a>
          ))}
        </nav>
        <GoogleSignInButton className="hidden h-9 bg-white/15 px-4 text-xs font-semibold tracking-[0.2em] uppercase backdrop-blur hover:bg-primary sm:inline-flex" />
      </header>

      {/* Orta başlık */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-6 px-4 py-8 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#dce1ff] bg-[#dce1ff] px-4 py-1.5 text-xs font-semibold tracking-[0.2em] text-[#0037b0] uppercase backdrop-blur">
          <Sparkles className="size-3.5" aria-hidden />
          {t.aiBadge}
        </span>
        <h1 className="font-hero w-[19rem] text-[2.1rem] leading-[1.3] font-semibold sm:w-[36rem] sm:text-[4rem] lg:w-[52rem] lg:text-[6rem] 2xl:text-[6.5rem]">
          <span className="sr-only">{t.heroLabel}</span>
          <span aria-hidden className="flex flex-col gap-1 sm:gap-3">
            {t.heroLines.map((line) => (
              <HeroLine key={line} line={line} />
            ))}
          </span>
        </h1>
        <p className="max-w-xl text-sm text-white/85 sm:text-base">{t.heroTagline}</p>
        <div className="flex flex-col items-center gap-3">
          <div className="flex flex-col items-center gap-3 sm:flex-row">
            <GoogleSignInButton className="h-11 px-8 text-sm font-semibold tracking-[0.15em] uppercase" />
            <DemoLink className="h-11 border-white/60 bg-black/30 px-8 text-sm font-semibold tracking-[0.15em] text-white uppercase backdrop-blur hover:bg-white hover:text-black" />
          </div>
          <p className="text-xs text-white/60">{t.heroNote}</p>
        </div>
      </div>

      <Stats />

    </section>
  );
}
