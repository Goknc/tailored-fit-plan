import Image from "next/image";
import {
  Activity,
  Building2,
  Check,
  Dumbbell,
  Flame,
  House,
  LineChart,
  Scale,
  ShieldCheck,
  Soup,
  UtensilsCrossed,
  Calculator,
  CirclePlay,
  Info,
  type LucideIcon,
} from "lucide-react";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { tr } from "@/i18n/tr";
import { dotsOnGreen } from "./styles";

const t = tr.landing;

/** Bölüm üst etiketi + başlık */
function SectionHeading({
  index,
  eyebrow,
  title,
  center = false,
}: {
  index?: string;
  eyebrow: string;
  title: string;
  center?: boolean;
}) {
  return (
    <div className={center ? "text-center" : undefined}>
      <p className="text-xs font-semibold tracking-[0.3em] text-emerald-400 uppercase">
        {index ? `${index} — ${eyebrow}` : eyebrow}
      </p>
      <h2 className="font-hero mt-3 text-3xl leading-tight font-semibold sm:text-4xl lg:text-5xl">
        {title}
      </h2>
    </div>
  );
}

function IconBadge({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/25">
      <Icon className="size-5" aria-hidden />
    </span>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-white/25 bg-white/[0.04] px-3 py-1 text-xs text-white/85">
      {children}
    </span>
  );
}

