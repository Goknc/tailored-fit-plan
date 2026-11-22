import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Sayfayı 90'lar hip-hop temasına alan sarmal: asfalt zemin içerik alanını kaplar */
export function HipHopPage({ children }: { children: ReactNode }) {
  return (
    <main className="hiphop -mx-4 -my-6 min-h-svh px-4 py-8 sm:-mx-6 sm:px-6 lg:-mx-10 lg:-my-8 lg:px-12 lg:py-10">
      <div className="mx-auto max-w-[96rem] space-y-14">{children}</div>
    </main>
  );
}

/** Graffiti başlık: sprey yazı, altında boya damlaları */
export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("relative inline-block", className)}>
      <h1 className="spray font-graffiti text-[clamp(3.5rem,8vw,7.5rem)] leading-[0.9] font-normal">{children}</h1>
      <svg aria-hidden viewBox="0 0 300 40" className="absolute -bottom-7 left-6 h-10 w-72">
        {/* Boya damlaları: yazıdan sarkan, ucu yuvarlak sızıntılar */}
        {[20, 58, 110, 150, 205, 248].map((x, i) => {
          const len = 14 + (i % 3) * 8;
          return (
            <path
              key={x}
              d={`M${x - 4} -6 L${x - 3} ${len} Q${x} ${len + 9} ${x + 3} ${len} L${x + 4} -6 Z`}
              fill="#f5c518"
              stroke="#17151b"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          );
        })}
      </svg>
    </div>
  );
}

/** Tuğla duvar paneli */
export function BrickWall({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn("brick-wall relative overflow-hidden rounded-lg border-4 border-[#2a0f0b] p-6 shadow-[0_20px_40px_-20px_rgb(0_0_0/0.8)] sm:p-10", className)}>
      {children}
    </section>
  );
}

/** Etiket bağlantı: eğik, kalın kontur, sticker bombing gibi */
export function StickerLink({ href, children, color = "gold", tilt = -2 }: { href: string; children: ReactNode; color?: "gold" | "teal" | "pink"; tilt?: number }) {
  const bg = { gold: "bg-hh-gold", teal: "bg-hh-teal", pink: "bg-hh-pink text-white" }[color];
  return (
    <Link
      href={href}
      className={cn("inline-block border-[3px] border-hh-asphalt px-4 py-2 font-sign text-lg text-hh-asphalt shadow-[4px_4px_0_#17151b] transition-transform hover:-translate-y-1 hover:rotate-0", bg)}
      style={{ transform: `rotate(${tilt}deg)` }}
    >
      {children}
    </Link>
  );
}

/** Teyp (boombox): kulp, iki hoparlör, ortada LCD ekran (değer) ve ekolayzır (makro çubukları) */
export function Boombox({ value, label, bars }: { value: ReactNode; label: string; bars: { label: string; ratio: number; color: string }[] }) {
  const speaker = (
    <div className="speaker-pulse relative flex size-32 items-center justify-center rounded-full bg-[radial-gradient(circle,#2b2b2b_0_18%,#111_19%_40%,#3a3a3a_41%_44%,#151515_45%_70%,#444_71%_73%,#1d1d1d_74%)] shadow-[inset_0_0_0_6px_#555] sm:size-40">
      <span className="size-6 rounded-full bg-[#5a5a5a] shadow-[inset_0_2px_4px_#000]" />
    </div>
  );
  return (
    <div className="relative mx-auto w-full max-w-xl">
      {/* Kulp */}
      <div aria-hidden className="mx-auto h-8 w-2/3 rounded-t-2xl border-[10px] border-b-0 border-[#3a3a3a]" />
      <div className="rounded-2xl border-4 border-[#0d0d0d] bg-[linear-gradient(180deg,#c9c9c9,#8d8d8d)] p-4 shadow-[0_20px_40px_-15px_rgb(0_0_0/0.9)]">
        <div className="flex items-center justify-between gap-3">
          {speaker}
          <div className="flex min-w-0 flex-1 flex-col items-center gap-3">
            {/* LCD */}
            <div className="w-full rounded-md border-2 border-[#222] bg-[#9bbf6a] px-3 py-2 text-center text-[#1d2b12] shadow-[inset_0_2px_6px_rgb(0_0_0/0.4)]">
              <p className="font-sign text-3xl leading-none tabular-nums sm:text-4xl">{value}</p>
              <p className="mt-1 text-[10px] font-bold tracking-widest uppercase">{label}</p>
            </div>
            {/* Ekolayzır */}
            <div className="flex h-20 w-full items-end justify-center gap-2 rounded-md bg-[#111] px-2 pb-2">
              {bars.map((b, i) => (
                <div key={b.label} className="flex h-full flex-col items-center justify-end gap-1">
                  <div
                    className="eq-bar w-5 rounded-sm"
                    style={{ height: `${Math.max(8, Math.min(b.ratio, 1) * 100)}%`, background: b.color, animationDelay: `${i * 0.15}s` }}
                  />
                  <span className="text-[9px] font-bold text-white/70">{b.label}</span>
                </div>
              ))}
            </div>
            <div aria-hidden className="flex gap-1.5">
              {["◀◀", "▶", "■", "▶▶"].map((k) => (
                <span key={k} className="rounded-sm border border-[#333] bg-[#222] px-2 py-0.5 text-[10px] text-white/70">{k}</span>
              ))}
            </div>
          </div>
          {speaker}
        </div>
      </div>
    </div>
  );
}

