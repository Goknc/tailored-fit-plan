import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Sayfayı rüya göğüne alan sarmal; arka planda süzülen bulutlar */
export function SurrealPage({ children }: { children: ReactNode }) {
  return (
    <main className="surreal relative -mx-4 -my-6 min-h-svh overflow-hidden px-4 py-8 sm:-mx-6 sm:px-8 lg:-mx-10 lg:-my-8 lg:px-14 lg:py-12">
      <Clouds />
      <div className="relative mx-auto max-w-[96rem] space-y-20">{children}</div>
    </main>
  );
}

function Clouds() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <span className="cloud top-[3%] left-[38%] w-56 opacity-60" />
      <span className="cloud top-[14%] right-[12%] w-72 opacity-70" />
      <span className="cloud top-[38%] left-[46%] w-40 opacity-60" />
      <span className="cloud top-[62%] right-[6%] w-64 opacity-50" />
      <span className="cloud top-[82%] left-[4%] w-52 opacity-60" />
    </div>
  );
}

/** Magritte tarzı tablo altı yazısı ("Bu bir kalori değildir.") */
export function Caption({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("font-hand text-3xl leading-none text-dusk", className)}>{children}</p>;
}

/** Havada süzülen yeşil elma (İnsanın Oğlu'na gönderme); içinde değer, altında zemine düşen gölge */
export function FloatingApple({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="relative flex flex-col items-center">
      <div className="float relative size-60 sm:size-72">
        <svg viewBox="0 0 200 200" className="absolute inset-0 drop-shadow-[0_18px_18px_rgb(35_38_58/0.25)]" aria-hidden>
          <defs>
            <radialGradient id="apple" cx="35%" cy="35%" r="70%">
              <stop offset="0" stopColor="#b6dc8a" />
              <stop offset="0.55" stopColor="#6fa84a" />
              <stop offset="1" stopColor="#3f6e2b" />
            </radialGradient>
          </defs>
          <path d="M100 52 C70 30 22 44 22 100 C22 150 60 186 86 182 C94 181 96 176 100 176 C104 176 106 181 114 182 C140 186 178 150 178 100 C178 44 130 30 100 52 Z" fill="url(#apple)" />
          <path d="M100 52 C98 38 102 26 110 16" stroke="#5a3b22" strokeWidth="6" strokeLinecap="round" fill="none" />
          <path d="M108 30 C124 14 150 16 158 24 C146 40 122 42 108 30 Z" fill="#4d8a33" />
          <ellipse cx="66" cy="78" rx="14" ry="22" fill="#fff" opacity="0.25" transform="rotate(-25 66 78)" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pt-8 text-center text-white">
          <span className="text-6xl leading-none font-bold [text-shadow:0_2px_6px_rgb(0_0_0/0.3)] sm:text-7xl">{value}</span>
          <span className="mt-1 text-lg italic">{label}</span>
        </div>
      </div>
      <span aria-hidden className="float-shadow mt-6 h-5 w-44 rounded-[50%] bg-dusk/40 blur-sm" />
    </div>
  );
}

/** Perspektifli satranç zemin şeridi (sahnenin altı) */
export function CheckerFloor({ className }: { className?: string }) {
  return <div aria-hidden className={cn("checker-floor h-40 w-full opacity-90", className)} />;
}

/** Duvarda asılı altın çerçeveli tablo: ip ve çivi, hafif eğik */
export function Painting({ title, value, note, tilt = 0 }: { title: string; value: ReactNode; note?: ReactNode; tilt?: number }) {
  return (
    <div className="relative flex flex-col items-center pt-10" style={{ transform: `rotate(${tilt}deg)` }}>
      <span aria-hidden className="absolute top-0 size-2.5 rounded-full bg-[#5a4a2a]" />
      <span aria-hidden className="absolute top-1 h-10 w-24 border-x border-t border-[#5a4a2a]/60 [clip-path:polygon(50%_0,100%_100%,0_100%)]" />
      <div className="w-full border-[10px] border-gilt bg-cream p-5 text-center shadow-[inset_0_0_0_2px_#e7cf8f,0_16px_24px_-12px_rgb(35_38_58/0.5)]">
        <p className="text-sm tracking-[0.15em] text-muted-foreground uppercase">{title}</p>
        <p className="mt-2 text-5xl leading-none font-bold tabular-nums">{value}</p>
        {note && <p className="mt-2 text-sm italic text-muted-foreground">{note}</p>}
      </div>
    </div>
  );
}

