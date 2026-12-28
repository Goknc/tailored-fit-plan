import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { calculateNutritionPlan } from "@/domain/nutrition/calculate";
import { tr } from "@/i18n/tr";
import { CodeRain } from "./code-rain";
import { Decrypt } from "./decrypt";
import { InView } from "./in-view";
import { MotionToggle } from "./motion-toggle";
import { Pills } from "./pills";

const t = tr.landing;
const m = t.matrix;
const wrap = "mx-auto w-full max-w-[88rem] px-5 sm:px-8 lg:px-14";
const h2 = "max-w-3xl text-2xl text-balance text-[#f0fff5] sm:text-3xl lg:text-[2.5rem]";

const navLinks = [
  { href: "#nasil-calisir", label: t.nav.how },
  { href: "#beslenme", label: t.nav.nutrition },
  { href: "#antrenman", label: t.nav.training },
  { href: "#takip", label: t.nav.tracking },
];

/** İlk ekran: sporcu fotoğrafı akan kodun içinden belirir. Fotoğraf değil yazı önce görünür; açılış hızlı kalır. */
function Hero() {
  return (
    <section className="relative isolate flex min-h-svh flex-col overflow-hidden">
      <CodeRain mask="/hero/figure-mask.webp" cell={10} rain={0.42} words className="-z-20" />
      {/* Yazının altındaki kod kararır: mobilde alttan, geniş ekranda soldan */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,#020603_34%,rgb(2_6_3/0.82)_50%,transparent_72%)] lg:bg-[linear-gradient(to_right,#020603_12%,rgb(2_6_3/0.8)_38%,transparent_62%)]" />

      <header className={`${wrap} flex items-center justify-between gap-6 py-5`}>
        <span className="font-script mx-cursor">TailoredFit</span>
        <nav aria-label={tr.nav.label} className="hidden items-center gap-8 rounded-sm bg-background/80 px-4 py-2 text-sm md:flex">
          {navLinks.map((l) => (
            <a key={l.href} href={l.href} className="text-foreground/85 transition-colors hover:text-primary">
              {l.label}
            </a>
          ))}
        </nav>
      </header>

      <div className={`${wrap} flex flex-1 flex-col justify-end pt-[42svh] pb-10 lg:justify-center lg:pt-0 lg:pb-0`}>
        <h1 className="text-[clamp(2.1rem,10vw,3rem)] text-[#f0fff5] lg:text-[clamp(3rem,5.4vw,5.5rem)]">
          {m.slogan.map((line) => (
            <span key={line} className="block">
              <Decrypt text={line} />{" "}
            </span>
          ))}
        </h1>
        <p className="mt-5 max-w-[34rem] leading-relaxed text-foreground/90 lg:text-lg">{t.heroTagline}</p>
        <Pills className="mt-8" />
        <p className="mt-5 text-sm text-muted-foreground">{t.heroNote}</p>
      </div>

      <div className="border-t bg-background/85">
        <div className={`${wrap} flex flex-wrap items-center justify-between gap-x-10 gap-y-4 py-5`}>
          <dl className="grid grid-cols-2 gap-x-10 gap-y-3 sm:flex sm:flex-wrap">
            {t.stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse sm:flex-row-reverse sm:items-baseline sm:gap-2">
                <dt className="text-sm text-muted-foreground">{s.label}</dt>
                <dd className="font-mono text-lg text-primary">{s.value}</dd>
              </div>
            ))}
          </dl>
          <MotionToggle stopLabel={tr.nav.rainStop} startLabel={tr.nav.rainStart} />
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
  const s = m.session;
  const rows: [string, string][] = [
    [s.bmr, `${n(plan.bmr)} kcal`],
    [s.tdee, `${n(plan.tdee)} kcal`],
    [s.target, `${n(plan.targetKcal)} kcal`],
    [s.protein, `${n(plan.proteinG)} g`],
    [s.carb, `${n(plan.carbG)} g`],
    [s.fat, `${n(plan.fatG)} g`],
    [s.pace, s.perWeek(n(plan.expectedWeeklyChangeKg, 2))],
  ];
  const line = (i: number) => ({ "--i": i }) as CSSProperties;
  return (
    <InView className="border bg-card lg:sticky lg:top-10">
      <p className="border-b px-5 py-3 text-sm text-muted-foreground">{s.title}</p>
      <div className="px-5 py-6 sm:px-7">
        <p className="mx-line text-foreground" style={line(0)}>
          {s.person}
        </p>
        <dl className="mt-5">
          {rows.map(([label, value], i) => (
            <div key={label} className="mx-line" style={line(i + 2)}>
              <div className="flex items-baseline gap-3 py-1.5">
                <dt className="text-sm text-muted-foreground sm:text-base">{label}</dt>
                <span aria-hidden className="h-px flex-1 self-center bg-border" />
                <dd className={`font-mono text-sm sm:text-base ${label === s.target ? "text-primary" : "text-foreground"}`}>{value}</dd>
              </div>
            </div>
          ))}
        </dl>
        <p className="mx-line mx-cursor mt-5 font-mono text-sm text-primary" style={line(10)}>
          {s.done}
        </p>
      </div>
      <p className="border-t px-5 py-3 text-sm text-muted-foreground sm:px-7">{s.note}</p>
    </InView>
  );
}

