/* eslint-disable @next/next/no-img-element -- mürekkep çizimleri saydam ve elle küçültüldü */
import type { CSSProperties } from "react";
import Link from "next/link";
import { SignInTrigger } from "@/components/sign-in-trigger";
import { calculateNutritionPlan } from "@/domain/nutrition/calculate";
import { tr } from "@/i18n/tr";
import { Astrolabe } from "./astrolabe";
import { RenaissanceMotion } from "./motion";
import { Portrait } from "./portrait";
import { Reach } from "./reach";
import { Temple } from "./temple";

const t = tr.landing;
const wrap = "mx-auto w-full max-w-[100rem] px-5 sm:px-8 lg:px-14";
const h2 = "text-[clamp(2.3rem,5.9vw,6rem)] leading-[1.02] text-balance";

const navLinks = [
  { href: "#nasil-calisir", label: t.nav.how },
  { href: "#beslenme", label: t.nav.nutrition },
  { href: "#antrenman", label: t.nav.training },
  { href: "#takip", label: t.nav.tracking },
];

function Actions({ className = "" }: { className?: string }) {
  return (
    <div className={`flex w-full flex-col gap-3 sm:w-fit sm:flex-row sm:flex-wrap ${className}`}>
      <SignInTrigger className="rn-btn rn-lapis">{tr.common.signIn}</SignInTrigger>
      {/* Düz bağlantı: next/link sayfa açılırken ön yükleme yapıp kendiliğinden demo oturumu başlatırdı */}
      <a href="/demo" rel="nofollow" title={tr.demo.note} className="rn-btn rn-ivory">
        {tr.demo.open}
      </a>
    </div>
  );
}

/** İlk ekran: iki el altın dambıla uzanır; kaydırınca değer, sıvanın çatlakları altınla dolar */
function Hero() {
  const [first, second] = t.renaissance.slogan;
  return (
    <section data-rn="hero" className="rn-hero">
      <div data-rn="hero-stage" className="rn-hero-stage rn-plaster">
        <h1 className="contents">
          <span className="rn-word rn-word-a">{first} </span>
          <span className="rn-word rn-word-b">{second}</span>
        </h1>
        <Reach eager className="absolute inset-0" />
        <header className={`${wrap} relative flex items-center justify-between gap-6 py-5 lg:py-7`}>
          <span className="font-script">TailoredFit</span>
          <nav aria-label={tr.nav.label} className="rn-nav hidden items-center gap-7 font-bold md:flex">
            {navLinks.map((l) => (
              <a key={l.href} href={l.href} className="underline-offset-8 hover:underline">
                {l.label}
              </a>
            ))}
          </nav>
        </header>
        <div className="rn-hero-text">
          <p className="max-w-[27rem] text-lg leading-snug xl:text-xl">{t.heroTagline}</p>
          <Actions className="mt-5" />
          <p className="mt-3 text-sm">{t.heroNote}</p>
        </div>
      </div>
    </section>
  );
}

