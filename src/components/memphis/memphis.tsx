import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Memphis dalgacığı (squiggle): elle çizilmiş gibi dalgalı çizgi */
export function Squiggle({ className, color = "#161616", width = 120 }: { className?: string; color?: string; width?: number }) {
  const waves = Math.max(2, Math.round(width / 20));
  const d = `M2 10 ${Array.from({ length: waves }, (_, i) => `q5 ${i % 2 ? 9 : -9} 10 0 t10 0`).join(" ")}`;
  return (
    <svg aria-hidden viewBox={`0 0 ${waves * 20 + 4} 20`} width={width} height={20} className={className}>
      <path d={d} fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Zikzak bant */
export function Zigzag({ className, color = "#161616" }: { className?: string; color?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 120 16" preserveAspectRatio="none" className={className}>
      <path d="M0 13 L10 3 L20 13 L30 3 L40 13 L50 3 L60 13 L70 3 L80 13 L90 3 L100 13 L110 3 L120 13" fill="none" stroke={color} strokeWidth={3} strokeLinejoin="miter" />
    </svg>
  );
}

/** Hero'nun arkasındaki geometrik kompozisyon: daire, yarım daire, üçgen, nokta ızgarası, çizgili kare */
function Shapes() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <span className="absolute -top-10 right-[28%] size-36 rounded-full border-2 border-m-ink bg-m-pink" />
      <span className="absolute -right-10 -bottom-16 size-48 rounded-t-full border-2 border-m-ink bg-m-cobalt" />
      <span className="absolute bottom-6 left-[42%] size-0 border-x-[26px] border-b-[44px] border-x-transparent border-b-m-lemon drop-shadow-[2px_2px_0_#161616]" />
      <span className="absolute top-6 right-6 h-20 w-28 [background-image:radial-gradient(#161616_2px,transparent_2.5px)] [background-size:12px_12px]" />
      <span className="absolute top-[52%] left-[56%] hidden size-14 rotate-12 border-2 border-m-ink [background:repeating-linear-gradient(45deg,#161616_0_3px,#fff_3px_8px)] md:block" />
      <Squiggle className="absolute top-8 left-[38%]" color="#ff6a4d" width={110} />
      <Zigzag className="absolute right-[34%] bottom-4 h-4 w-32" color="#3557ff" />
    </div>
  );
}

/**
 * Memphis sayfa başı: nane yeşili zemin, siyah kontur, arkada geometrik şekiller;
 * başlığın altında dalgacık, solda metin ve eylemler, sağda büyük rakam rozeti.
 */
export function MemphisHero({
  kicker,
  title,
  subtitle,
  aside,
  actions,
}: {
  kicker?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  aside?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="relative overflow-hidden rounded-[1.75rem] border-2 border-m-ink bg-m-mint p-6 shadow-[10px_10px_0_#b9a2f0] sm:p-10">
      <Shapes />
      <div className="relative flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl space-y-4">
          {kicker && (
            <p className="inline-block rounded-full border-2 border-m-ink bg-white px-3 py-1 text-xs font-bold tracking-wide">{kicker}</p>
          )}
          <h1 className="text-4xl leading-[1.05] sm:text-5xl">{title}</h1>
          <Squiggle color="#161616" width={150} />
          {subtitle && <p className="text-base font-medium">{subtitle}</p>}
          {actions && <div className="flex flex-wrap gap-3 pt-1">{actions}</div>}
        </div>
        {aside}
      </div>
    </header>
  );
}

/** Büyük rakam rozeti: sarı daire üstünde siyah rakam, arkasında kaydırılmış pembe daire */
export function NumberBadge({ value, label, className }: { value: ReactNode; label: string; className?: string }) {
  return (
    <div className={cn("relative mx-auto size-48 shrink-0 md:mx-0", className)}>
      <span aria-hidden className="absolute top-3 left-3 size-full rounded-full border-2 border-m-ink bg-m-pink" />
      <div className="relative flex size-full flex-col items-center justify-center rounded-full border-2 border-m-ink bg-m-lemon text-center">
        <span className="font-memphis text-5xl leading-none font-extrabold">{value}</span>
        <span className="mt-1 text-xs font-bold tracking-wider uppercase">{label}</span>
      </div>
    </div>
  );
}

/** Sayfayı Memphis temasına alan sarmal; zemin içerik alanının tamamını kaplar */
export function MemphisPage({ children }: { children: ReactNode }) {
  return (
    <main className="memphis -mx-4 -my-6 min-h-svh space-y-7 px-4 py-6 sm:-mx-6 sm:px-6 lg:-mx-10 lg:-my-8 lg:px-10 lg:py-8">
      {children}
    </main>
  );
}

/** Sırayla dönen geometrik şekil (gün/hafta rozetleri için) */
export const SHAPE_CLASSES = [
  "rounded-full bg-m-lemon",
  "rounded-none rotate-6 bg-m-pink",
  "rounded-t-full bg-m-mint",
  "rounded-xl -rotate-6 bg-m-lilac",
] as const;
