import type { CSSProperties } from "react";
import Link from "next/link";
import { SignInTrigger } from "@/components/sign-in-trigger";
import { calculateNutritionPlan } from "@/domain/nutrition/calculate";
import { tr } from "@/i18n/tr";
import { Facets } from "./facets";
import { PolyScene } from "./poly-scene";
import { ShardBurst } from "./shard-burst";
import type { SceneName } from "./scenes";

const t = tr.landing;
const wrap = "mx-auto w-full max-w-[92rem] px-5 sm:px-8 lg:px-14";
const h2Base = "sh-near leading-[0.98] text-balance uppercase";
const h2 = `${h2Base} text-[clamp(2rem,5.2vw,4.75rem)]`;

const navLinks = [
  { href: "#nasil-calisir", label: t.nav.how },
  { href: "#beslenme", label: t.nav.nutrition },
  { href: "#antrenman", label: t.nav.training },
  { href: "#takip", label: t.nav.tracking },
];

function SignIn({ className }: { className: string }) {
  return <SignInTrigger className={`sh-btn ${className}`}>{tr.common.signIn}</SignInTrigger>;
}

/** Düz bağlantı: next/link sayfa açılırken ön yükleme yapıp kendiliğinden demo oturumu başlatırdı */
function Demo({ className }: { className: string }) {
  return (
    <a href="/demo" rel="nofollow" title={tr.demo.note} className={`sh-btn ${className}`}>
      {tr.demo.open}
    </a>
  );
}

/** İlk ekran: beyaz odada kırmızı kristal sporcu. Zaman yalnızca ziyaretçi hareket edince akar. */
function Hero() {
  return (
    <section className="sh-room relative isolate flex min-h-svh flex-col overflow-hidden">
      <PolyScene
        scene="hero"
        timeBar="zaman"
        wide={{ shift: [0.46, 0], zoom: 1 }}
        narrow={{ shift: [0, 0.44], zoom: 1.72 }}
        className="absolute inset-0 -z-10"
      />

      <header className={`${wrap} flex items-center justify-between gap-6 py-5`}>
        <span className="font-script">TailoredFit</span>
        <nav aria-label={tr.nav.label} className="hidden items-center gap-8 text-sm font-semibold md:flex">
          {navLinks.map((l) => (
            <a key={l.href} href={l.href} className="underline-offset-8 hover:text-primary hover:underline">
              {l.label}
            </a>
          ))}
        </nav>
      </header>

      {/* Boş alana tıklayınca sahne parçalansın diye yazı kutusu tıklamayı geçirir */}
      <div className={`${wrap} pointer-events-none flex flex-1 flex-col justify-end pt-[46svh] pb-8 lg:justify-center lg:pt-0 lg:pb-10 [&>*]:pointer-events-auto`}>
        <h1 className="w-fit text-[clamp(2.75rem,12.4vw,4.5rem)] leading-[0.88] uppercase lg:text-[clamp(4rem,min(8vw,16svh),9.5rem)]">
          {t.superhot.slogan.map((line, l) => (
            <span key={l} className="block">
              {line.map((word, w) => (
                <span key={word} className={`sh-slam mr-[0.2em] inline-block last:mr-0 ${l === 0 ? "lg:block lg:w-fit" : ""}`} style={{ "--i": l * 2 + w } as CSSProperties}>
                  {word}
                </span>
              ))}{" "}
            </span>
          ))}
        </h1>
        <p className="mt-6 max-w-[31rem] leading-relaxed font-medium lg:text-lg">{t.heroTagline}</p>
        <div className="mt-7 flex w-full flex-col gap-3 sm:w-fit sm:flex-row">
          <SignIn className="sh-red" />
          <Demo className="sh-black" />
        </div>
        <p className="mt-4 w-fit text-sm text-muted-foreground">{t.heroNote}</p>
      </div>

      <div className="bg-[#111214] text-white">
        <div className={`${wrap} flex flex-wrap items-center justify-between gap-x-12 gap-y-5 py-5`}>
          <dl className="grid grid-cols-2 gap-x-10 gap-y-3 sm:flex sm:flex-wrap">
            {t.stats.map((s) => (
              <div key={s.label} className="flex flex-row-reverse items-baseline justify-end gap-2">
                <dt className="text-sm text-white/75">{s.label}</dt>
                <dd className="font-hero text-xl">{s.value}</dd>
              </div>
            ))}
          </dl>
          <div className="w-full max-w-64 motion-reduce:hidden">
            <p className="text-sm">{t.superhot.time}</p>
            <div aria-hidden className="mt-2 h-1.5 bg-white/20">
              <div id="zaman" className="h-full origin-left scale-x-0 bg-[#ff3b26]" />
            </div>
          </div>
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
    <div className="sh-rise bg-[linear-gradient(118deg,#26282b_0_30%,#17181a_30.1%_78%,#0e0f10_78.1%)] p-6 text-white sm:p-9 lg:sticky lg:top-10">
      <p className="font-semibold">{s.title}</p>
      <p className="mt-2 text-white/75">{s.person}</p>
      <p className="mt-8 text-white/75">{s.target}</p>
      <p className="font-hero text-5xl leading-none text-[#ff4a35] sm:text-7xl">{n(plan.targetKcal)} kcal</p>
      <dl className="mt-8 grid gap-x-10 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 border-t border-white/20 py-3">
            <dt className="text-white/75">{label}</dt>
            <dd className="font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-sm text-white/70">{s.note}</p>
    </div>
  );
}

