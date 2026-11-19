import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Süslemede kullanılan hiyeroglifler (Unicode, Noto Sans Egyptian Hieroglyphs ile çizilir) */
export const GLYPH = {
  ankh: "\u{132F9}", // yaşam
  eye: "\u{13080}", // Horus'un gözü
  scarab: "\u{131A3}", // bok böceği (yeniden doğuş)
  sun: "\u{131F3}", // güneş
  djed: "\u{132BD}", // dayanıklılık
  feather: "\u{13184}", // Maat tüyü (denge)
  reed: "\u{131CB}",
  water: "\u{13216}",
} as const;

const FRIEZE = [GLYPH.ankh, GLYPH.eye, GLYPH.djed, GLYPH.scarab, GLYPH.sun, GLYPH.feather, GLYPH.water, GLYPH.reed];

/** 1–9 için Mısır sayı işaretleri (dikey çizgiler); daha büyükse sayının kendisi */
export function egyptianNumeral(n: number): string {
  return n >= 1 && n <= 9 ? String.fromCodePoint(0x133fa + n - 1) : String(n);
}

/** Hiyeroglif şeridi: tapınak duvarındaki friz gibi tekrarlanan işaretler */
export function GlyphFrieze({ className, repeat = 6 }: { className?: string; repeat?: number }) {
  return (
    <div aria-hidden className={cn("overflow-hidden font-glyph text-2xl leading-none whitespace-nowrap text-gold/70 select-none", className)}>
      {Array.from({ length: repeat }, () => FRIEZE.join(" ")).join("   ")}
    </div>
  );
}

/**
 * Kartuş: firavun adlarının yazıldığı oval çerçeve. Çift altın kontur, sağ uçta bağ çizgisi;
 * içinde ad ve önünde kısa bir hiyeroglif dizisi.
 */
export function Cartouche({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("relative inline-flex items-center", className)}>
      <span className="inline-flex items-center gap-3 rounded-full border-2 border-gold px-6 py-2 shadow-[inset_0_0_0_4px_#0f1f4a,inset_0_0_0_5px_#d4a73a]">
        <span aria-hidden className="font-glyph text-2xl text-gold">
          {GLYPH.ankh}
          {GLYPH.sun}
        </span>
        {children}
      </span>
      <span aria-hidden className="ml-1 h-12 w-1.5 rounded-sm bg-gold" />
    </span>
  );
}

/** Güneş diski (Ra): altın disk, çevresinde ışınlar; ortada büyük değer ve etiket */
export function SunDisk({ value, label, size = 200, className }: { value: ReactNode; label: string; size?: number; className?: string }) {
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <div
        aria-hidden
        className="absolute inset-0 rounded-full opacity-70 [background:repeating-conic-gradient(from_0deg,rgb(212_167_58/0.55)_0deg_4deg,transparent_4deg_12deg)] [mask:radial-gradient(circle,transparent_44%,#000_46%,#000_70%,transparent_71%)]"
      />
      <div className="absolute inset-[18%] flex flex-col items-center justify-center rounded-full border-2 border-[#fbe7a1] bg-[radial-gradient(circle_at_35%_30%,#fbe7a1,#d4a73a_45%,#8a6420)] text-center text-[#2a1c0c] shadow-[0_0_40px_rgb(212_167_58/0.5)]">
        <span className="font-egypt text-3xl leading-none font-black">{value}</span>
        <span className="mt-1 px-2 font-egypt text-[10px] font-bold tracking-[0.18em] uppercase">{label}</span>
      </div>
    </div>
  );
}

/**
 * Tapınak girişi gibi sayfa başı: üstte ve altta hiyeroglif frizi, iki yanda papirüs
 * sütunları; ortada kartuş içinde başlık, alt metin ve eylemler; sağda güneş diski.
 */
export function TempleHeader({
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
  const column = (
    <div aria-hidden className="hidden w-5 shrink-0 rounded-sm bg-[repeating-linear-gradient(90deg,#9c7424_0_2px,#d4a73a_2px_6px)] opacity-80 md:block" />
  );
  return (
    <header className="relative overflow-hidden rounded-[4px] border-2 border-gold/70 bg-[#0b1838]/80 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.8)]">
      <GlyphFrieze className="border-b border-gold/40 bg-[#0b1838] px-4 py-2" />
      <div className="flex gap-6 p-6 sm:p-8">
        {column}
        <div className="flex min-w-0 flex-1 flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-4">
            {kicker && <p className="font-egypt text-xs font-bold tracking-[0.3em] text-faience uppercase">{kicker}</p>}
            <h1 className="text-3xl font-black sm:text-4xl">
              <Cartouche>
                <span className="gold-text">{title}</span>
              </Cartouche>
            </h1>
            {subtitle && <p className="max-w-xl text-sm leading-relaxed text-papyrus/80">{subtitle}</p>}
            {actions && <div className="flex flex-wrap gap-3 pt-1">{actions}</div>}
          </div>
          {aside}
        </div>
        {column}
      </div>
      <GlyphFrieze className="border-t border-gold/40 bg-[#0b1838] px-4 py-2 [direction:rtl]" />
    </header>
  );
}

/**
 * Sayfayı Mısır temasına alan sarmal: lacivert "mezar tavanı" zemin içerik alanının
 * tamamını kaplar (layout'un iç boşluğunu taşar).
 */
export function EgyptPage({ children }: { children: ReactNode }) {
  return (
    <main className="egypt -mx-4 -my-6 min-h-svh space-y-6 px-4 py-6 sm:-mx-6 sm:px-6 lg:-mx-10 lg:-my-8 lg:px-10 lg:py-8">
      {children}
    </main>
  );
}
