import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Pop art yıldız patlaması ("POW!") köşe sayısı ve iç/dış yarıçap oranı */
const BURST_POINTS = 14;
const BURST_INNER = 0.72;

function burstPath(size: number): string {
  const c = size / 2;
  return Array.from({ length: BURST_POINTS * 2 }, (_, i) => {
    const r = (i % 2 === 0 ? 1 : BURST_INNER) * c * 0.96;
    const a = (Math.PI * i) / BURST_POINTS - Math.PI / 2;
    return `${(c + r * Math.cos(a)).toFixed(1)},${(c + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
}

const BURST_COLORS = {
  yellow: "fill-pop-yellow",
  red: "fill-pop-red",
  cyan: "fill-pop-cyan",
  pink: "fill-pop-pink",
} as const;

/** Çizgi roman patlama rozeti; içinde kısa ve büyük bir metin */
export function Burst({
  children,
  size = 140,
  color = "yellow",
  className,
}: {
  children: ReactNode;
  size?: number;
  color?: keyof typeof BURST_COLORS;
  className?: string;
}) {
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 drop-shadow-[4px_4px_0_#111]" aria-hidden>
        <polygon points={burstPath(size)} className={cn(BURST_COLORS[color], "stroke-ink")} strokeWidth={3} strokeLinejoin="round" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-none text-ink">{children}</div>
    </div>
  );
}

/** Konuşma balonu: beyaz, kalın kontur, sol altta kuyruk */
export function Bubble({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("relative inline-block max-w-xl", className)}>
      <div className="relative z-10 rounded-[1.4rem] border-[3px] border-ink bg-white px-5 py-3 text-sm font-semibold text-ink">
        {children}
      </div>
      <svg viewBox="0 0 40 30" className="absolute -bottom-[22px] left-8 z-20 h-[26px] w-[34px]" aria-hidden>
        <path d="M2 0 L14 28 L30 0" className="fill-white stroke-ink" strokeWidth={3} strokeLinejoin="round" />
        <path d="M4 -2 L30 -2" className="stroke-white" strokeWidth={5} />
      </svg>
    </div>
  );
}

const HERO_BG = {
  yellow: "bg-pop-yellow",
  cyan: "bg-pop-cyan",
  pink: "bg-pop-pink",
  red: "bg-pop-red",
} as const;

/**
 * Sayfa başı çizgi roman paneli: renkli zemin, nokta dokusu, çapraz "hız çizgileri",
 * büyük başlık; sağda patlama rozeti, altta konuşma balonu ve eylemler.
 */
export function ComicHero({
  kicker,
  title,
  bubble,
  burst,
  actions,
  color = "yellow",
}: {
  kicker?: string;
  title: string;
  bubble?: ReactNode;
  burst?: ReactNode;
  actions?: ReactNode;
  color?: keyof typeof HERO_BG;
}) {
  return (
    <header
      className={cn(
        "relative overflow-hidden rounded-[6px] border-[3px] border-ink p-6 text-ink shadow-[8px_8px_0_#111] sm:p-8",
        HERO_BG[color],
      )}
    >
      <div aria-hidden className="pop-dots absolute inset-0 opacity-60" />
      <div
        aria-hidden
        className="absolute inset-0 opacity-25 [background:repeating-conic-gradient(from_0deg_at_85%_50%,#fff_0deg_6deg,transparent_6deg_14deg)]"
      />
      <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-4">
          {kicker && (
            <p className="inline-block -rotate-2 border-2 border-ink bg-white px-2 py-0.5 font-pop text-sm tracking-[0.15em]">
              {kicker}
            </p>
          )}
          <h1 className="font-pop">{title}</h1>
          {bubble && <Bubble>{bubble}</Bubble>}
          {actions && <div className="flex flex-wrap gap-3 pt-3">{actions}</div>}
        </div>
        {burst}
      </div>
    </header>
  );
}

/** Küçük, eğik etiket ("1. GÜN", "YENİ!") */
export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-block -rotate-3 border-2 border-ink bg-pop-yellow px-2 py-0.5 font-pop text-sm tracking-wider text-ink shadow-[2px_2px_0_#111]", className)}>
      {children}
    </span>
  );
}
