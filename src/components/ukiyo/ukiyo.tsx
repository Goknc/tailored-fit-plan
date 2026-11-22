import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Sayfayı ukiyo-e temasına alan sarmal: washi zemin içerik alanını kaplar */
export function UkiyoPage({ children }: { children: ReactNode }) {
  return (
    <main className="ukiyo -mx-4 -my-6 min-h-svh space-y-10 px-4 py-8 sm:-mx-6 sm:px-6 lg:-mx-10 lg:-my-8 lg:px-12 lg:py-10">
      {children}
    </main>
  );
}

/** Büyük dalga sahnesi (Hokusai'ye gönderme): şeftali gökyüzü, uzakta Fuji, kıvrılan dalga, köpük pençeleri */
export function WaveScene({ className }: { className?: string }) {
  // Köpük pençeleri dalganın ucunda (tepe kıvrımı boyunca), birkaç sıçrama damlası üstte
  const claws = [
    { x: 585, y: 104, r: 9 },
    { x: 608, y: 96, r: 8 },
    { x: 632, y: 92, r: 9 },
    { x: 656, y: 94, r: 8 },
    { x: 678, y: 102, r: 9 },
    { x: 695, y: 116, r: 7 },
    { x: 703, y: 134, r: 8 },
    { x: 700, y: 152, r: 6 },
    { x: 600, y: 74, r: 4 },
    { x: 640, y: 66, r: 5 },
    { x: 676, y: 76, r: 4 },
  ];
  return (
    <svg viewBox="0 0 900 360" preserveAspectRatio="xMidYMid slice" className={cn("h-full w-full", className)} aria-hidden>
      <defs>
        <linearGradient id="uk-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3dcc0" />
          <stop offset="1" stopColor="#efe4cc" />
        </linearGradient>
      </defs>
      <rect width="900" height="360" fill="url(#uk-sky)" />
      {/* Güneş */}
      <circle cx="760" cy="80" r="42" fill="#c4391d" opacity="0.9" />
      {/* Bulut bantları */}
      <path d="M560 120 q30 -18 60 0 t60 0 t60 0 t60 0" fill="none" stroke="#e8b4b0" strokeWidth="10" strokeLinecap="round" opacity="0.7" />
      {/* Fuji */}
      <path d="M150 300 L270 170 L390 300 Z" fill="#24507a" />
      <path d="M232 212 L270 170 L308 212 l-14 -8 -12 10 -12 -10 -12 10 -12 -10 Z" fill="#f5ecd8" />
      {/* Arka dalgalar */}
      <path d="M0 300 C120 260 200 320 320 290 S520 250 640 290 S820 320 900 280 L900 360 L0 360 Z" fill="#1f3a5f" />
      {/* Büyük dalga gövdesi */}
      <path
        d="M380 360 C400 250 450 150 560 110 C650 80 720 120 700 170 C690 200 650 205 640 180 C632 160 660 150 670 160 C650 130 590 140 560 190 C520 260 560 330 640 360 Z"
        fill="#24507a"
        stroke="#1c1a17"
        strokeWidth="3"
      />
      {/* Dalganın iç çizgileri */}
      <path d="M430 360 C440 280 480 200 560 160" fill="none" stroke="#f5ecd8" strokeWidth="4" opacity="0.7" />
      <path d="M470 360 C480 300 510 240 570 200" fill="none" stroke="#f5ecd8" strokeWidth="3" opacity="0.5" />
      {/* Köpük pençeleri */}
      {claws.map((c, i) => (
        <circle key={i} cx={c.x} cy={c.y} r={c.r} fill="#f5ecd8" stroke="#1c1a17" strokeWidth="2" />
      ))}
      {/* Ön köpük */}
      <path d="M0 340 q25 -16 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" fill="none" stroke="#f5ecd8" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/** Kırmızı Fuji sahnesi (Hokusai'nin "Gaifū kaisei"sine gönderme): büyük kızıl dağ, mavi gök, bulut sırası */
export function RedFujiScene({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 900 360" preserveAspectRatio="xMidYMid slice" className={cn("h-full w-full", className)} aria-hidden>
      <defs>
        <linearGradient id="uk-blue" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f3a5f" />
          <stop offset="0.6" stopColor="#6f93b3" />
          <stop offset="1" stopColor="#efe4cc" />
        </linearGradient>
      </defs>
      <rect width="900" height="360" fill="url(#uk-blue)" />
      {[60, 95, 130].map((y, i) => (
        <path key={y} d={`M${40 + i * 30} ${y} q40 -16 80 0 t80 0 t80 0`} fill="none" stroke="#f5ecd8" strokeWidth="9" strokeLinecap="round" opacity="0.8" />
      ))}
      <path d="M120 360 L470 90 C485 80 495 80 510 90 L860 360 Z" fill="#b53a22" />
      <path d="M440 115 L470 90 C485 80 495 80 510 90 L540 115 l-18 -6 -14 14 -16 -12 -16 12 -14 -12 Z" fill="#f5ecd8" />
      <path d="M120 360 C300 330 600 330 860 360 Z" fill="#2c4a2a" opacity="0.9" />
      {Array.from({ length: 18 }, (_, i) => (
        <path key={i} d={`M${140 + i * 40} 352 l8 -20 8 20 Z`} fill="#1c3320" />
      ))}
    </svg>
  );
}

/** Tanzaku: baskıların köşesindeki dikey başlık şeridi */
export function Tanzaku({ title, sub, className }: { title: string; sub?: string; className?: string }) {
  return (
    <div className={cn("flex gap-2 border-2 border-sumi bg-[#f5ecd8] px-2 py-3 shadow-[3px_3px_0_rgb(28_26_23/0.25)]", className)}>
      <span className="font-brush text-2xl leading-none [writing-mode:vertical-rl]">{title}</span>
      {sub && <span className="text-xs leading-none tracking-[0.2em] [writing-mode:vertical-rl]">{sub}</span>}
    </div>
  );
}

/** Hanko: vermilyon mühür; içinde değer ve küçük etiket */
export function Hanko({ value, label, size = 128, className }: { value: ReactNode; label: string; size?: number; className?: string }) {
  return (
    <div
      className={cn("flex flex-col items-center justify-center border-[5px] border-[#f5ecd8] bg-vermillion text-center text-[#f5ecd8] outline-[3px] outline-vermillion", className)}
      style={{ width: size, height: size }}
    >
      <span className="text-3xl leading-none font-extrabold">{value}</span>
      <span className="mt-1 text-[10px] tracking-[0.2em]">{label}</span>
    </div>
  );
}

/** Baskı çerçevesi: koyu ahşap kenar, içte sahne; üstüne tanzaku ve hanko yerleşir */
export function Print({ scene, tanzaku, seal, caption, actions }: { scene: ReactNode; tanzaku: ReactNode; seal: ReactNode; caption?: ReactNode; actions?: ReactNode }) {
  return (
    <section className="space-y-4">
      <div className="relative overflow-hidden border-[10px] border-wood bg-washi shadow-[0_18px_40px_-18px_rgb(61_43_28/0.7)]">
        <div className="h-64 sm:h-80 lg:h-[22rem]">{scene}</div>
        <div className="absolute top-4 left-4">{tanzaku}</div>
        <div className="absolute right-6 bottom-6 -rotate-6">{seal}</div>
      </div>
      {(caption || actions) && (
        <div className="flex flex-col gap-4 border-b border-sumi/30 pb-4 md:flex-row md:items-end md:justify-between">
          {caption && <p className="max-w-2xl text-lg">{caption}</p>}
          {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
        </div>
      )}
    </section>
  );
}

/** Fırça vuruşu altı çizili metin bağlantısı */
export function BrushLink({ href, children, red = false }: { href: string; children: ReactNode; red?: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        "relative px-1 text-base font-bold after:absolute after:inset-x-0 after:-bottom-0.5 after:h-2 after:-skew-x-12 after:rounded-full after:opacity-60 after:transition-all hover:after:h-3",
        red ? "text-vermillion after:bg-vermillion/50" : "text-indigo after:bg-prussian/40",
      )}
    >
      {children}
    </Link>
  );
}

/** Byōbu (katlanır paravan): yan yana dikey paneller, aralarında katlanma çizgisi */
export function Byobu({ panels }: { panels: { label: string; value: ReactNode; hint?: ReactNode }[] }) {
  return (
    <div className="grid grid-cols-2 border-[6px] border-wood bg-wood shadow-[0_14px_30px_-16px_rgb(61_43_28/0.7)] md:grid-cols-4">
      {panels.map((p, i) => (
        <div
          key={p.label}
          className={cn(
            "relative flex min-h-44 gap-4 border-wood/70 p-5 md:border-l-2 md:first:border-l-0",
            i % 2 ? "bg-[#ead9b6]" : "bg-[#f3e6c9]",
          )}
        >
          <span className="font-brush text-lg leading-none text-vermillion [writing-mode:vertical-rl]">{p.label}</span>
          <div className="flex flex-1 flex-col justify-end">
            <p className="text-4xl leading-none font-extrabold tabular-nums">{p.value}</p>
            {p.hint && <p className="mt-2 text-xs text-muted-foreground">{p.hint}</p>}
          </div>
          <span aria-hidden className="absolute top-2 right-3 text-xs text-sumi/40">{["壱", "弐", "参", "肆"][i]}</span>
        </div>
      ))}
    </div>
  );
}

/** Bölüm başlığı: solda dikey yazı ve kırmızı nokta, sağda içerik (rulo gibi) */
export function ScrollSection({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("grid gap-6 border-t border-sumi/30 pt-6 md:grid-cols-[3.5rem_1fr]", className)}>
      <h2 className="flex items-center gap-3 text-2xl md:flex-col md:items-start md:[writing-mode:vertical-rl]">
        <span aria-hidden className="size-3 rounded-full bg-vermillion" />
        {title}
      </h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** Tōkaidō yolu: duraklar yatay bir yolda; her durakta numara, ad ve alt içerik */
export function Tokaido({ stations }: { stations: { key: string; title: string; meta?: string; href?: string; body?: ReactNode }[] }) {
  return (
    <ol className="relative grid gap-8 sm:grid-cols-2 lg:grid-flow-col lg:grid-cols-none lg:auto-cols-fr">
      <span aria-hidden className="absolute top-6 right-6 left-6 hidden border-t-[3px] border-dashed border-wood/60 lg:block" />
      {stations.map((s, i) => {
        const head = (
          <>
            <span className="relative z-10 flex size-12 items-center justify-center rounded-full border-[3px] border-sumi bg-[#f5ecd8] text-lg font-extrabold">
              {i + 1}
            </span>
            <span className="mt-3 block text-lg font-extrabold">{s.title}</span>
            {s.meta && <span className="block text-xs text-muted-foreground">{s.meta}</span>}
          </>
        );
        return (
          <li key={s.key} className="relative">
            {s.href ? (
              <Link href={s.href} className="group block transition-transform hover:-translate-y-0.5">
                {head}
              </Link>
            ) : (
              head
            )}
            {s.body && <div className="mt-3">{s.body}</div>}
          </li>
        );
      })}
    </ol>
  );
}

/** Dört mevsim: 4 haftalık döngü için 春 夏 秋 冬 */
export function Seasons({ current, labels }: { current: number; labels: { week: string; names: readonly string[] } }) {
  const kanji = ["春", "夏", "秋", "冬"];
  const tones = ["bg-sakura", "bg-[#9cc48a]", "bg-[#d98c4a]", "bg-[#c9d6df]"];
  return (
    <ol className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {kanji.map((k, i) => {
        const state = i + 1 < current ? "done" : i + 1 === current ? "current" : "next";
        return (
          <li
            key={k}
            aria-current={state === "current" ? "step" : undefined}
            className={cn(
              "relative flex h-44 flex-col items-center justify-between border-2 border-sumi p-4",
              tones[i],
              state === "next" && "opacity-45 grayscale",
              state === "current" && "outline-[3px] outline-offset-4 outline-vermillion",
            )}
          >
            <span className="text-xs tracking-[0.25em]">{labels.week} {i + 1}</span>
            <span className="text-6xl leading-none font-extrabold text-sumi">{k}</span>
            <span className="text-xs">{labels.names[i]}</span>
            {state === "current" && <span className="absolute -top-3 -right-3 size-6 rounded-full bg-vermillion" aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}

/** Bento kutusu: kapağında menü adı ve toplam; içi öğün bölmeleri */
export function Bento({ title, total, compartments }: { title: string; total: string; compartments: { label: string; kcal: string; items: string }[] }) {
  return (
    <div className="border-[6px] border-[#7a2a1a] bg-[#7a2a1a]">
      <div className="flex items-center justify-between px-3 py-2 text-[#f5ecd8]">
        <span className="font-brush text-xl">{title}</span>
        <span className="text-sm font-bold tabular-nums">{total}</span>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {compartments.map((c, i) => (
          <div key={c.label} className={cn("min-h-28 bg-[#f5ecd8] p-3", compartments.length % 2 === 1 && i === 0 && "col-span-2")}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-extrabold">{c.label}</span>
              <span className="text-xs text-vermillion tabular-nums">{c.kcal}</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{c.items}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Seigaiha dalga şeridi (sayfa sonu süsü) */
export function WaveBand({ className }: { className?: string }) {
  return <div aria-hidden className={cn("seigaiha h-12 border-y-2 border-sumi", className)} />;
}
