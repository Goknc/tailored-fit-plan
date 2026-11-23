import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { exerciseImageUrl } from "@/domain/training/exercise-media";
import { foodImageUrl } from "@/components/food-thumb";
import { cn } from "@/lib/utils";

export const SCRAP = {
  cream: "#fbf6ea",
  news: "#e9e3d3",
  pink: "#f6a6b9",
  mustard: "#f1bf3f",
  cobalt: "#2c49c9",
  red: "#e2432c",
  mint: "#9dd6c1",
  ink: "#171512",
} as const;
export type Scrap = keyof typeof SCRAP;
const DARK: Scrap[] = ["cobalt", "red", "ink"];

/** Sayfa her yüklendiğinde aynı görünsün diye tohumlu sözde rastgele sayı (0..1) */
export function rand(seed: number, i = 0): number {
  const x = Math.sin(seed * 9301 + i * 49297 + 233) * 43758.5453;
  return x - Math.floor(x);
}

function textOn(tone: Scrap): string {
  return DARK.includes(tone) ? "#fbf6ea" : "#171512";
}

/** Yırtık kenar: üst/alt kenar boyunca tohumlu zikzak çokgen */
function tornClip(seed: number, edges: "top" | "bottom" | "both" | "all"): string {
  const steps = 26;
  const depth = 7;
  const top = edges !== "bottom";
  const bottom = edges !== "top";
  const sides = edges === "all";
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * 100;
    pts.push(`${x}% ${top ? (rand(seed, i) * depth).toFixed(1) : 0}px`);
  }
  if (sides) for (let i = 1; i < 8; i++) pts.push(`calc(100% - ${(rand(seed, 90 + i) * 4).toFixed(1)}px) ${(i / 8) * 100}%`);
  for (let i = steps; i >= 0; i--) {
    const x = (i / steps) * 100;
    pts.push(`${x}% calc(100% - ${bottom ? (rand(seed, 40 + i) * depth).toFixed(1) : 0}px)`);
  }
  if (sides) for (let i = 7; i > 0; i--) pts.push(`${(rand(seed, 120 + i) * 4).toFixed(1)}px ${(i / 8) * 100}%`);
  return `polygon(${pts.join(",")})`;
}

/** Sayfayı kolaja alan sarmal: kraft karton zemin içerik alanını kaplar */
export function CollagePage({ children }: { children: ReactNode }) {
  return (
    <main className="collage -mx-4 -my-6 min-h-svh overflow-hidden px-4 py-10 sm:-mx-6 sm:px-8 lg:-mx-10 lg:-my-8 lg:px-14 lg:py-14">
      <div className="mx-auto max-w-[96rem] space-y-20">{children}</div>
    </main>
  );
}

const CUT_FONTS = ["font-cut", "font-mag", "font-condensed", "font-hero", "font-typewriter", "font-cut"];
const CUT_TONES: Scrap[] = ["cream", "ink", "pink", "news", "mustard", "red", "cream", "cobalt", "mint"];

/**
 * Fidye notu: her harf ayrı bir dergiden kesilmiş gibi farklı yazı tipi, zemin ve açıyla.
 * Ekran okuyucu düz metni okur.
 */
export function Ransom({ text, as: Tag = "h1", className, seed = 1 }: { text: string; as?: "h1" | "h2" | "p" | "span"; className?: string; seed?: number }) {
  let k = 0;
  return (
    <Tag aria-label={text} className={cn("flex flex-wrap items-end gap-y-3 leading-none", className)}>
      {text.split(" ").map((word, w) => (
        <span key={w} aria-hidden className="mr-[0.35em] inline-flex items-end">
          {[...word].map((ch) => {
            const i = k++;
            const tone = CUT_TONES[Math.floor(rand(seed, i) * CUT_TONES.length)];
            const font = CUT_FONTS[Math.floor(rand(seed, i + 50) * CUT_FONTS.length)];
            const outer: CSSProperties = {
              transform: `rotate(${((rand(seed, i + 100) - 0.5) * 12).toFixed(1)}deg) translateY(${((rand(seed, i + 150) - 0.5) * 10).toFixed(0)}%)`,
              fontSize: `${(0.82 + rand(seed, i + 200) * 0.3).toFixed(2)}em`,
            };
            const inner: CSSProperties = {
              background: SCRAP[tone],
              color: tone === "cream" || tone === "news" ? (rand(seed, i + 7) > 0.6 ? SCRAP.red : SCRAP.ink) : textOn(tone),
              clipPath: tornClip(seed * 7 + i, "all"),
            };
            return (
              <span key={i} className="scrap -mx-[0.02em] inline-block" style={outer}>
                <span className={cn("inline-block px-[0.12em] pt-[0.1em] pb-[0.06em] uppercase", font)} style={inner}>
                  {ch}
                </span>
              </span>
            );
          })}
        </span>
      ))}
    </Tag>
  );
}

