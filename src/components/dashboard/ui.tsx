import dynamic from "next/dynamic";
import type { CSSProperties, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { TONE, StatTile, type Tone } from "@/components/kit/kit";
import { isMatrix, isRedpill, passive } from "@/lib/design";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";

// Pasif tasarımların parçaları: kobalt açıkken pakete hiç girmez (src/lib/design.ts)
const Decrypt = dynamic(() => (process.env.APP_DESIGN === "cobalt" ? passive() : import("@/components/matrix/decrypt").then((m) => m.Decrypt)));

/** Sayfa başlığı: başlık, kısa açıklama, sağda eylemler */
export function PageHeader({
  title,
  subtitle,
  actions,
  eyebrow,
}: {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  /** Başlığın üstünde küçük satır (tarih, hafta vb.) */
  eyebrow?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-1 text-sm text-muted-foreground">{eyebrow}</p>}
        <h1 className="text-3xl font-semibold tracking-tight">{isMatrix || isRedpill ? <Decrypt text={title} /> : title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

/** Bölüm başlığı: isteğe bağlı açıklama ve sağda eylem */
export function SectionHeading({
  children,
  hint,
  action,
  id,
}: {
  children: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
  /** Eski API ile uyum için; artık kullanılmıyor */
  tone?: Tone;
  id?: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
      <div>
        <h2 id={id} className="text-xl font-semibold tracking-tight">
          {children}
        </h2>
        {hint && <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

/** Kart: ince çerçeve, yuvarlak köşe; başlık verilirse üst satır */
export function Panel({
  title,
  action,
  className,
  children,
  id,
}: {
  title?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
  id?: string;
  /** Eski API ile uyum için; artık kullanılmıyor */
  tone?: Tone;
}) {
  return (
    <section aria-labelledby={title && id ? id : undefined} className={cn("rounded-xl border bg-card p-5 text-card-foreground sm:p-6", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && (
            <h2 id={id} className="font-semibold">
              {title}
            </h2>
          )}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Üst sıradaki özet kutusu */
export function StatCard({
  icon,
  label,
  value,
  hint,
  progress,
  tone = "green",
}: {
  icon?: LucideIcon;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  /** 0–1 */
  progress?: number | null;
  tone?: Tone;
}) {
  return <StatTile tone={tone} icon={icon} label={label} value={value} note={hint} progress={progress} />;
}

/** Kalori halkası: gri iz üstünde yeşil doluluk; hedef aşılınca turuncu */
export function KcalRing({
  value,
  target,
  size = 96,
  label = "kcal",
}: {
  value: number;
  /** Yoksa halka tam dolu çizilir (ör. menü toplamı) */
  target?: number | null;
  size?: number;
  label?: string;
}) {
  const stroke = Math.max(6, Math.round(size / 12));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const ratio = target ? Math.min(value / target, 1) : 1;
  const over = target ? value > target : false;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" className="text-muted" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={over ? TONE.amber : TONE.green}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - ratio)}
          className={cn("ring-fill", over && "ring-over")}
          style={{ "--ring-length": c } as CSSProperties}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="stat-value leading-none font-semibold tracking-tight tabular-nums" style={{ fontSize: Math.max(15, size / 5.2) }}>
          {Math.round(value)}
        </span>
        <span className="mt-0.5 text-[11px] text-muted-foreground">{label}</span>
      </div>
    </div>
  );
}

/** Makro tonları: protein mor, karbonhidrat mavi, yağ turuncu (tüm uygulamada aynı; yeşil kalori halkasına ayrıldı) */
export const MACRO_TONES = { protein: "blue", carb: "amber", fat: "green" } as const satisfies Record<string, Tone>;
export const MACRO_COLORS = {
  protein: "bg-tone-blue",
  carb: "bg-tone-amber",
  fat: "bg-tone-green",
} as const;

/** Protein / karbonhidrat / yağ oranlarını tek çubukta gösterir (kaloriye göre) */
export function MacroBar({
  proteinG,
  carbG,
  fatG,
  showLabels = true,
}: {
  proteinG: number;
  carbG: number;
  fatG: number;
  showLabels?: boolean;
}) {
  const m = tr.macros;
  const kcal = { p: proteinG * 4, c: carbG * 4, f: fatG * 9 };
  const total = kcal.p + kcal.c + kcal.f || 1;
  const parts = [
    { key: "p", label: m.p, grams: proteinG, share: kcal.p / total, color: TONE.blue },
    { key: "c", label: m.c, grams: carbG, share: kcal.c / total, color: TONE.amber },
    { key: "f", label: m.f, grams: fatG, share: kcal.f / total, color: TONE.green },
  ];
  return (
    <div className="w-full">
      <div className="bar-fill flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden>
        {parts.map((p) => (
          <div key={p.key} style={{ width: `${p.share * 100}%`, background: p.color }} />
        ))}
      </div>
      {showLabels && (
        <div className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
          {parts.map((p) => (
            <span key={p.key} className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span aria-hidden className="size-2 rounded-full" style={{ background: p.color }} />
              <span className="font-medium text-foreground">{p.label}</span> {m.grams(Math.round(p.grams))}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** Tek makro için alınan / hedef çubuğu */
export function MacroProgress({
  label,
  value,
  target,
  color,
}: {
  label: string;
  value: number;
  target: number;
  /** MACRO_COLORS değerlerinden biri */
  color: string;
}) {
  // Hedef aşılırsa çubuk toplam değere göre ölçeklenir: hedefe kadarki kısım renkli, aşan kısım kırmızı
  const over = target > 0 && value > target;
  const scale = over ? value : target;
  const within = scale ? (Math.min(value, target) / scale) * 100 : 0;
  const excess = over ? ((value - target) / scale) * 100 : 0;
  return (
    <div>
      <div className="flex flex-wrap justify-between gap-x-3 text-sm">
        <span className="font-medium">{label}</span>
        <span className="whitespace-nowrap text-muted-foreground tabular-nums">
          <span className={cn("font-medium", over ? "text-red-600 dark:text-red-400" : "text-foreground")}>{Math.round(value)}</span> / {target} g
          {over && <span className="ml-1.5 text-xs text-red-600 dark:text-red-400">+{Math.round(value - target)} g</span>}
        </span>
      </div>
      <div className="relative mt-1.5 flex h-2 gap-px overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className={cn("bar-fill h-full", color, !over && "rounded-full")} style={{ width: `${within}%` }} />
        {over && <div className="bar-over h-full bg-red-400" style={{ width: `${excess}%` }} />}
      </div>
    </div>
  );
}

/** Küçük etiket rozeti */
export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground", className)}>
      {children}
    </span>
  );
}

/** Tıbbi tavsiye uyarısı: küçük gri not */
export function DisclaimerNote() {
  return (
    <p role="note" className="text-xs text-muted-foreground">
      {tr.common.disclaimerBand}
    </p>
  );
}

/** Uyarı / bilgi kutusu: açık turuncu zemin */
export function Notice({ children, className, role = "note" }: { children: ReactNode; className?: string; role?: "note" | "alert" | "status" }) {
  return (
    <div role={role} className={cn("rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200", className)}>
      {children}
    </div>
  );
}