/** Havada asılı küre: boyut sabit, içindeki "su" seviyesi hedefe oranı; altında gölge */
export function Sphere({ label, value, target, color }: { label: string; value: number; target: number; color: string }) {
  const ratio = Math.min(target > 0 ? value / target : 0, 1);
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="float relative size-36 overflow-hidden rounded-full border border-white/70 bg-white/40 shadow-[inset_-12px_-16px_30px_rgb(35_38_58/0.18),0_10px_30px_-10px_rgb(35_38_58/0.4)] backdrop-blur-sm" style={{ animationDelay: `${label.length * 0.3}s` }}>
        <div className="absolute inset-x-0 bottom-0 transition-all" style={{ height: `${ratio * 100}%`, background: color }} />
        <span aria-hidden className="absolute top-4 left-6 h-8 w-5 rotate-[-30deg] rounded-full bg-white/70" />
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold tabular-nums">{Math.round(value)}</span>
          <span className="text-sm">/ {target} g</span>
        </div>
      </div>
      <span aria-hidden className="float-shadow h-3 w-24 rounded-[50%] bg-dusk/30 blur-[2px]" />
      <span className="text-xl italic">{label}</span>
    </div>
  );
}

/** Kemerli kapı: içinden gökyüzü görünür; üzerine gelince aralanır */
export function Door({ href, number, title, meta, children }: { href?: string; number: number; title: string; meta?: string; children?: ReactNode }) {
  const door = (
    <div className="group relative">
      <div className="relative h-64 overflow-hidden rounded-t-full border-[6px] border-[#5a4a2a] bg-[linear-gradient(180deg,#8fb6dd,#f1d9c4)]">
        <span className="cloud top-10 left-6 w-24 opacity-90" />
        <span className="cloud top-24 right-4 w-16 opacity-80" />
        {/* Kapı kanadı: aralanır */}
        <div className="absolute inset-0 origin-left rounded-t-full bg-[linear-gradient(90deg,#7a5a35,#9a774a)] transition-transform duration-500 [transform:perspective(600px)_rotateY(-18deg)] group-hover:[transform:perspective(600px)_rotateY(-70deg)]">
          <span aria-hidden className="absolute top-1/2 right-4 size-3 rounded-full bg-gilt" />
          <span className="absolute inset-x-0 top-16 text-center text-5xl font-bold text-cream/90 italic">{number}</span>
        </div>
      </div>
      <div className="mt-3 text-center">
        <p className="text-2xl font-semibold italic">{title}</p>
        {meta && <p className="text-sm text-muted-foreground">{meta}</p>}
      </div>
    </div>
  );
  return (
    <div>
      {href ? <Link href={href}>{door}</Link> : door}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

/** Eriyen saat (Dalí'ye gönderme): 4 haftalık döngü, akrep içinde bulunulan haftayı gösterir */
export function MeltingClock({ week, total }: { week: number; total: number }) {
  const angle = ((week - 0.5) / total) * 360;
  return (
    <svg viewBox="0 0 320 260" className="w-full max-w-md" aria-hidden>
      {/* Kenar (dal/masa) */}
      <rect x="10" y="150" width="200" height="14" rx="4" fill="#5a4a2a" />
      {/* Eriyen kadran */}
      <path
        d="M40 60 C40 20 180 10 200 60 C215 95 210 140 210 150 L230 150 C240 152 246 175 238 200 C230 228 214 246 206 250 C198 252 196 238 200 222 C204 200 198 178 182 168 L60 168 C40 160 40 110 40 60 Z"
        fill="#f1d27a"
        stroke="#8a6a1a"
        strokeWidth="5"
      />
      <path d="M58 70 C60 38 168 30 184 70 C194 98 190 130 186 150 L66 150 C56 136 56 100 58 70 Z" fill="#fbf3dc" stroke="#8a6a1a" strokeWidth="2" />
      {["I", "II", "III", "IV"].map((r, i) => {
        const a = ((i + 0.5) / total) * 2 * Math.PI - Math.PI / 2;
        return (
          <text key={r} x={122 + Math.cos(a) * 46} y={108 + Math.sin(a) * 34} textAnchor="middle" dominantBaseline="middle" fontSize="16" fontStyle="italic" fill={i + 1 === week ? "#b03a2e" : "#23263a"} fontWeight={i + 1 === week ? 700 : 500}>
            {r}
          </text>
        );
      })}
      <line x1="122" y1="108" x2={122 + Math.cos((angle * Math.PI) / 180 - Math.PI / 2) * 38} y2={108 + Math.sin((angle * Math.PI) / 180 - Math.PI / 2) * 28} stroke="#23263a" strokeWidth="4" strokeLinecap="round" />
      <circle cx="122" cy="108" r="5" fill="#23263a" />
      {/* Saatin üstünde karınca (Dalí detayı) */}
      <circle cx="160" cy="52" r="3" fill="#23263a" />
      <circle cx="166" cy="50" r="2.5" fill="#23263a" />
    </svg>
  );
}

/** Işık İmparatorluğu (Magritte): üstte gündüz göğü, altta gece evi ve yanan sokak lambası */
export function EmpireOfLight({ children }: { children?: ReactNode }) {
  return (
    <div className="relative overflow-hidden border-[12px] border-gilt shadow-[inset_0_0_0_3px_#e7cf8f,0_30px_60px_-30px_rgb(35_38_58/0.7)]">
      <svg viewBox="0 0 900 380" preserveAspectRatio="xMidYMid slice" className="block h-80 w-full sm:h-96" aria-hidden>
        <defs>
          <linearGradient id="eol-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6f9fd3" />
            <stop offset="1" stopColor="#c8dcef" />
          </linearGradient>
          <radialGradient id="eol-lamp" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#fff2b0" stopOpacity="0.95" />
            <stop offset="1" stopColor="#fff2b0" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="900" height="380" fill="url(#eol-sky)" />
        {[
          [120, 70, 1],
          [420, 50, 1.3],
          [700, 90, 0.9],
        ].map(([x, y, s], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`} fill="#fff" opacity="0.95">
            <ellipse cx="0" cy="12" rx="70" ry="20" />
            <ellipse cx="-20" cy="0" rx="34" ry="26" />
            <ellipse cx="22" cy="-4" rx="30" ry="24" />
          </g>
        ))}
        {/* Ağaç siluetleri ve ev (gece) */}
        <path d="M0 230 C40 170 80 200 110 160 C140 120 180 170 210 150 C240 130 270 180 300 200 L300 380 L0 380 Z" fill="#141a26" />
        <path d="M600 210 C640 150 690 180 720 140 C760 100 800 160 840 150 C870 145 890 170 900 180 L900 380 L600 380 Z" fill="#141a26" />
        <rect x="300" y="200" width="300" height="180" fill="#1b2232" />
        <polygon points="290,205 450,140 610,205" fill="#141a26" />
        {[340, 420, 500].map((x) => (
          <rect key={x} x={x} y="240" width="40" height="50" fill="#f3c86a" opacity="0.85" />
        ))}
        <rect x="430" y="310" width="40" height="70" fill="#0f141d" />
        <rect x="0" y="360" width="900" height="20" fill="#0d1119" />
        {/* Sokak lambası */}
        <circle cx="660" cy="250" r="60" fill="url(#eol-lamp)" />
        <rect x="657" y="255" width="6" height="110" fill="#0d1119" />
        <circle cx="660" cy="250" r="9" fill="#fff2b0" />
      </svg>
      {children && <div className="absolute inset-0 flex items-start justify-between gap-6 p-6 sm:p-10">{children}</div>}
    </div>
  );
}

/** Havada uçan tabak: beyaz porselen, kenar şeridi; içinde öğünler, altında gölge */
export function FloatingPlate({ title, total, lines, delay = 0 }: { title: string; total: string; lines: { label: string; kcal: string; items: string }[]; delay?: number }) {
  return (
    <div className="flex flex-col items-center gap-5">
      <div
        className="float relative flex aspect-square w-full max-w-sm flex-col items-center justify-center rounded-full border-[14px] border-white bg-cream p-10 text-center shadow-[inset_0_0_0_3px_#d9c9a3,0_24px_40px_-20px_rgb(35_38_58/0.55)]"
        style={{ animationDelay: `${delay}s` }}
      >
        <p className="text-2xl font-semibold italic">{title}</p>
        <p className="mb-3 text-sm text-muted-foreground tabular-nums">{total}</p>
        <ul className="space-y-1.5 text-sm">
          {lines.map((l) => (
            <li key={l.label}>
              <span className="font-semibold">{l.label}</span> <span className="text-muted-foreground tabular-nums">· {l.kcal}</span>
              <span className="block text-xs text-muted-foreground">{l.items}</span>
            </li>
          ))}
        </ul>
      </div>
      <span aria-hidden className="float-shadow h-4 w-48 rounded-[50%] bg-dusk/30 blur-sm" style={{ animationDelay: `${delay}s` }} />
    </div>
  );
}

/** İnce altın çizgili bağlantı (tablo etiketi gibi) */
export function GiltLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="border-b-2 border-gilt pb-0.5 text-xl italic transition-colors hover:text-gilt">
      {children}
    </Link>
  );
}
