import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { exerciseImageUrl } from "@/domain/training/exercise-media";
import { foodImageUrl } from "@/components/food-thumb";
import { cn } from "@/lib/utils";

export const INK = { pink: "#ff48b0", blue: "#0078bf", yellow: "#ffe800" } as const;
export type Ink = keyof typeof INK;
export const INK_ORDER: Ink[] = ["pink", "blue", "yellow"];
/** Mürekkep zeminde okunaklı yazı rengi: mavide beyaz, diğerlerinde koyu mürekkep */
export const ON_INK: Record<Ink, string> = { pink: "#1d1d2c", blue: "#ffffff", yellow: "#1d1d2c" };

/** Panel ve Programım gibi geniş "fanzin" sayfalarının dikey ritmi (zemin ve gren uygulama layout'unda) */
export function RisoPage({ children }: { children: ReactNode }) {
  return <main className="space-y-14 lg:space-y-16">{children}</main>;
}

/**
 * Kayık baskı (misregistration): aynı metin iki mürekkeple basılır, üstteki birkaç piksel kayar;
 * çakıştığı yerde renkler çarpılarak koyulaşır.
 */
export function Misprint({
  children,
  as: Tag = "span",
  className,
  base = "blue",
  over = "pink",
  offset = [4, 3],
  id,
}: {
  children: ReactNode;
  as?: "h1" | "h2" | "h3" | "span" | "p";
  className?: string;
  base?: Ink;
  over?: Ink;
  offset?: [number, number];
  id?: string;
}) {
  return (
    <Tag id={id} className={cn("relative inline-block", className)}>
      <span style={{ color: INK[base] }}>{children}</span>
      <span aria-hidden className="absolute inset-0 mix-blend-multiply" style={{ color: INK[over], transform: `translate(${offset[0]}px, ${offset[1]}px)` }}>
        {children}
      </span>
    </Tag>
  );
}

/** Baskı hizalama işareti (artı ve daire) */
export function RegMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={cn("size-6 text-riso-ink/60", className)}>
      <circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" strokeWidth="1" />
      <path d="M12 0v24M0 12h24" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

/** Köşelerinde hizalama işaretleri olan baskı alanı */
export function PrintArea({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn("relative px-6 py-8 sm:px-10", className)}>
      <RegMark className="absolute top-0 left-0" />
      <RegMark className="absolute top-0 right-0" />
      <RegMark className="absolute bottom-0 left-0" />
      <RegMark className="absolute right-0 bottom-0" />
      {children}
    </section>
  );
}

/**
 * Baskı fotoğrafı: fotoğraf doğal renginde, mürekkep çerçeveli kâğıda basılı gibi durur.
 * Renk, arkadaki kayık mürekkep bloğundan gelir; üstte yalnızca çok hafif ton ve raster vardır.
 */
export function Duotone({
  src,
  ink = "pink",
  className,
  sizes = "(min-width: 1024px) 33vw, 100vw",
  plate = true,
  children,
}: {
  src: string | null;
  ink?: Ink;
  className?: string;
  sizes?: string;
  /** Arkadaki kayık mürekkep bloğu */
  plate?: boolean;
  children?: ReactNode;
}) {
  return (
    <span className={cn("relative block", className)}>
      {plate && <span aria-hidden className="absolute inset-0 translate-x-2 translate-y-2" style={{ background: INK[ink] }} />}
      <span className="print-photo relative block size-full overflow-hidden border-2 border-riso-ink" style={{ background: src ? "#e9e2d2" : INK[ink] }}>
        {src && <Image src={src} alt="" fill sizes={sizes} className="object-cover" />}
        <span aria-hidden className="absolute inset-0 opacity-10 mix-blend-multiply" style={{ background: INK[ink] }} />
        <span aria-hidden className="print-dots absolute inset-0" />
        {children}
      </span>
    </span>
  );
}

export function exercisePhoto(image: string | null | undefined): string | null {
  return image ? exerciseImageUrl(image) : null;
}

export function foodPhoto(key: string | null | undefined): string | null {
  return key ? foodImageUrl(key) : null;
}

/** Fotoğraf ve kart köşelerindeki küçük mono etiket (siyah yarı saydam rozetlerin yerine) */
export function InkTag({ children, ink = "yellow", className }: { children: ReactNode; ink?: Ink | "ink"; className?: string }) {
  const bg = ink === "ink" ? "#1d1d2c" : INK[ink];
  const color = ink === "ink" ? "#fffaf0" : ON_INK[ink];
  return (
    <span className={cn("font-type inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-semibold uppercase", className)} style={{ background: bg, color }}>
      {children}
    </span>
  );
}

/** Damga: çerçeveli, hafif eğik mono yazı (durum etiketleri: kayıtlı, aktif, planlı...) */
export function Stamp({ children, ink = "blue", className }: { children: ReactNode; ink?: Ink; className?: string }) {
  return (
    <span
      className={cn("font-type inline-block -rotate-2 border-2 px-1.5 py-0.5 text-[11px] font-semibold uppercase mix-blend-multiply", className)}
      style={{ borderColor: INK[ink], color: ink === "yellow" ? "#8a6d00" : INK[ink] }}
    >
      {children}
    </span>
  );
}