/** Banner'ın en altındaki rakamlar şeridi (ilk ekranın parçası) */
export function Stats() {
  return (
    <div className="relative z-10 border-t border-white/10 bg-black/85 backdrop-blur-sm">
      <dl className="mx-auto grid max-w-[120rem] grid-cols-2 gap-y-6 px-4 py-6 sm:px-8 lg:grid-cols-4 lg:px-16 lg:py-8">
        {t.stats.map((s) => (
          <div key={s.label} className="text-center">
            <dt className="sr-only">{s.label}</dt>
            <dd>
              <span className="font-hero block text-3xl font-semibold text-white sm:text-4xl">
                {s.value}
              </span>
              <span className="mt-1 block text-xs font-medium tracking-[0.15em] text-white/80 uppercase">
                {s.label}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * Yeşil bölümün üstünde ve altında siyaha uzun, yumuşak geçiş.
 * Siyah katman maskeyle kademeli olarak eritilir.
 */
function GreenFades() {
  const layer = "pointer-events-none absolute inset-x-0 h-56 bg-black lg:h-[26rem]";
  return (
    <>
      <div aria-hidden className={`${layer} top-0 [mask-image:linear-gradient(to_bottom,black_0%,rgb(0_0_0/0.85)_25%,rgb(0_0_0/0.5)_55%,rgb(0_0_0/0.2)_80%,transparent_100%)]`} />
      <div aria-hidden className={`${layer} bottom-0 [mask-image:linear-gradient(to_top,black_0%,rgb(0_0_0/0.85)_25%,rgb(0_0_0/0.5)_55%,rgb(0_0_0/0.2)_80%,transparent_100%)]`} />
    </>
  );
}

const serviceIconsLeft = [Calculator, UtensilsCrossed, Soup];
const serviceIconsRight = [Dumbbell, CirclePlay, LineChart];

function ServiceItem({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <li className="flex flex-col items-center gap-4 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-black text-white shadow-lg lg:size-20">
        <Icon className="size-6 lg:size-7" aria-hidden />
      </span>
      <span className="font-condensed text-sm tracking-wide text-black uppercase lg:text-base">{label}</span>
    </li>
  );
}

/** Özet bölümü: ortada büyük başlık, iki yanda ikonlu hizmetler */
function Services() {
  const s = t.services;
  return (
    <section id="hizmetler" className={`${dotsOnGreen} relative bg-[oklch(0.62_0.14_155)] px-4 py-56 text-black sm:px-8 lg:px-16 lg:py-[26rem]`}>
      <GreenFades />
      <div className="relative mx-auto grid max-w-[120rem] items-center gap-14 lg:grid-cols-[1fr_auto_1fr]">
        <div className="text-center lg:order-2">
          <p className="flex items-center justify-center gap-3 text-xs font-semibold tracking-[0.25em] uppercase">
            <span aria-hidden className="size-2.5 rounded-full bg-black" />
            {s.eyebrow}
          </p>
          <h2 className="font-condensed mt-8 text-[5.5rem] leading-[1.08] uppercase sm:text-[8rem] lg:text-[10rem]">
            <span className="sr-only">{s.label}</span>
            <span aria-hidden className="block">
              {s.lines.map((line, i) => (
                <span
                  key={line}
                  className={i === 1 ? "text-outline block [-webkit-text-stroke-width:2px]" : "block text-neutral-950"}
                >
                  {line}
                </span>
              ))}
            </span>
          </h2>
        </div>
        <ul className="grid grid-cols-3 gap-6 lg:order-1 lg:grid-cols-1 lg:gap-14">
          {s.left.map((label, i) => (
            <ServiceItem key={label} icon={serviceIconsLeft[i]} label={label} />
          ))}
        </ul>
        <ul className="grid grid-cols-3 gap-6 lg:order-3 lg:grid-cols-1 lg:gap-14">
          {s.right.map((label, i) => (
            <ServiceItem key={label} icon={serviceIconsRight[i]} label={label} />
          ))}
        </ul>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="nasil-calisir" className="scroll-mt-4 px-4 py-20 sm:px-8 lg:px-16 lg:py-28">
      <div className="mx-auto max-w-[120rem]">
        <SectionHeading index="01" eyebrow={t.how.eyebrow} title={t.how.title} />
        <ol className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
          {t.how.steps.map((step, i) => (
            <li key={step.title} className="bg-black p-6 lg:p-8">
              <span className="font-hero text-outline text-5xl font-semibold">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-6 text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/65">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const nutritionIcons = [Calculator, UtensilsCrossed, Soup];

function Nutrition() {
  return (
    <section id="beslenme" className="scroll-mt-4 bg-gradient-to-b from-transparent via-white/[0.025] to-transparent px-4 py-20 sm:px-8 lg:px-16 lg:py-28">
      <div className="mx-auto grid max-w-[120rem] items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl sm:aspect-[4/3] lg:aspect-[4/5]">
          <Image
            src="/hero/food-bowl.jpg"
            alt=""
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        </div>
        <div>
          <SectionHeading index="02" eyebrow={t.nutrition.eyebrow} title={t.nutrition.title} />
          <p className="mt-4 text-white/70">{t.nutrition.intro}</p>
          <ul className="mt-8 space-y-6">
            {t.nutrition.points.map((p, i) => (
              <li key={p.title} className="flex gap-4">
                <IconBadge icon={nutritionIcons[i]} />
                <div>
                  <h3 className="font-semibold">{p.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-white/65">{p.body}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-xs font-semibold tracking-[0.2em] text-white/50 uppercase">
            {t.nutrition.prefsTitle}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {Object.values(tr.enums.dietPref).map((label) => (
              <Chip key={label}>{label}</Chip>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const envIcons = [Building2, House, Activity];

function Training() {
  const splits = Object.entries(tr.enums.splitType).filter(([key]) => key !== "AUTO");
  return (
    <section id="antrenman" className="scroll-mt-4 px-4 py-20 sm:px-8 lg:px-16 lg:py-28">
      <div className="mx-auto grid max-w-[120rem] items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="lg:order-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl lg:aspect-[4/5]">
            <Image
              src="/hero/training-deadlift.jpg"
              alt=""
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover saturate-[0.8]"
            />
            <div aria-hidden className="absolute inset-0 bg-emerald-950/30 mix-blend-multiply" />
          </div>
        </div>
        <div className="lg:order-1">
          <SectionHeading index="03" eyebrow={t.training.eyebrow} title={t.training.title} />
          <p className="mt-4 text-white/70">{t.training.intro}</p>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {t.training.envs.map((env, i) => {
              const Icon = envIcons[i];
              return (
                <div key={env.title} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <Icon className="size-5 text-emerald-400" aria-hidden />
                  <h3 className="mt-3 text-sm font-semibold">{env.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-white/60">{env.body}</p>
                </div>
              );
            })}
          </div>
          <p className="mt-8 text-xs font-semibold tracking-[0.2em] text-white/50 uppercase">
            {t.training.splitsTitle}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {splits.map(([key, label]) => (
              <Chip key={key}>{label}</Chip>
            ))}
          </div>
          <ul className="mt-8 space-y-3">
            {t.training.extras.map((e) => (
              <li key={e} className="flex items-start gap-3 text-sm text-white/80">
                <Check className="mt-0.5 size-4 shrink-0 text-emerald-400" aria-hidden />
                {e}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

const dayImages = ["/hero/push-press.jpg", "/hero/pull.jpg", "/hero/legs-squat.jpg"];

/** Kenardan kenara üç fotoğraflı panel: örnek antrenman günleri */
function TrainingDays() {
  const d = t.days;
  return (
    <section id="gunler" className="pt-20 lg:pt-28">
      <div className="mx-auto grid max-w-[120rem] gap-6 px-4 sm:px-8 lg:grid-cols-2 lg:items-end lg:px-16">
        <SectionHeading eyebrow={d.eyebrow} title={d.title} />
        <p className="max-w-xl text-white/70 lg:justify-self-end">{d.intro}</p>
      </div>
      <ul className="mt-12 grid md:grid-cols-3">
        {d.items.map((day, i) => {
          // Masaüstünde yan yana panellerde ortadaki ters düzende; mobilde alt alta, hepsi aynı
          const numberAtBottom = i % 2 === 1;
          return (
            <li key={day.title} className="group relative h-[26rem] overflow-hidden md:h-[36rem] lg:h-[44rem]">
              <Image
                src={dayImages[i]}
                alt=""
                fill
                sizes="(min-width: 768px) 33vw, 100vw"
                className="object-cover saturate-[0.75] transition-transform duration-700 group-hover:scale-105"
              />
              <div aria-hidden className="absolute inset-0 bg-black/45 transition-colors duration-500 group-hover:bg-black/25" />
              <div aria-hidden className="absolute inset-0 bg-emerald-950/25 mix-blend-multiply" />

              {/* Büyük kontur numara */}
              <span
                aria-hidden
                className={`font-hero absolute left-4 text-[9rem] leading-none font-semibold text-transparent [-webkit-text-stroke:2px_rgb(255_255_255/0.95)] lg:left-6 lg:text-[13rem] top-2 ${numberAtBottom ? "md:top-auto md:bottom-2" : ""}`}
              >
                {String(i + 1).padStart(2, "0")}
              </span>

              {/* Dikey etiket */}
              <div className="absolute top-0 right-0 flex gap-1 bg-black px-3 py-5 [writing-mode:vertical-rl]">
                <h3 className="font-condensed text-2xl tracking-wide lg:text-3xl">{day.title}</h3>
                <p className="text-[10px] tracking-[0.2em] text-white/70 uppercase">{day.muscles}</p>
              </div>

              {/* Örnek hareketler */}
              <ul
                className={`absolute bottom-6 left-4 flex flex-wrap gap-2 lg:left-6 ${numberAtBottom ? "md:top-6 md:bottom-auto" : ""}`}
              >
                {day.exercises.map((ex) => (
                  <li
                    key={ex}
                    className="rounded-full bg-black/60 px-3 py-1 text-xs text-white/90 backdrop-blur"
                  >
                    {ex}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const trackingIcons = [UtensilsCrossed, Flame, LineChart, Scale];

function Tracking() {
  return (
    <section id="takip" className="scroll-mt-4 bg-gradient-to-b from-transparent via-white/[0.025] to-transparent px-4 py-20 sm:px-8 lg:px-16 lg:py-28">
      <div className="mx-auto max-w-[120rem]">
        <SectionHeading index="04" eyebrow={t.tracking.eyebrow} title={t.tracking.title} />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {t.tracking.items.map((item, i) => (
            <div
              key={item.title}
              className="group rounded-2xl border border-white/10 bg-black p-6 transition-colors hover:border-emerald-500/50"
            >
              <IconBadge icon={trackingIcons[i]} />
              <h3 className="mt-5 font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/65">{item.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** "Kişisel proje, yapay zeka önerisi, tıbbi tavsiye değil" uyarısı */
export function ProjectNotice({ className = "" }: { className?: string }) {
  return (
    <div className={`flex gap-4 rounded-xl border border-amber-400/30 bg-amber-400/[0.06] p-5 ${className}`}>
      <Info className="mt-0.5 size-5 shrink-0 text-amber-300" aria-hidden />
      <div>
        <p className="text-sm font-semibold text-amber-100">{t.projectNotice.title}</p>
        <p className="mt-1 text-sm leading-relaxed text-white/75">{t.projectNotice.body}</p>
      </div>
    </div>
  );
}

function Trust() {
  return (
    <section id="seffaflik" className="px-4 py-20 sm:px-8 lg:px-16 lg:py-28">
      <div className="mx-auto grid max-w-[120rem] gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
        <div>
          <SectionHeading index="05" eyebrow={t.trust.eyebrow} title={t.trust.title} />
        </div>
        <div>
          <ul className="space-y-5">
            {t.trust.points.map((p) => (
              <li key={p} className="flex gap-4">
                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-emerald-400" aria-hidden />
                <p className="text-sm leading-relaxed text-white/75">{p}</p>
              </li>
            ))}
          </ul>
          <ProjectNotice className="mt-8" />
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className={`${dotsOnGreen} relative overflow-hidden bg-[oklch(0.62_0.14_155)] px-4 py-56 text-center text-black sm:px-8 lg:px-16 lg:py-[26rem]`}>
      <GreenFades />
      <Dumbbell
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-[8%] size-48 -translate-y-1/2 rotate-12 text-black/10 sm:size-72"
      />
      <div className="relative mx-auto max-w-3xl">
        <h2 className="font-condensed text-6xl leading-[1.12] uppercase sm:text-8xl">{t.cta.title}</h2>
        <p className="mx-auto mt-6 max-w-md font-medium text-black/75">{t.cta.body}</p>
        <GoogleSignInButton className="mt-10 h-12 bg-black px-10 text-sm font-semibold tracking-[0.15em] text-white uppercase hover:bg-black/80" />
      </div>
    </section>
  );
}

/** Banner'ın altındaki tanıtım bölümleri */
export function LandingSections() {
  return (
    <>
      <Services />
      <HowItWorks />
      <Nutrition />
      <Training />
      <TrainingDays />
      <Tracking />
      <Trust />
      <FinalCta />
    </>
  );
}
