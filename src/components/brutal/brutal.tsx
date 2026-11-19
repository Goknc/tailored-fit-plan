import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Brutalist konsept: ham ızgara, görünür kenarlar, eşit genişlikli yazı, köşe ve gölge yok.
 * Sayfa içeriği bu sarmalın içinde kendi yapısını kurar (Panel/StatCard kullanılmaz).
 */
export function BrutalPage({ children }: { children: ReactNode }) {
  return (
    <main className="brutal -mx-4 -my-6 min-h-svh sm:-mx-6 lg:-mx-10 lg:-my-8">
      {children}
    </main>
  );
}

/** Üst bilgi şeridi: eğik çizgiyle ayrılmış büyük harf meta bilgiler */
export function Strip({ items, className }: { items: ReactNode[]; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 border-b-[3px] border-black px-4 py-2 text-[11px] font-bold tracking-[0.15em] uppercase sm:px-6 lg:px-10", className)}>
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-3">
          {i > 0 && <span aria-hidden>/</span>}
          {item}
        </span>
      ))}
    </div>
  );
}

/** Izgara hücresi: üstte küçük etiket, altında içerik; komşu hücrelerle kenar paylaşır */
export function Cell({
  label,
  children,
  className,
  invert = false,
}: {
  label?: ReactNode;
  children: ReactNode;
  className?: string;
  invert?: boolean;
}) {
  return (
    <section className={cn("-mr-[3px] -mb-[3px] border-[3px] border-black p-4 sm:p-5", invert && "bg-black text-[#efede6]", className)}>
      {label && <p className="mb-3 text-[11px] font-bold tracking-[0.18em] uppercase opacity-70">{label}</p>}
      {children}
    </section>
  );
}

/** Metin ilerleme çubuğu: █ dolu, ░ boş; hedef aşılırsa son karakter "!" */
export function AsciiBar({ value, target, width = 24, className }: { value: number; target: number; width?: number; className?: string }) {
  const ratio = target > 0 ? value / target : 0;
  const filled = Math.min(width, Math.round(Math.min(ratio, 1) * width));
  return (
    <span aria-hidden className={cn("tracking-[-0.05em] whitespace-nowrap", className)}>
      [{"█".repeat(filled)}
      {"░".repeat(width - filled)}]{ratio > 1 ? "!" : ""}
    </span>
  );
}

/** Yüzde, en yakın tam sayıya */
export function percent(value: number, target: number): string {
  return target > 0 ? `${Math.round((value / target) * 100)}%` : "—";
}

/** Blok bağlantı: tam genişlik, kalın kenar, üzerine gelince renkler ters döner */
export function BlockLink({ href, children, accent = false }: { href: string; children: ReactNode; accent?: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex items-center justify-between border-[3px] border-black px-5 py-4 font-display text-xl uppercase transition-colors hover:bg-black hover:text-[#c6ff00]",
        accent && "bg-[#c6ff00]",
      )}
    >
      <span>{children}</span>
      <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
    </Link>
  );
}

/** Noktalı önderli satır (fiş gibi): solda metin, sağda değer */
export function LeaderRow({ left, right, className }: { left: ReactNode; right: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-baseline gap-2", className)}>
      <span className="shrink-0">{left}</span>
      <span aria-hidden className="min-w-4 flex-1 translate-y-[-3px] border-b-2 border-dotted border-current opacity-50" />
      <span className="shrink-0 tabular-nums">{right}</span>
    </div>
  );
}

/** Sayfanın altında sürekli kayan durum bandı */
export function Ticker({ text }: { text: string }) {
  const line = `${text}  ✳  `;
  return (
    <div aria-hidden className="overflow-hidden border-y-[3px] border-black bg-[#c6ff00] py-2 text-sm font-bold uppercase">
      <div className="brutal-marquee flex w-max whitespace-pre">
        <span>{line.repeat(8)}</span>
        <span>{line.repeat(8)}</span>
      </div>
    </div>
  );
}