function HowItWorks() {
  return (
    <section id="nasil-calisir" className={`${wrap} grid gap-12 py-24 lg:grid-cols-[1fr_1.05fr] lg:gap-20 lg:py-36`}>
      <div>
        <h2 className={h2}>
          <Decrypt text={t.how.title} />
        </h2>
        <ol className="mt-10 space-y-8">
          {t.how.steps.map((step, i) => (
            <li key={step.title} className="mx-rise grid grid-cols-[2.5rem_1fr] gap-x-3">
              <span aria-hidden className="font-mono text-lg text-primary">
                {i + 1}
              </span>
              <div>
                <h3 className="text-base text-[#f0fff5] sm:text-lg">{step.title}</h3>
                <p className="mt-1.5 max-w-md leading-relaxed text-muted-foreground">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div>
        <SampleSession />
      </div>
    </section>
  );
}

/** Fotoğraf kod yeşili başlar, ekrana girince gerçek renklerine döner */
function CodePhoto({ src, className, sizes }: { src: string; className: string; sizes: string }) {
  return (
    <InView className={`relative overflow-hidden ${className}`}>
      <Image src={src} alt="" fill sizes={sizes} className="mx-photo object-cover" />
      <span aria-hidden className="mx-veil absolute inset-0" />
    </InView>
  );
}

function Nutrition() {
  return (
    <section id="beslenme" className="border-t">
      <div className="grid lg:grid-cols-2">
        <CodePhoto src="/hero/food-bowl.jpg" sizes="(min-width: 1024px) 50vw, 100vw" className="aspect-[4/3] lg:aspect-auto lg:min-h-[46rem]" />
        <div className="px-5 py-16 sm:px-8 lg:px-16 lg:py-28">
          <h2 className={h2}>
            <Decrypt text={t.nutrition.title} />
          </h2>
          <p className="mt-5 max-w-lg leading-relaxed text-muted-foreground">{t.nutrition.intro}</p>
          <dl className="mt-10 divide-y border-y">
            {t.nutrition.points.map((p) => (
              <div key={p.title} className="py-5">
                <dt className="font-semibold text-[#f0fff5]">{p.title}</dt>
                <dd className="mt-1.5 max-w-xl leading-relaxed text-muted-foreground">{p.body}</dd>
              </div>
            ))}
          </dl>
          <h3 className="mt-10 text-sm text-[#f0fff5]">{t.nutrition.prefsTitle}</h3>
          <p className="mt-2 leading-relaxed text-primary">{Object.values(tr.enums.dietPref).join(", ")}</p>
        </div>
      </div>
    </section>
  );
}

const dayImages = ["/hero/push-press.jpg", "/hero/pull.jpg", "/hero/legs-squat.jpg"];

function Training() {
  const splits = Object.entries(tr.enums.splitType).filter(([key]) => key !== "AUTO");
  return (
    <section id="antrenman" className="border-t py-24 lg:py-36">
      <div className={`${wrap} grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-20`}>
        <div>
          <h2 className={h2}>
            <Decrypt text={t.training.title} />
          </h2>
          <p className="mt-5 max-w-lg leading-relaxed text-muted-foreground">{t.training.intro}</p>
          <ul className="mt-8 space-y-3">
            {t.training.extras.map((e) => (
              <li key={e} className="flex gap-3 leading-relaxed">
                <span aria-hidden className="mt-[0.6em] size-1.5 shrink-0 bg-primary" />
                {e}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <dl className="divide-y border-y">
            {t.training.envs.map((env) => (
              <div key={env.title} className="grid gap-1 py-5 sm:grid-cols-[10rem_1fr] sm:gap-6">
                <dt className="font-semibold text-[#f0fff5]">{env.title}</dt>
                <dd className="leading-relaxed text-muted-foreground">{env.body}</dd>
              </div>
            ))}
          </dl>
          <h3 className="mt-8 text-sm text-[#f0fff5]">{t.training.splitsTitle}</h3>
          <p className="mt-2 leading-relaxed text-primary">{splits.map(([, label]) => label).join(", ")}</p>
        </div>
      </div>

      <ul className="mt-20 grid gap-px bg-border md:grid-cols-3">
        {t.days.items.map((day, i) => (
          <li key={day.title} className="relative bg-background">
            <CodePhoto src={dayImages[i]} sizes="(min-width: 768px) 33vw, 100vw" className="aspect-[4/5]" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background via-background/85 to-transparent px-5 pt-24 pb-6 sm:px-7">
              <h3 className="text-xl text-[#f0fff5]">{day.title}</h3>
              <p className="mt-1.5 text-sm text-primary">{day.muscles}</p>
              <p className="mt-2 text-sm text-foreground/85">{day.exercises.join(", ")}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Tracking() {
  return (
    <section id="takip" className={`${wrap} pb-24 lg:pb-36`}>
      <h2 className={h2}>
        <Decrypt text={t.tracking.title} />
      </h2>
      <ul className="mt-12 grid gap-x-16 sm:grid-cols-2">
        {t.tracking.items.map((item) => (
          <li key={item.title} className="mx-rise border-t py-7">
            <h3 className="text-base text-[#f0fff5] sm:text-lg">{item.title}</h3>
            <p className="mt-2 max-w-md leading-relaxed text-muted-foreground">{item.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Trust() {
  return (
    <section id="seffaflik" className="border-t">
      <div className={`${wrap} grid gap-12 py-24 lg:grid-cols-2 lg:gap-20 lg:py-32`}>
        <h2 className={h2}>
          <Decrypt text={t.trust.title} />
        </h2>
        <div>
          <ul className="space-y-5">
            {t.trust.points.map((p) => (
              <li key={p} className="leading-relaxed text-foreground/90">
                {p}
              </li>
            ))}
          </ul>
          <div className="mt-10 border border-tone-amber/40 bg-tone-amber-soft p-5">
            <p className="font-semibold text-tone-amber-text">{t.projectNotice.title}</p>
            <p className="mt-2 text-sm leading-relaxed text-foreground/85">{t.projectNotice.body}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Choice() {
  return (
    <section className="relative isolate overflow-hidden border-t">
      <CodeRain cell={14} rain={0.5} words className="-z-20" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,#020603_30%,rgb(2_6_3/0.75)_55%,transparent_85%)]" />
      <div className={`${wrap} flex flex-col items-center py-32 text-center lg:py-48`}>
        <h2 className="text-3xl text-[#f0fff5] sm:text-5xl">
          <Decrypt text={m.cta.title} />
        </h2>
        <p className="mt-6 max-w-xl leading-relaxed">
          {m.cta.red}
          <br />
          {m.cta.blue}
        </p>
        <Pills className="mt-10 w-full justify-center sm:w-auto" />
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t">
      <div className={`${wrap} flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-8 text-sm text-muted-foreground`}>
        <p>
          {tr.footer.copyright(new Date().getFullYear())}. {t.footerNote}
        </p>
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

/** Matrix tasarımının ana sayfası */
export function MatrixLanding() {
  return (
    <>
      <main>
        <Hero />
        <HowItWorks />
        <Nutrition />
        <Training />
        <Tracking />
        <Trust />
        <Choice />
      </main>
      <Footer />
    </>
  );
}
