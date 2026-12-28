import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";
import { exerciseImageUrl } from "@/domain/training/exercise-media";
import { foodImageUrl } from "@/components/food-thumb";
import { cn } from "@/lib/utils";

/**
 * Sade tema: nötr zemin, tek vurgu rengi (yeşil) ve iki yardımcı ton.
 * Tonlar yalnızca veriyi ayırt etmek için kullanılır (makrolar, öğünler, günler).
 */
// Tema değişkeninden okunur (kobalt paletinde farklı tonlar); tanımlı değilse varsayılan renk
export const TONE = {
  green: "var(--tone-green, #10b981)",
  blue: "var(--tone-blue, #3b82f6)",
  amber: "var(--tone-amber, #f59e0b)",
  violet: "var(--tone-violet, #8b5cf6)",
} as const;
export type Tone = keyof typeof TONE;
export const TONE_ORDER: Tone[] = ["green", "blue", "amber"];
/** Açık zemin (ikon kutuları, rozetler) */
// Tema değişkeninden okunur (koyu temada saydam ton); tanımlı değilse açık tema rengi
export const TONE_SOFT: Record<Tone, string> = {
  green: "var(--tone-green-soft, #ecfdf5)",
  blue: "var(--tone-blue-soft, #eff6ff)",
  amber: "var(--tone-amber-soft, #fffbeb)",
  violet: "var(--tone-violet-soft, #f5f3ff)",
};
/** Açık zemin üstünde okunaklı yazı rengi */
export const TONE_TEXT: Record<Tone, string> = {
  green: "var(--tone-green-text, #047857)",
  blue: "var(--tone-blue-text, #1d4ed8)",
  amber: "var(--tone-amber-text, #b45309)",
  violet: "var(--tone-violet-text, #6d28d9)",
};

/** Sayfa gövdesi: bölümler arası eşit boşluk */
export function Page({ children }: { children: ReactNode }) {
  return <main className="space-y-10">{children}</main>;
}

/** Düz başlık / büyük sayı (eski çift renkli baskı başlığının yerine) */
export function Heading({
  children,
  as: Tag = "span",
  className,
  id,
}: {
  children: ReactNode;
  as?: "h1" | "h2" | "h3" | "span" | "p";
  className?: string;
  id?: string;
}) {
  return (
    <Tag id={id} className={cn("tracking-tight", className)}>
      {children}
    </Tag>
  );
}

/** Fotoğraf: doğal renk, yuvarlak köşe; fotoğraf yoksa açık gri zemin */
export function Photo({
  src,
  className,
  sizes = "(min-width: 1024px) 25vw, 100vw",
  children,
}: {
  src: string | null;
  className?: string;
  sizes?: string;
  children?: ReactNode;
}) {
  return (
    <span className={cn("relative block overflow-hidden rounded-lg bg-muted", className)}>
      {src && <Image src={src} alt="" fill sizes={sizes} unoptimized={src.startsWith("https://images.unsplash.com/")} className="object-cover" />}
      {children}
    </span>
  );
}

export function exercisePhoto(image: string | null | undefined): string | null {
  return image ? exerciseImageUrl(image) : null;
}

export function foodPhoto(key: string | null | undefined): string | null {
  return key ? foodImageUrl(key, 800) : null;
}

/** Küçük etiket (fotoğraf köşesi, gün adı vb.) */
export function Tag({ children, tone, className }: { children: ReactNode; tone?: Tone | "dark"; className?: string }) {
  const style =
    tone === "dark"
      ? { background: "rgb(24 24 27 / 0.8)", color: "#fff" }
      : tone
        ? { background: TONE_SOFT[tone], color: TONE_TEXT[tone] }
        : undefined;
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium", !tone && "bg-muted text-muted-foreground", className)}
      style={style}
    >
      {children}
    </span>
  );
}

/** Durum rozeti: aktif, arşiv, erken değişti... */
export function StatusPill({ children, tone, className }: { children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <span
      className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", !tone && "bg-muted text-muted-foreground", className)}
      style={tone ? { background: TONE_SOFT[tone], color: TONE_TEXT[tone] } : undefined}
    >
      {children}
    </span>
  );
}

/** Özet kutusu: etiket, büyük değer, kısa not ve isteğe bağlı ince doluluk çubuğu */
export function StatTile({
  tone = "green",
  label,
  value,
  note,
  icon: Icon,
  progress,
}: {
  tone?: Tone;
  label: string;
  value: ReactNode;
  note?: ReactNode;
  icon?: LucideIcon;
  /** 0–1 */
  progress?: number | null;
}) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          {/* İkon yoksa (makrolar) yalnızca renk noktası: grafiklerdeki renkle aynı */}
          {!Icon && <span aria-hidden className="size-2.5 rounded-full" style={{ background: TONE[tone] }} />}
          {label}
        </p>
        {Icon && (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg" style={{ background: TONE_SOFT[tone], color: TONE_TEXT[tone] }}>
            <Icon className="size-4" aria-hidden />
          </span>
        )}
      </div>
      <p className="stat-value mt-2 text-3xl font-semibold tracking-tight break-words tabular-nums">{value}</p>
      {note && <p className="mt-1 text-sm text-muted-foreground">{note}</p>}
      {progress != null && (
        <div aria-hidden className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="bar-fill h-full rounded-full" style={{ width: `${Math.min(1, Math.max(0, progress)) * 100}%`, background: TONE[tone] }} />
        </div>
      )}
    </div>
  );
}

/** Ok işaretli metin bağlantısı */
export function TextLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline", className)}>
      {children}
      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

/** 28 günlük döngü: geçen günler açık yeşil, bugün dolu yeşil */
export function CycleCalendar({ day, total, weekLabel, className }: { day: number; total: number; weekLabel: (n: number) => string; className?: string }) {
  const weeks = Math.ceil(total / 7);
  return (
    // Bulunduğu kart uzunsa haftalar dikeyde yayılır (yanındaki kartla aynı boyda durur)
    <div className={cn("flex flex-col gap-1.5", className)}>
      {Array.from({ length: weeks }, (_, w) => (
        <div key={w} className="grid min-h-9 flex-1 grid-cols-[4.5rem_repeat(7,1fr)] items-stretch gap-1.5">
          <span className="self-center text-xs text-muted-foreground">{weekLabel(w + 1)}</span>
          {Array.from({ length: 7 }, (_, d) => {
            const n = w * 7 + d + 1;
            const past = n < day;
            const today = n === day;
            return (
              <span
                key={d}
                aria-current={today ? "date" : undefined}
                className={cn(
                  "flex items-center justify-center rounded-md text-xs tabular-nums",
                  today ? "bg-primary font-semibold text-primary-foreground" : past ? "bg-tone-green-soft text-tone-green-text" : "bg-muted text-muted-foreground",
                )}
              >
                {n}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}
