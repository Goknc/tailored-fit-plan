import type { CSSProperties } from "react";
import Link from "next/link";
import { Decrypt } from "@/components/matrix/decrypt";
import { MotionToggle } from "@/components/matrix/motion-toggle";
import { SignInTrigger } from "@/components/sign-in-trigger";
import { calculateNutritionPlan } from "@/domain/nutrition/calculate";
import { tr } from "@/i18n/tr";
import { Folds } from "./folds";
import { Metal } from "./metal";

const t = tr.landing;
const wrap = "mx-auto w-full max-w-[96rem] px-5 sm:px-8 lg:px-14";
const h2 = "text-[clamp(2.1rem,5.6vw,5.25rem)] leading-[1.04] text-balance uppercase";
const soft = "text-(--rp-soft)";

const navLinks = [
  { href: "#nasil-calisir", label: t.nav.how },
  { href: "#beslenme", label: t.nav.nutrition },
  { href: "#antrenman", label: t.nav.training },
  { href: "#takip", label: t.nav.tracking },
];

function Actions({ className = "" }: { className?: string }) {
  return (
    <div className={`flex w-full flex-col gap-3 sm:w-fit sm:flex-row ${className}`}>
      <SignInTrigger className="rp-btn rp-ivory">{tr.common.signIn}</SignInTrigger>
      {/* Düz bağlantı: next/link sayfa açılırken ön yükleme yapıp kendiliğinden demo oturumu başlatırdı */}
      <a href="/demo" rel="nofollow" title={tr.demo.note} className="rp-btn rp-dark">
        {tr.demo.open}
      </a>
    </div>
  );
}

