import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Sayfayı holografik temaya alan sarmal: inci zemin ve kayan ışık lekeleri içerik alanını kaplar */
export function HoloPage({ children }: { children: ReactNode }) {
  return (
    <main className="holo -mx-4 -my-6 min-h-svh overflow-hidden px-4 py-8 sm:-mx-6 sm:px-6 lg:-mx-10 lg:-my-8 lg:px-12 lg:py-10">
      <div className="mx-auto max-w-[96rem] space-y-14">{children}</div>
    </main>
  );
}

/** Sabun köpüğü: yanardöner küre; içinde değer */
export function Bubble({ value, label, size = 280 }: { value: ReactNode; label: string; size?: number }) {
  return (
    <div className="relative mx-auto shrink-0" style={{ width: size, height: size }}>
      <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_200deg,#ffb3e0,#9fe9ff,#c7ffd9,#d9c2ff,#ffe0b3,#ffb3e0)] opacity-70 blur-[2px]" />
      <div className="absolute inset-[3px] rounded-full bg-[radial-gradient(circle_at_50%_55%,rgb(255_255_255/0.85),rgb(255_255_255/0.35)_60%,rgb(255_255_255/0.1))] backdrop-blur-md" />
      <span aria-hidden className="absolute top-[14%] left-[20%] h-[18%] w-[28%] -rotate-[25deg] rounded-full bg-white/90 blur-[1px]" />
      <span aria-hidden className="absolute right-[18%] bottom-[16%] h-[6%] w-[14%] -rotate-[25deg] rounded-full bg-white/70" />
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="chrome font-holo text-6xl leading-none font-extrabold sm:text-7xl">{value}</span>
        <span className="mt-2 font-holo text-xs tracking-[0.2em] text-muted-foreground uppercase">{label}</span>
      </div>
    </div>
  );
}

/** Prizma: soldan beyaz ışık girer, sağdan üç renkli huzme çıkar; huzme uzunluğu hedefe oranı */
export function Prism({ beams }: { beams: { label: string; value: number; target: number; color: string }[] }) {
  return (
    <div className="relative">
      <svg viewBox="0 0 640 260" className="w-full" aria-hidden>
        <defs>
          <linearGradient id="prism-glass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="1" stopColor="#d9d2ff" stopOpacity="0.55" />
          </linearGradient>
        </defs>
        {/* Gelen beyaz ışık */}
        <line x1="0" y1="140" x2="200" y2="130" stroke="#b9b0e6" strokeWidth="12" strokeLinecap="round" opacity="0.55" />
        <line x1="0" y1="140" x2="200" y2="130" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
        {/* Çıkan huzmeler */}
        {beams.map((b, i) => {
          const y = 80 + i * 55;
          const len = 120 + Math.min(b.value / b.target, 1.15) * 280;
          return (
            <g key={b.label}>
              <line x1="250" y1="128" x2={250 + len} y2={y} stroke={b.color} strokeWidth="14" strokeLinecap="round" opacity="0.85" />
              <line x1="250" y1="128" x2={250 + len} y2={y} stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
            </g>
          );
        })}
        <polygon points="200,210 260,50 320,210" fill="url(#prism-glass)" stroke="#b9b0e6" strokeWidth="3" />
        <polygon points="230,200 260,95 268,200" fill="#ffffff" opacity="0.4" />
      </svg>
      <ul className="mt-2 grid grid-cols-3 gap-3 text-center text-sm">
        {beams.map((b) => (
          <li key={b.label} className="glass rounded-2xl px-3 py-2">
            <span className="block font-holo text-lg font-semibold" style={{ color: b.color }}>
              {Math.round(b.value)}
            </span>
            <span className="text-muted-foreground">
              {b.label} / {b.target} g
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Hologram projektörü: alt kaide, yukarı açılan ışık konisi, içinde süzülen yazı ve tarama çizgileri */
export function Projector({ href, index, title, meta, children }: { href?: string; index: number; title: string; meta?: string; children?: ReactNode }) {
  const body = (
    <div className="group relative flex flex-col items-center">
      <div className="relative h-52 w-full">
        {/* Işık konisi */}
        <div className="absolute inset-x-[12%] top-0 bottom-3 [clip-path:polygon(0_0,100%_0,62%_100%,38%_100%)] bg-[linear-gradient(180deg,rgb(120_230_255/0.05),rgb(120_230_255/0.45))]" />
        <div className="scanlines absolute inset-x-[12%] top-0 bottom-3 [clip-path:polygon(0_0,100%_0,62%_100%,38%_100%)]" />
        {/* Hologram içerik */}
        <div className="flicker absolute inset-x-0 top-6 flex flex-col items-center text-center [text-shadow:0_0_12px_rgb(80_220_255/0.8)]">
          <span className="font-holo text-5xl font-extrabold text-[#2bb8e6]">{String(index).padStart(2, "0")}</span>
          <span className="mt-1 font-holo text-lg font-semibold text-[#1a7fa8]">{title}</span>
          {meta && <span className="text-xs text-[#1a7fa8]/80">{meta}</span>}
        </div>
      </div>
      {/* Kaide */}
      <div className="h-3 w-24 rounded-full bg-[radial-gradient(ellipse,#7fe8ff,#3aa0c9)] shadow-[0_0_20px_rgb(80_220_255/0.9)]" />
      <div className="mt-1 h-4 w-32 rounded-[50%] bg-[linear-gradient(180deg,#d8d6e6,#9a97b0)] shadow-[0_8px_16px_-6px_rgb(60_50_100/0.6)]" />
    </div>
  );
  return (
    <div>
      {href ? (
        <Link href={href} className="block transition-transform hover:-translate-y-1">
          {body}
        </Link>
      ) : (
        body
      )}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

/** CD diski: gökkuşağı yansımalı; içinde bulunulan hafta döner */
export function CdDisc({ label, sub, active, done }: { label: string; sub: string; active?: boolean; done?: boolean }) {
  return (
    <div className={cn("flex flex-col items-center gap-3", !active && !done && "opacity-50 grayscale")}>
      <div className="relative size-36">
        <div className={cn("absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,#e9e7f2,#ffc6e8,#c6f1ff,#e9e7f2,#d9ffe6,#e6d6ff,#e9e7f2)] shadow-[0_16px_30px_-16px_rgb(60_50_100/0.7)]", active && "spin-cd")}>
          <span aria-hidden className="absolute inset-0 rounded-full bg-[repeating-radial-gradient(circle,transparent_0_2px,rgb(255_255_255/0.25)_2px_3px)]" />
        </div>
        <div className="absolute inset-[34%] rounded-full border border-white bg-[#f3f1f8]" />
        <div className="absolute inset-[44%] rounded-full bg-[#cfcae0]" />
      </div>
      <span className={cn("font-holo text-sm font-semibold", active && "chrome")}>{label}</span>
      <span className="text-xs text-muted-foreground">{sub}</span>
    </div>
  );
}

/** Cam bağlantı hapı */
export function GlassLink({ href, children, primary = false }: { href: string; children: ReactNode; primary?: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        "rounded-full px-5 py-2.5 font-holo text-xs font-semibold tracking-wide transition-transform hover:-translate-y-0.5",
        primary ? "bg-[linear-gradient(100deg,#ff9ad5,#9be7ff,#c9a9ff)] text-[#1f1d2b] shadow-[0_10px_24px_-12px_rgb(120_80_200/0.8)]" : "glass",
      )}
    >
      {children}
    </Link>
  );
}