/** Raffaello'nun kemerlerinden içeri yürüyüş; adımlar yol boyunca karşına çıkan levhalar */
function HowItWorks() {
  return (
    <section data-rn="walk" className="rn-walk">
      <div data-rn="walk-stage" className="rn-walk-stage">
        <Temple />
      </div>
      <div aria-hidden className="rn-ring-frame">
        <div data-rn="ring" className="rn-ring" />
      </div>
      <div id="nasil-calisir" data-rn="road" className={`${wrap} rn-road`}>
        <h2 className="rn-tablet rn-tablet-title">{t.how.title}</h2>
        <ol className="contents">
          {t.how.steps.map((step, i) => (
            <li key={step.title} className="rn-tablet">
              <span aria-hidden className="font-display block text-7xl leading-none text-(--rn-red) lg:text-8xl">
                {["I", "II", "III", "IV"][i]}
              </span>
              <h3 className="mt-4 text-3xl leading-tight lg:text-4xl">{step.title}</h3>
              <p className="mt-2.5 text-lg leading-relaxed">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
      <SampleSession />
    </section>
  );
}

/** Uygulamadaki formülün gerçek çıktısı; elle yazılmış sayı yok */
function SampleSession() {
  const plan = calculateNutritionPlan({
    sex: "MALE",
    age: 29,
    heightCm: 178,
    weightKg: 82,
    activityLevel: "LIGHT",
    daysPerWeek: 4,
    goal: "LOSE",
    pace: "SLOW",
  });
  const n = (value: number, digits = 0) => value.toLocaleString("tr-TR", { maximumFractionDigits: digits });
  const s = t.matrix.session;
  const rows: [string, string][] = [
    [s.bmr, `${n(plan.bmr)} kcal`],
    [s.tdee, `${n(plan.tdee)} kcal`],
    [s.protein, `${n(plan.proteinG)} g`],
    [s.carb, `${n(plan.carbG)} g`],
    [s.fat, `${n(plan.fatG)} g`],
    [s.pace, s.perWeek(n(plan.expectedWeeklyChangeKg, 2))],
  ];
  return (
    <div className="rn-sky">
      <div className={`${wrap} grid gap-12 pt-10 pb-28 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-20 lg:pb-44`}>
        <div>
          <p className="text-2xl font-bold">{s.title}</p>
          <p className="mt-2 max-w-sm text-lg leading-relaxed">{s.person}</p>
          <p className="mt-12 text-lg font-bold">{s.target}</p>
          <p className="font-display mt-4 text-[clamp(5.5rem,17vw,17rem)] leading-[0.86] text-(--rn-lapis)">
            {n(plan.targetKcal)}
            <span className="font-hero normal-case ml-[0.15em] text-[0.22em]">kcal</span>
          </p>
        </div>
        <div>
          <dl className="text-lg lg:text-xl">
            {rows.map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-4 border-b border-(--rn-ink)/25 py-3.5">
                <dt>{label}</dt>
                <dd className="font-hero tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 leading-relaxed">{s.note}</p>
        </div>
      </div>
    </div>
  );
}

function Nutrition() {
  return (
    <section id="beslenme" className="rn-garden">
      <div className="grid lg:grid-cols-[1.1fr_1fr]">
        <div>
          <Portrait label={t.renaissance.portraitAlt} className="h-[132vw] w-full lg:sticky lg:top-0 lg:h-svh" />
        </div>
        <div className="px-5 pt-6 pb-24 sm:px-8 lg:pt-[24svh] lg:pr-14 lg:pb-[30svh] lg:pl-0">
          <h2 className="max-w-[12ch] text-[clamp(2.3rem,4.7vw,4.9rem)] leading-[1.02] text-balance">{t.nutrition.title}</h2>
          <p className="mt-7 max-w-lg text-xl leading-relaxed">{t.nutrition.intro}</p>
          <dl className="mt-16 space-y-12 lg:mt-[16svh] lg:space-y-[11svh]">
            {t.nutrition.points.map((p) => (
              <div key={p.title} className="rn-rise">
                <dt className="font-hero text-3xl text-(--rn-gold-light)">{p.title}</dt>
                <dd className="mt-2.5 max-w-xl text-lg leading-relaxed">{p.body}</dd>
              </div>
            ))}
          </dl>
          <p className="font-hero mt-16 text-xl lg:mt-[11svh]">{t.nutrition.prefsTitle}</p>
          <p className="mt-2 max-w-xl text-lg leading-relaxed">{Object.values(tr.enums.dietPref).join(", ")}</p>
        </div>
      </div>
    </section>
  );
}

/** Çizimin altına sürülen kırmızı tebeşir: o gün çalışan kaslar. Koordinatlar görselin kendi pikselinde */
const PLATES = [
  {
    src: "front",
    w: 1000,
    h: 841,
    chalk: ["M428 412L500 372L606 402L606 568L530 580L446 530L394 500Z", "M628 402L742 372L800 440L820 480L744 556L636 572Z", "M378 386L430 356L478 364L428 430L386 500L368 470Z", "M778 350L858 350L914 430L914 522L858 478L814 458Z", "M368 514L428 522L420 614L358 714L336 672Z", "M842 492L906 514L928 600L936 700L872 672Z"],
  },
  {
    src: "side",
    w: 1100,
    h: 815,
    chalk: ["M617 440L700 478L782 496L804 468L804 560L768 676L710 700L664 652L628 560Z", "M681 274L722 286L780 350L804 444L780 490L757 408L734 326Z", "M384 338L466 326L548 350L584 374L512 380L430 374Z", "M212 184L250 200L340 318L384 352L330 372L262 312Z"],
  },
  {
    src: "legs",
    w: 1000,
    h: 754,
    chalk: ["M462 4L560 0L572 90L508 184L474 246L448 260L446 120Z", "M620 40L712 0L704 210L664 236L622 170Z", "M474 304L572 340L586 452L536 566L508 470Z", "M714 268L812 306L866 400L812 390L734 330Z"],
  },
];

function Training() {
  const splits = Object.entries(tr.enums.splitType).filter(([key]) => key !== "AUTO");
  return (
    <section id="antrenman" className="rn-paper">
      <div className={`${wrap} pt-28 lg:pt-44`}>
        <h2 className={`${h2} max-w-[13ch]`}>{t.training.title}</h2>
        <p className="mt-7 max-w-lg text-xl leading-relaxed">{t.training.intro}</p>
      </div>

      <div data-rn="anatomy" data-phase="0" className="rn-anatomy">
        <ul className="rn-anatomy-stage">
          {t.days.items.map((day, i) => {
            const plate = PLATES[i];
            return (
              <li key={day.title} className="rn-plate-item" style={{ "--n": i } as CSSProperties}>
                <div aria-hidden className={`rn-plate rn-plate-${plate.src}`} style={{ aspectRatio: `${plate.w} / ${plate.h}` }}>
                  <svg viewBox={`0 0 ${plate.w} ${plate.h}`} className="rn-chalk">
                    {plate.chalk.map((d) => (
                      <path key={d} d={d} />
                    ))}
                  </svg>
                  <img src={`/renaissance/ink-${plate.src}.webp`} alt="" loading="lazy" decoding="async" width={plate.w} height={plate.h} className="relative size-full" />
                </div>
                <div className={`${wrap} rn-plate-text`}>
                  <h3 className="font-display text-[clamp(4rem,12.5vw,13rem)] leading-[0.88]">
                    {day.title.split(" ").map((w) => (
                      <span key={w} className="block">
                        {w}{" "}
                      </span>
                    ))}
                  </h3>
                  <p className="font-hero mt-5 text-2xl text-(--rn-red) lg:text-3xl">{day.muscles}</p>
                  <p className="mt-1 text-lg lg:text-xl">{day.exercises.join(", ")}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className={`${wrap} grid gap-14 pt-20 pb-28 lg:grid-cols-2 lg:gap-20 lg:pb-44`}>
        <dl className="space-y-8">
          {t.training.envs.map((env) => (
            <div key={env.title} className="rn-rise">
              <dt className="font-hero text-3xl">{env.title}</dt>
              <dd className="mt-1.5 text-lg leading-relaxed">{env.body}</dd>
            </div>
          ))}
        </dl>
        <div>
          <ul className="space-y-4 text-xl">
            {t.training.extras.map((e) => (
              <li key={e} className="rn-star-item leading-relaxed">
                {e}
              </li>
            ))}
          </ul>
          <p className="font-hero mt-10 text-xl">{t.training.splitsTitle}</p>
          <p className="mt-1.5 text-lg leading-relaxed">{splits.map(([, label]) => label).join(", ")}</p>
        </div>
      </div>
    </section>
  );
}

function Tracking() {
  return (
    <section id="takip" data-rn="astro" className="rn-night">
      <div className="grid lg:grid-cols-[1.05fr_1fr]">
        <div className="relative h-[92vw] lg:h-auto">
          <div className="absolute inset-0 lg:sticky lg:top-0 lg:h-svh">
            <div aria-hidden className="rn-stars absolute inset-0" />
            <Astrolabe className="absolute top-1/2 left-1/2 w-[118vw] -translate-x-1/2 -translate-y-1/2 lg:left-[40%] lg:w-[max(58vw,96svh)]" />
          </div>
        </div>
        <div className="px-5 pt-16 pb-28 sm:px-8 lg:py-[26svh] lg:pr-14 lg:pl-8">
          <h2 className={h2}>{t.tracking.title}</h2>
          <ul className="mt-14 space-y-12 lg:mt-[18svh] lg:space-y-[17svh]">
            {t.tracking.items.map((item) => (
              <li key={item.title} className="rn-rise">
                <h3 className="text-3xl text-(--rn-gold-light) lg:text-4xl">{item.title}</h3>
                <p className="mt-2.5 max-w-lg text-lg leading-relaxed lg:text-xl">{item.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Trust() {
  return (
    <section id="seffaflik" className="rn-porphyry">
      <div className={`${wrap} grid gap-14 py-28 lg:grid-cols-[1.15fr_1fr] lg:gap-20 lg:py-44`}>
        <h2 className="text-[clamp(2.3rem,5vw,5.2rem)] leading-[1.02] text-balance">{t.trust.title}</h2>
        <div>
          <ul className="space-y-7 text-xl leading-relaxed">
            {t.trust.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <div className="mt-14 bg-(--rn-ivory) p-6 text-(--rn-ink) sm:p-9">
            <p className="font-hero text-2xl">{t.projectNotice.title}</p>
            <p className="mt-2.5 text-lg leading-relaxed">{t.projectNotice.body}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Eller son kez buluşur */
function FinalCall() {
  return (
    <section className="rn-final rn-plaster">
      <Reach className="rn-reach-final" />
      <div className={`${wrap} relative pb-20 text-center lg:pb-24`}>
        <h2 className="mx-auto max-w-[16ch] text-[clamp(2.6rem,7.4vw,7.5rem)] leading-none text-balance">{t.cta.title}</h2>
        <p className="mx-auto mt-6 max-w-md text-xl leading-relaxed">{t.cta.body}</p>
        <Actions className="mx-auto mt-7 sm:justify-center" />
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="rn-night">
      <div className={`${wrap} flex flex-wrap items-center justify-between gap-x-10 gap-y-5 py-9`}>
        <p>{tr.footer.copyright(new Date().getFullYear())}</p>
        <nav aria-label={t.footerLegal} className="flex gap-6">
          <Link href="/about" className="underline-offset-4 hover:underline">
            {tr.footer.about}
          </Link>
          <Link href="/privacy" className="underline-offset-4 hover:underline">
            {tr.footer.privacy}
          </Link>
        </nav>
        <p className="w-full text-sm leading-relaxed">{t.renaissance.credits}</p>
      </div>
    </footer>
  );
}

function Stats() {
  return (
    <dl className={`${wrap} grid grid-cols-2 gap-x-8 gap-y-10 py-16 lg:grid-cols-4 lg:py-24`}>
      {t.stats.map((s) => (
        <div key={s.label} className="flex flex-col-reverse justify-end">
          <dt className="text-lg">{s.label}</dt>
          <dd className="font-display text-[clamp(3.2rem,7.4vw,7rem)] leading-none text-(--rn-gold-light)">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Rönesans tasarımının ana sayfası. Her bölüm dönemin başka bir eserinden kurulur:
 * Michelangelo'nun elleri, Raffaello'nun tapınağı, Arcimboldo'nun meyveden yüzü, Vesalius'un kas çizimleri.
 */
export function RenaissanceLanding() {
  return (
    <div className="rn-page">
      <RenaissanceMotion />
      <main>
        <Hero />
        <HowItWorks />
        <Nutrition />
        <Training />
        <Tracking />
        <div className="rn-night">
          <Stats />
        </div>
        <Trust />
        <FinalCall />
      </main>
      <Footer />
    </div>
  );
}