/** İlk ekran: katlanmış kızıl metal duvar, üstünden akan kod, önünde aynı metalden kettlebell */
function Hero() {
  return (
    <section data-metal="hero" className="relative flex min-h-svh flex-col">
      {/* Yazının altındaki metal hafifçe kararır */}
      <div aria-hidden className="rp-veil-hero absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(var(--rp-shade)/0.86)_30%,rgb(var(--rp-shade)/0.4)_58%,transparent_75%)] lg:bg-[linear-gradient(100deg,rgb(var(--rp-shade)/0.8)_8%,rgb(var(--rp-shade)/0.46)_42%,transparent_60%)]" />
      <header className={`${wrap} flex items-center justify-between gap-6 py-5 lg:py-7`}>
        <span className="font-script">TailoredFit</span>
        <nav aria-label={tr.nav.label} className="rp-plate hidden items-center gap-7 px-6 py-3 text-sm font-medium md:flex">
          {navLinks.map((l) => (
            <a key={l.href} href={l.href} className="underline-offset-8 hover:underline">
              {l.label}
            </a>
          ))}
        </nav>
      </header>

      <div className={`${wrap} flex flex-1 flex-col justify-end pt-[36svh] pb-9 lg:justify-center lg:pt-0 lg:pb-6`}>
        <h1 className="text-[clamp(3rem,15vw,5.5rem)] leading-[1.09] uppercase lg:text-[clamp(4.5rem,min(9.6vw,17svh),12rem)]">
          {t.redpill.slogan.map((word, i) => (
            <span key={word} className="rp-fold block w-fit" style={{ "--i": i } as CSSProperties}>
              <Decrypt text={word} />{" "}
            </span>
          ))}
        </h1>
        <p className="mt-6 max-w-[33rem] leading-relaxed font-medium lg:mt-8 lg:text-lg">{t.heroTagline}</p>
        <Actions className="mt-7" />
        <p className={`mt-4 text-sm ${soft}`}>{t.heroNote}</p>
      </div>

      <div className="bg-(--rp-deep)">
        <div className={`${wrap} flex flex-wrap items-center justify-between gap-x-10 gap-y-4 py-5`}>
          <dl className="grid grid-cols-2 gap-x-10 gap-y-3 sm:flex sm:flex-wrap">
            {t.stats.map((s) => (
              <div key={s.label} className="flex flex-row-reverse items-baseline justify-end gap-2">
                <dt className={`text-sm ${soft}`}>{s.label}</dt>
                <dd className="font-hero text-xl text-(--rp-accent)">{s.value}</dd>
              </div>
            ))}
          </dl>
          <MotionToggle stopLabel={tr.nav.rainStop} startLabel={tr.nav.rainStart} className={`${soft} hover:text-white`} />
        </div>
      </div>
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
    <div className="rp-unfold relative isolate overflow-hidden p-6 sm:p-10 lg:p-14">
      <Folds className="absolute inset-0 -z-10 size-full" tone="deep" />
      <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div>
          <p className="text-lg font-semibold">{s.title}</p>
          <p className="mt-2 max-w-sm leading-relaxed">{s.person}</p>
          <p className="mt-10 font-semibold">{s.target}</p>
          <p className="font-hero text-[clamp(3.5rem,8.5vw,8rem)] leading-[0.9]">
            <Decrypt text={n(plan.targetKcal)} />
            <span className="ml-[0.2em] text-[0.4em]">kcal</span>
          </p>
        </div>
        <div>
          <dl>
            {rows.map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-4 border-b border-white/30 py-3">
                <dt>{label}</dt>
                <dd className="font-hero tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 text-sm leading-relaxed">{s.note}</p>
        </div>
      </div>
    </div>
  );
}

/** Metal, içinden yürünen bir koridora açılır; adımlar koridorun dibinden gelir */
function HowItWorks() {
  return (
    <section id="nasil-calisir" data-metal="tunnel" className="py-28 lg:py-44">
      <div className={wrap}>
        <h2 className={`${h2} mx-auto max-w-[15ch] text-center`}>
          <Decrypt text={t.how.title} />
        </h2>
        <ol className="mx-auto mt-[48svh] flex max-w-3xl flex-col gap-[22svh] text-center lg:mt-[30svh] lg:gap-[34svh]">
          {t.how.steps.map((step, i) => (
            <li key={step.title} className="rp-near">
              <span aria-hidden className="font-hero block text-[clamp(5rem,13vw,11rem)] leading-[0.8] text-(--rp-accent)">
                {i + 1}
              </span>
              <h3 className="mt-5 text-[clamp(1.75rem,4vw,3.5rem)] leading-none">{step.title}</h3>
              <p className="mx-auto mt-5 max-w-md text-lg leading-relaxed">{step.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-[22svh] lg:mt-[30svh]">
          <SampleSession />
        </div>
      </div>
    </section>
  );
}

function Nutrition() {
  return (
    <section id="beslenme" data-metal="apple" className="pt-[62svh] pb-24 lg:py-44">
      <div className={`${wrap} grid lg:grid-cols-2 lg:gap-16`}>
        <div className="lg:col-start-2">
          <h2 className="text-[clamp(2.1rem,4.3vw,4.25rem)] leading-[1.04] text-balance uppercase">
            <Decrypt text={t.nutrition.title} />
          </h2>
          <p className="mt-7 max-w-lg text-xl leading-relaxed">{t.nutrition.intro}</p>
          <dl className="mt-12 space-y-9">
            {t.nutrition.points.map((p) => (
              <div key={p.title} className="rp-slide">
                <dt className="font-hero text-2xl">{p.title}</dt>
                <dd className="mt-2 max-w-xl leading-relaxed">{p.body}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-12 font-semibold">{t.nutrition.prefsTitle}</p>
          <ul className="mt-4 flex max-w-xl flex-wrap gap-2">
            {Object.values(tr.enums.dietPref).map((label) => (
              <li key={label} className="rp-chip">
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Training() {
  const splits = Object.entries(tr.enums.splitType).filter(([key]) => key !== "AUTO");
  return (
    <section id="antrenman" data-metal="dumbbell" className="pt-[44svh] pb-28 lg:py-40">
      <div className={wrap}>
        <h2 className={`${h2} max-w-[11ch]`}>
          <Decrypt text={t.training.title} />
        </h2>
        <p className="mt-8 max-w-md text-xl leading-relaxed">{t.training.intro}</p>

        <ul className="mt-20 grid gap-3 lg:mt-32 lg:grid-cols-3 lg:gap-4 [perspective:1600px]">
          {t.days.items.map((day, i) => (
            <li key={day.title} className="rp-panel group relative isolate flex min-h-[24rem] flex-col justify-end overflow-hidden p-6 sm:p-8 lg:min-h-[33rem]" style={{ "--i": i } as CSSProperties}>
              <Folds className={`rp-panel-metal absolute inset-0 -z-10 size-full ${["scale-150", "scale-[1.9] -scale-x-[1.9]", "scale-[1.7] rotate-180"][i]}`} />
              <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-[rgb(var(--rp-shade)/0.82)] to-transparent to-60%" />
              <h3 className="text-[clamp(3rem,5.6vw,5.5rem)] leading-[0.86]">
                {day.title.split(" ").map((w) => (
                  <span key={w} className="block">
                    {w}{" "}
                  </span>
                ))}
              </h3>
              <p className="mt-5 text-lg font-semibold">{day.muscles}</p>
              <p className="mt-1">{day.exercises.join(", ")}</p>
            </li>
          ))}
        </ul>

        <div className="mt-20 grid gap-12 lg:grid-cols-2 lg:gap-20">
          <dl className="space-y-7">
            {t.training.envs.map((env) => (
              <div key={env.title} className="rp-slide">
                <dt className="font-hero text-2xl">{env.title}</dt>
                <dd className={`mt-1.5 leading-relaxed ${soft}`}>{env.body}</dd>
              </div>
            ))}
          </dl>
          <div>
            <ul className="space-y-4 text-lg">
              {t.training.extras.map((e) => (
                <li key={e} className="flex gap-3.5 leading-relaxed">
                  <span aria-hidden className="mt-[0.5em] size-2.5 shrink-0 bg-(--rp-accent) [clip-path:polygon(0_0,100%_35%,45%_100%)]" />
                  {e}
                </li>
              ))}
            </ul>
            <p className="mt-10 font-semibold">{t.training.splitsTitle}</p>
            <p className={`mt-1.5 leading-relaxed ${soft}`}>{splits.map(([, label]) => label).join(", ")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Tracking() {
  return (
    <section id="takip" data-metal="bars" className="pt-[58svh] pb-28 lg:py-44">
      <div className={`${wrap} grid lg:grid-cols-2 lg:gap-16`}>
        <div className="lg:col-start-2">
          <h2 className={h2}>
            <Decrypt text={t.tracking.title} />
          </h2>
          <ul className="mt-14 space-y-3">
            {t.tracking.items.map((item) => (
              <li key={item.title} className="rp-slide bg-card p-6 sm:p-8">
                <h3 className="text-2xl">{item.title}</h3>
                <p className={`mt-2.5 leading-relaxed ${soft}`}>{item.body}</p>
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
    <section id="seffaflik" data-metal="wall" className="bg-(--rp-deep)">
      <div className={`${wrap} grid gap-14 py-28 lg:grid-cols-[1.15fr_1fr] lg:gap-20 lg:py-44`}>
        <h2 className="text-[clamp(2.1rem,4.8vw,4.75rem)] leading-[1.04] text-balance uppercase">
          <Decrypt text={t.trust.title} />
        </h2>
        <div>
          <ul className="space-y-7 text-lg leading-relaxed">
            {t.trust.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <div className="mt-14 bg-(--rp-paper) p-6 text-(--rp-paper-text) sm:p-8">
            <p className="font-hero text-lg">{t.projectNotice.title}</p>
            <p className="mt-2.5 leading-relaxed text-(--rp-paper-soft)">{t.projectNotice.body}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Parçalar yeniden duvara döner */
function FinalCall() {
  return (
    <section data-metal="wall" className="relative flex min-h-svh flex-col justify-end">
      <div aria-hidden className="rp-veil-end absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(var(--rp-shade)/0.8)_12%,transparent_72%)]" />
      <div className={`${wrap} pt-[40svh] pb-20 lg:pb-28`}>
        <h2 className="max-w-[13ch] text-[clamp(2.6rem,8.8vw,9rem)] leading-[1.02] uppercase">
          <Decrypt text={t.cta.title} />
        </h2>
        <p className="mt-8 max-w-md text-lg leading-relaxed font-medium">{t.cta.body}</p>
        <Actions className="mt-8" />
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-(--rp-deep)">
      <div className={`${wrap} flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-8 text-sm ${soft}`}>
        <p>{tr.footer.copyright(new Date().getFullYear())}</p>
        <nav aria-label={t.footerLegal} className="flex gap-6">
          <Link href="/about" className="underline-offset-4 hover:underline">
            {tr.footer.about}
          </Link>
          <Link href="/privacy" className="underline-offset-4 hover:underline">
            {tr.footer.privacy}
          </Link>
        </nav>
      </div>
    </footer>
  );
}

/**
 * Kızıl metal tasarımının ana sayfası. Arkada tek bir canlı metal durur; bölümler geçtikçe
 * aynı parçalar koridora, elmaya, dambıla, yükselen sütunlara ve yeniden duvara dönüşür.
 */
export function RedpillLanding() {
  return (
    <div className="relative isolate">
      <div aria-hidden className="fixed inset-0 -z-20 h-lvh">
        <Folds className="absolute inset-0 size-full" />
        <Metal shape="hero" follow className="absolute inset-0" />
      </div>
      <main className="overflow-x-clip">
        <Hero />
        <HowItWorks />
        <Nutrition />
        <Training />
        <Tracking />
        <Trust />
        <FinalCall />
      </main>
      <Footer />
    </div>
  );
}