/** Kaset bant: renkli gövde, el yazısı etiket, dönen makaralar */
export function Cassette({ side, title, value, note, color }: { side: string; title: string; value: ReactNode; note?: ReactNode; color: string }) {
  return (
    <div className="rounded-xl border-4 border-[#0d0d0d] p-3 shadow-[6px_6px_0_#0d0d0d]" style={{ background: color }}>
      <div className="rounded-md bg-hh-cream px-3 pt-2 pb-3 text-hh-asphalt">
        <div className="flex items-baseline justify-between border-b-2 border-dashed border-hh-asphalt/30 pb-1">
          <span className="font-sign text-xs">{side}</span>
          <span className="font-tape text-lg leading-none">{title}</span>
        </div>
        <p className="mt-2 font-sign text-3xl leading-none tabular-nums">{value}</p>
        {note && <p className="mt-1 font-tape text-base leading-tight">{note}</p>}
      </div>
      {/* Makara penceresi */}
      <div className="mx-auto mt-3 flex h-10 w-4/5 items-center justify-between rounded-full bg-[#1d1d1d] px-3">
        {[0, 1].map((i) => (
          <span key={i} className="spin flex size-7 items-center justify-center rounded-full border-4 border-dotted border-white/80 bg-[#3a2a1a]">
            <span className="size-2 rounded-full bg-white/80" />
          </span>
        ))}
      </div>
    </div>
  );
}

/** Plak: oluklu siyah disk, renkli orta etiket; yavaşça döner */
export function Vinyl({ label, sub, color = "#ff2e88", size = 260, className }: { label: string; sub?: string; color?: string; size?: number; className?: string }) {
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      {/* Oluklar ve ışık yansıması döner; etiket okunur kalsın diye sabit */}
      <div className="absolute inset-0 rounded-full bg-[repeating-radial-gradient(circle,#111_0_2px,#1c1c1c_2px_4px)] shadow-[0_20px_40px_-15px_rgb(0_0_0/0.9)]">
        <span aria-hidden className="spin-slow absolute inset-0 rounded-full bg-[conic-gradient(from_30deg,transparent_0_40deg,rgb(255_255_255/0.12)_50deg,transparent_70deg_220deg,rgb(255_255_255/0.08)_235deg,transparent_255deg)]" />
      </div>
      <div className="absolute inset-[33%] flex flex-col items-center justify-center rounded-full px-2 text-center" style={{ background: color }}>
        <span className="font-sign text-sm leading-tight text-hh-asphalt">{label}</span>
        {sub && <span className="mt-4 text-[9px] font-bold text-hh-asphalt/70">{sub}</span>}
        <span className="absolute size-3 rounded-full bg-hh-asphalt" />
      </div>
    </div>
  );
}

/** Şarkı listesi (albüm arka kapağı gibi): numara, ad, süre */
export function Tracklist({ side, tracks }: { side: string; tracks: { title: string; meta?: string; duration: string; href?: string; current?: boolean }[] }) {
  return (
    <div>
      <p className="mb-3 inline-block -rotate-1 bg-hh-gold px-2 font-sign text-hh-asphalt">{side}</p>
      <ol className="space-y-2">
        {tracks.map((tr, i) => {
          const row = (
            <span className={cn("flex items-baseline gap-3 border-b border-white/10 pb-2", tr.current && "text-hh-gold")}>
              <span className="w-7 shrink-0 font-sign text-hh-teal">{String(i + 1).padStart(2, "0")}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-bold">{tr.title}</span>
                {tr.meta && <span className="block text-sm text-muted-foreground">{tr.meta}</span>}
              </span>
              <span className="shrink-0 font-sign text-sm tabular-nums">{tr.duration}</span>
            </span>
          );
          return <li key={i}>{tr.href ? <Link href={tr.href} className="block transition-colors hover:text-hh-pink">{row}</Link> : row}</li>;
        })}
      </ol>
    </div>
  );
}

/** Albüm etiketi (kapak köşesindeki çıkartma gibi) */
export function Sticker({ top, value, bottom, className }: { top: string; value: ReactNode; bottom: string; className?: string }) {
  return (
    <div className={cn("inline-flex flex-col items-center border-4 border-white bg-hh-asphalt px-4 py-2 text-center text-white shadow-[5px_5px_0_#ff2e88]", className)}>
      <span className="font-sign text-[10px] tracking-widest">{top}</span>
      <span className="font-sign text-4xl leading-none">{value}</span>
      <span className="font-sign text-[10px] tracking-widest">{bottom}</span>
    </div>
  );
}

/** Altın zincir ayıracı */
export function GoldChain() {
  return (
    <div aria-hidden className="flex h-6 items-center overflow-hidden">
      <div className="h-4 w-full bg-[radial-gradient(ellipse_at_center,transparent_0_38%,#f5c518_40%_58%,#a87c00_60%_64%,transparent_66%)] bg-[length:28px_16px] bg-repeat-x" />
    </div>
  );
}