/** Mürekkep bloğu: düz renkli alan, köşesinde başka mürekkeple basılmış daire (overprint) */
export function InkBlock({
  ink,
  shape,
  label,
  value,
  note,
  icon: Icon,
  progress,
}: {
  ink: Ink;
  shape?: Ink;
  label: string;
  value: ReactNode;
  note?: ReactNode;
  icon?: LucideIcon;
  /** 0–1; verilirse altta kesikli doluluk çubuğu */
  progress?: number | null;
}) {
  const overprint = shape ?? INK_ORDER[(INK_ORDER.indexOf(ink) + 1) % 3];
  const color = ON_INK[ink];
  return (
    <div className="relative overflow-hidden p-5" style={{ background: INK[ink], color }}>
      <span aria-hidden className="absolute -right-8 -bottom-10 size-32 rounded-full opacity-80 mix-blend-multiply" style={{ background: INK[overprint] }} />
      <div className="relative flex items-start justify-between gap-2">
        <p className="font-type text-xs uppercase">{label}</p>
        {Icon && <Icon className="size-4 shrink-0 opacity-80" aria-hidden />}
      </div>
      <p className="relative mt-3 text-4xl leading-none font-extrabold tracking-tight break-words tabular-nums sm:text-5xl">{value}</p>
      {note && <p className="font-type relative mt-2 text-xs">{note}</p>}
      {progress != null && (
        <div aria-hidden className="relative mt-4 grid grid-cols-10 gap-1">
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className="h-1.5" style={{ background: color, opacity: i < Math.round(Math.min(1, Math.max(0, progress)) * 10) ? 0.9 : 0.2 }} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Makro daireleri: üç saydam mürekkep dairesi üst üste biner; çap hedefe oranla büyür */
export function MacroOverprint({ items }: { items: { label: string; value: number; target: number; ink: Ink }[] }) {
  const positions = [
    { x: 38, y: 40 },
    { x: 62, y: 40 },
    { x: 50, y: 62 },
  ];
  return (
    <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
      <div className="relative mx-auto aspect-square w-full max-w-md">
        {items.map((m, i) => {
          const ratio = Math.min(m.target > 0 ? m.value / m.target : 0, 1.2);
          const size = 22 + ratio * 34;
          const p = positions[i];
          return (
            <span
              key={m.label}
              aria-hidden
              className="absolute rounded-full mix-blend-multiply"
              style={{ background: INK[m.ink], width: `${size}%`, height: `${size}%`, left: `${p.x - size / 2}%`, top: `${p.y - size / 2}%`, opacity: 0.9 }}
            />
          );
        })}
        {/* Hedef çemberleri: kesikli çizgi, dairenin tam dolu halini gösterir */}
        {items.map((m, i) => {
          const p = positions[i];
          return (
            <span
              key={`${m.label}-target`}
              aria-hidden
              className="absolute rounded-full border-2 border-dashed border-riso-ink/40"
              style={{ width: "56%", height: "56%", left: `${p.x - 28}%`, top: `${p.y - 28}%` }}
            />
          );
        })}
      </div>
      <ul className="space-y-4">
        {items.map((m) => (
          <li key={m.label} className="flex items-center gap-3">
            <span className="size-5 rounded-full mix-blend-multiply" style={{ background: INK[m.ink] }} />
            <span>
              <span className="block text-xl font-extrabold">{m.label}</span>
              <span className="font-type text-sm">
                {Math.round(m.value)} / {m.target} g · %{m.target ? Math.round((m.value / m.target) * 100) : 0}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Mono bağlantı: ok ve vurgulayıcı alt çizgi */
export function TypeLink({ href, children, ink = "yellow" }: { href: string; children: ReactNode; ink?: Ink }) {
  return (
    <Link href={href} className="group font-type relative inline-block text-sm font-semibold">
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-2.5 mix-blend-multiply transition-all group-hover:h-full" style={{ background: INK[ink] }} />
      <span className="relative">→ {children}</span>
    </Link>
  );
}

/** 28 günlük takvim: haftalar satır, günler kutu; geçen günler mavi, bugün pembe daireyle işaretli */
export function CycleCalendar({ day, total, weekLabel }: { day: number; total: number; weekLabel: (n: number) => string }) {
  const weeks = Math.ceil(total / 7);
  return (
    <div className="space-y-2">
      {Array.from({ length: weeks }, (_, w) => (
        <div key={w} className="grid grid-cols-[5.5rem_repeat(7,1fr)] items-center gap-1.5">
          <span className="font-type text-xs uppercase">{weekLabel(w + 1)}</span>
          {Array.from({ length: 7 }, (_, d) => {
            const n = w * 7 + d + 1;
            const past = n < day;
            const today = n === day;
            return (
              <span key={d} aria-current={today ? "date" : undefined} className="font-type relative flex aspect-square items-center justify-center border border-riso-ink/40 text-xs">
                {past && <span aria-hidden className="absolute inset-1 mix-blend-multiply" style={{ background: INK.blue, opacity: 0.55 }} />}
                {today && <span aria-hidden className="absolute -inset-1 rounded-full mix-blend-multiply" style={{ background: INK.pink }} />}
                <span className="relative">{n}</span>
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}