/** Yırtık kâğıt parçası: gölge sarmalayıcıda, yırtık kenar içte */
export function Paper({
  tone = "cream",
  surface,
  torn = "both",
  rotate = 0,
  seed = 3,
  className,
  innerClassName,
  children,
  style,
}: {
  tone?: Scrap;
  /** Çizgili defter veya kareli kâğıt dokusu (tone yerine) */
  surface?: "lined" | "grid";
  torn?: "top" | "bottom" | "both" | "all" | "none";
  rotate?: number;
  seed?: number;
  className?: string;
  innerClassName?: string;
  children?: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div className={cn("scrap", className)} style={{ transform: rotate ? `rotate(${rotate}deg)` : undefined, ...style }}>
      <div
        className={cn("relative h-full", surface === "lined" && "lined", surface === "grid" && "grid-paper", innerClassName)}
        style={{
          background: surface ? undefined : SCRAP[tone],
          color: textOn(tone),
          clipPath: torn === "none" ? undefined : tornClip(seed, torn),
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** Maskeleme bandı: yarı saydam, uçları tırtıklı */
export function Tape({ className, rotate = -4, tone = "rgb(238 226 190 / 0.78)" }: { className?: string; rotate?: number; tone?: string }) {
  return (
    <span
      aria-hidden
      className={cn("pointer-events-none absolute z-20 h-7 w-28", className)}
      style={{
        background: tone,
        transform: `rotate(${rotate}deg)`,
        clipPath: "polygon(0 8%, 4% 0, 8% 10%, 12% 0, 88% 0, 92% 12%, 96% 0, 100% 10%, 100% 92%, 96% 100%, 92% 88%, 88% 100%, 12% 100%, 8% 90%, 4% 100%, 0 90%)",
        boxShadow: "inset 0 0 0 999px rgb(255 255 255 / 0.08)",
      }}
    />
  );
}

/** Zımba teli */
export function Staple({ className }: { className?: string }) {
  return <span aria-hidden className={cn("absolute z-20 h-1.5 w-9 rounded-full bg-linear-to-b from-zinc-300 via-zinc-500 to-zinc-700 shadow-[0_1px_1px_rgb(0_0_0/0.4)]", className)} />;
}

/** Kesik fotoğraf: beyaz kenarlı, siyah-beyaz ve rasterli (isteğe bağlı renkli) */
export function Cutout({
  src,
  className,
  color,
  seed = 5,
  rotate = 0,
  sizes = "(min-width: 1024px) 33vw, 100vw",
  fallback = "pink",
}: {
  src: string | null;
  className?: string;
  color?: boolean;
  seed?: number;
  rotate?: number;
  sizes?: string;
  fallback?: Scrap;
}) {
  return (
    <div className={cn("scrap relative", className)} style={{ transform: rotate ? `rotate(${rotate}deg)` : undefined }}>
      <div className="h-full bg-white p-2" style={{ clipPath: tornClip(seed, "all") }}>
        <div className={cn("halftone relative h-full overflow-hidden", !color && "bw")} style={{ background: SCRAP[fallback] }}>
          {src && <Image src={src} alt="" fill sizes={sizes} className="object-cover" />}
        </div>
      </div>
    </div>
  );
}

/** Dymo etiket bandı bağlantısı */
export function Dymo({ href, children, tone = "ink", rotate = -1.5 }: { href: string; children: ReactNode; tone?: Scrap; rotate?: number }) {
  return (
    <Link href={href} className="dymo" style={{ background: SCRAP[tone], transform: `rotate(${rotate}deg)` }}>
      {children}
    </Link>
  );
}

/** Keçeli kalem karalamaları: yuvarlak, alt çizgi, ok, çarpı, yıldız */
export function Scribble({ kind, className, color = SCRAP.red, width = 3 }: { kind: "circle" | "underline" | "arrow" | "cross" | "star"; className?: string; color?: string; width?: number }) {
  const paths: Record<typeof kind, { view: string; d: string[] }> = {
    circle: { view: "0 0 200 120", d: ["M150 14 C 90 -4, 18 18, 12 60 C 6 104, 110 120, 170 96 C 214 78, 196 22, 120 12 C 96 9, 70 14, 56 20"] },
    underline: { view: "0 0 200 20", d: ["M4 12 C 50 4, 120 18, 196 6", "M20 17 C 80 10, 140 18, 186 13"] },
    arrow: { view: "0 0 120 80", d: ["M6 10 C 30 60, 70 70, 108 58", "M90 44 L 110 58 L 88 72"] },
    cross: { view: "0 0 40 40", d: ["M6 6 L 34 34", "M33 5 L 7 35"] },
    star: { view: "0 0 60 60", d: ["M30 4 L 37 22 L 56 23 L 41 35 L 46 54 L 30 43 L 14 54 L 19 35 L 4 23 L 23 22 Z"] },
  };
  const p = paths[kind];
  return (
    <svg aria-hidden viewBox={p.view} preserveAspectRatio="none" className={cn("marker pointer-events-none absolute overflow-visible", className)}>
      {p.d.map((d, i) => (
        <path key={i} d={d} pathLength={1} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}

/** Kâğıt şerit çubuk: hedefe göre uzayan yırtık şerit, kırmızı kalemle çizilmiş hedef çizgisi */
export function PaperStrip({ label, value, target, tone, seed, unit = "g", targetLabel }: { label: string; value: number; target: number; tone: Scrap; seed: number; unit?: string; targetLabel: string }) {
  const ratio = target > 0 ? value / target : 0;
  const scale = 1.25;
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <span className="font-cut text-lg uppercase">{label}</span>
        <span className="font-hand text-2xl">
          {Math.round(value)} / {target} {unit} · %{Math.round(ratio * 100)}
        </span>
      </div>
      <div className="relative h-12">
        <div className="absolute inset-y-0 left-0" style={{ width: `max(1.5rem, ${(Math.min(ratio, scale) / scale) * 100}%)` }}>
          <Paper tone={tone} torn="all" seed={seed} className="h-full" />
        </div>
        <Tape className="top-2 -left-4 w-12" rotate={-70} />
        <span aria-hidden className="absolute -top-2 -bottom-2 w-0.5 -rotate-2 rounded bg-scrap-red" style={{ left: `${100 / scale}%` }} />
        <span className="font-hand absolute -top-7 text-lg text-scrap-red" style={{ left: `calc(${100 / scale}% + 6px)` }}>
          {targetLabel}
        </span>
      </div>
    </div>
  );
}

/** El yazısı not */
export function Note({ children, className, rotate = -3 }: { children: ReactNode; className?: string; rotate?: number }) {
  return (
    <p className={cn("font-hand text-2xl leading-tight text-scrap-red", className)} style={{ transform: `rotate(${rotate}deg)` }}>
      {children}
    </p>
  );
}

/** Bölüm başlığı: kesik dergi şeridi üzerinde büyük harfler, yanında el yazısı not */
export function CutHeading({ children, tone = "ink", note, seed = 11, rotate = -1.5 }: { children: string; tone?: Scrap; note?: ReactNode; seed?: number; rotate?: number }) {
  return (
    <div className="mb-8 flex flex-wrap items-end gap-x-6 gap-y-2">
      <Paper tone={tone} torn="all" seed={seed} rotate={rotate} className="inline-block">
        <h2 className="font-cut px-5 pt-3 pb-2 text-3xl tracking-tight uppercase sm:text-4xl">{children}</h2>
      </Paper>
      {note && <Note className="max-w-md">{note}</Note>}
    </div>
  );
}

export function exercisePhoto(image: string | null | undefined): string | null {
  return image ? exerciseImageUrl(image) : null;
}

export function foodPhoto(key: string | null | undefined): string | null {
  return key ? foodImageUrl(key) : null;
}