function HowItWorks() {
  return (
    <section id="nasil-calisir" className="bg-card">
      <div className={`${wrap} py-24 lg:py-36`}>
        <h2 className={h2}>{t.how.title}</h2>
        <div className="mt-14 grid gap-14 lg:mt-20 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
          <ol className="space-y-12 lg:space-y-16">
            {t.how.steps.map((step, i) => (
              <li key={step.title}>
                <h3 className="sh-near flex gap-[0.35em] text-[clamp(1.5rem,2.6vw,2.25rem)] leading-none">
                  <span aria-hidden className="text-primary">
                    {i + 1}
                  </span>
                  {step.title}
                </h3>
                <p className="mt-3 max-w-md leading-relaxed text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
          <div>
            <SampleSession />
          </div>
        </div>
      </div>
    </section>
  );
}

function Nutrition() {
  return (
    <section id="beslenme" className="sh-wall">
      <div className="grid lg:grid-cols-[1.15fr_1fr]">
        <div className="relative h-[70vw] max-h-[34rem] lg:h-auto lg:max-h-none lg:min-h-[52rem]">
          <PolyScene scene="breakfast" wide={{ shift: [0, 0.02], zoom: 1.05 }} narrow={{ shift: [0, 0.02], zoom: 1.02 }} className="absolute inset-0" />
        </div>
        <div className="px-5 pt-4 pb-20 sm:px-8 lg:py-32 lg:pr-14 lg:pl-4">
          <h2 className={`${h2Base} text-[clamp(2rem,3.7vw,3.5rem)]`}>{t.nutrition.title}</h2>
          <p className="mt-6 max-w-lg text-lg leading-relaxed">{t.nutrition.intro}</p>
          <dl className="mt-10 space-y-7">
            {t.nutrition.points.map((p) => (
              <div key={p.title}>
                <dt className="text-lg font-bold">{p.title}</dt>
                <dd className="mt-1 max-w-xl leading-relaxed text-muted-foreground">{p.body}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-10 font-bold">{t.nutrition.prefsTitle}</p>
          <p className="mt-1 max-w-xl leading-relaxed text-muted-foreground">{Object.values(tr.enums.dietPref).join(", ")}</p>
        </div>
      </div>
    </section>
  );
}

const DAY_SCENES: SceneName[] = ["push", "pull", "legs"];
const DAY_ROOMS = ["bg-[#eff1f1]", "bg-[#e4e7e8]", "bg-[#eff1f1]"];

function Training() {
  const splits = Object.entries(tr.enums.splitType).filter(([key]) => key !== "AUTO");
  return (
    <section id="antrenman" className="bg-card pt-24 lg:pt-36">
      <div className={wrap}>
        <h2 className={h2}>{t.training.title}</h2>
        <div className="mt-12 grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <div>
            <p className="max-w-lg text-lg leading-relaxed">{t.training.intro}</p>
            <ul className="mt-7 space-y-3">
              {t.training.extras.map((e) => (
                <li key={e} className="flex gap-3 leading-relaxed">
                  <span aria-hidden className="mt-[0.45em] size-2.5 shrink-0 bg-primary [clip-path:polygon(0_15%,100%_0,70%_100%)]" />
                  {e}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <dl className="space-y-6">
              {t.training.envs.map((env) => (
                <div key={env.title}>
                  <dt className="text-lg font-bold">{env.title}</dt>
                  <dd className="mt-1 leading-relaxed text-muted-foreground">{env.body}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-8 font-bold">{t.training.splitsTitle}</p>
            <p className="mt-1 leading-relaxed text-muted-foreground">{splits.map(([, label]) => label).join(", ")}</p>
          </div>
        </div>
      </div>

      <ul className="mt-20 grid md:grid-cols-3">
        {t.days.items.map((day, i) => (
          <li key={day.title} className={`relative flex aspect-[4/5] flex-col justify-end overflow-hidden ${DAY_ROOMS[i]}`}>
            <PolyScene scene={DAY_SCENES[i]} wide={{ shift: [0, 0.27], zoom: 1.2 }} narrow={{ shift: [0, 0.27], zoom: 1.2 }} className="absolute inset-0" />
            <div className="pointer-events-none relative px-5 pb-6 sm:px-7">
              <h3 className="sh-near text-[clamp(2.25rem,4.2vw,4rem)] leading-none">{day.title}</h3>
              <p className="mt-2 font-bold">{day.muscles}</p>
              <p className="mt-1 text-sm">{day.exercises.join(", ")}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Tracking() {
  return (
    <section id="takip" className="bg-background">
      <div className={`${wrap} grid gap-14 py-24 lg:grid-cols-[1fr_1.25fr] lg:gap-16 lg:py-36`}>
        <h2 className={h2}>{t.tracking.title}</h2>
        <ul className="grid gap-5 sm:grid-cols-2">
          {t.tracking.items.map((item) => (
            <li
              key={item.title}
              className="sh-rise bg-[linear-gradient(121deg,#ffffff_0_68%,#f3f5f5_68.1%)] p-6 shadow-[0_34px_38px_-30px_rgb(28_34_40/0.5)] sm:p-8 sm:even:translate-y-8"
            >
              <h3 className="text-xl">{item.title}</h3>
              <p className="mt-3 leading-relaxed text-muted-foreground">{item.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Trust() {
  return (
    <section id="seffaflik" className="bg-[linear-gradient(118deg,#1d1f21_0_40%,#141517_40.1%_80%,#0d0e0f_80.1%)] text-white">
      <div className={`${wrap} grid gap-12 py-24 lg:grid-cols-2 lg:gap-20 lg:py-36`}>
        <h2 className={`${h2Base} text-[clamp(2rem,4vw,3.75rem)]`}>{t.trust.title}</h2>
        <div>
          <ul className="space-y-6 text-lg leading-relaxed">
            {t.trust.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <div className="mt-12 bg-white p-6 text-[#111214] sm:p-8">
            <p className="font-bold">{t.projectNotice.title}</p>
            <p className="mt-2 leading-relaxed text-[#444a4f]">{t.projectNotice.body}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function FinalCall() {
  return (
    <section className="sh-on-red relative isolate overflow-hidden bg-[#dc1d0c] text-white">
      <Facets className="sh-facets absolute inset-0 -z-10 size-full" />
      <div className={`${wrap} py-28 lg:py-44`}>
        <h2 className="sh-near max-w-[14ch] text-[clamp(2.5rem,7.4vw,7rem)] leading-[0.92] uppercase">{t.cta.title}</h2>
        <p className="mt-8 max-w-md text-lg leading-relaxed font-medium">{t.cta.body}</p>
        <div className="mt-9 flex flex-col gap-3 sm:w-fit sm:flex-row">
          <SignIn className="sh-black" />
          <Demo className="bg-white font-bold text-[#111214] hover:bg-[#ffe3df]" />
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-card">
      <div className={`${wrap} flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-8 text-sm text-muted-foreground`}>
        <p>{tr.footer.copyright(new Date().getFullYear())}</p>
        <nav aria-label={t.footerLegal} className="flex gap-6">
          <Link href="/about" className="hover:text-primary">
            {tr.footer.about}
          </Link>
          <Link href="/privacy" className="hover:text-primary">
            {tr.footer.privacy}
          </Link>
        </nav>
      </div>
    </footer>
  );
}

/** SUPERHOT tasarımının ana sayfası */
export function SuperhotLanding() {
  return (
    <>
      {/* Yaklaşan başlıklar büyükken ekranın sağına taşar; sayfa yana kaymasın */}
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
      <ShardBurst />
    </>
  );
}
