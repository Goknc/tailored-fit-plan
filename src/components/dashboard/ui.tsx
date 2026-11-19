import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";

/** Sayfa başlığı: başlık, alt metin ve sağda eylemler */
export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-hero text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

/** Kart; başlık verilirse soldaki yeşil çizgiyle başlık satırı eklenir */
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
}) {
  return (
    <section
      aria-labelledby={title && id ? id : undefined}
      className={cn("rounded-2xl border bg-card p-5 text-card-foreground", className)}
    >
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && (
            <h2 id={id} className="pop-caption flex items-center gap-2.5 font-semibold">
              <span aria-hidden className="h-4 w-1 rounded-full bg-primary" />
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

/** Üst sıradaki özet kartı: ikon rozeti, büyük değer, etiket */
export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  progress,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  /** 0–1 arası; verilirse kartın altında ince ilerleme çizgisi */
  progress?: number | null;
}) {
  return (
    <div className="pop-stat relative overflow-hidden rounded-2xl border bg-card p-4 sm:p-5">
      {/* Telefonda kartlar iki sütun; ikon üstte durur ki uzun değerler ("4770 kcal") sığsın */}
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/25 sm:size-12">
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 max-w-full">
          <p className="font-hero text-xl leading-tight font-semibold break-words tabular-nums sm:text-2xl">{value}</p>
          <p className="truncate text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">{label}</p>
          {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
        </div>
      </div>
      {progress != null && (
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-1 bg-muted">
          <div className="h-full bg-primary" style={{ width: `${Math.min(1, Math.max(0, progress)) * 100}%` }} />
        </div>
      )}
    </div>
  );
}

/** Kalori halkası: ortada değer, çevrede hedefe göre doluluk */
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
  const stroke = 7;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const ratio = target ? Math.min(value / target, 1) : 1;
  const over = target ? value > target : false;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-muted" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - ratio)}
          className={over ? "stroke-amber-400" : "stroke-primary"}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="pop-num font-hero text-lg leading-none font-semibold tabular-nums">{Math.round(value)}</span>
        <span className="mt-0.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">{label}</span>
      </div>
    </div>
  );
}

/** Makro renkleri temadan gelir (--macro-p/c/f): koyu temada yeşil/mavi/sarı, pop'ta kırmızı/cyan/sarı */
export const MACRO_COLORS = {
  protein: "bg-[var(--macro-p)]",
  carb: "bg-[var(--macro-c)]",
  fat: "bg-[var(--macro-f)]",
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
  return (
    <div className="w-full">
      <div className="flex h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className={MACRO_COLORS.protein} style={{ width: `${(kcal.p / total) * 100}%` }} />
        <div className={MACRO_COLORS.carb} style={{ width: `${(kcal.c / total) * 100}%` }} />
        <div className={MACRO_COLORS.fat} style={{ width: `${(kcal.f / total) * 100}%` }} />
      </div>
      {showLabels && (
        <div className="mt-2 flex justify-between text-xs text-muted-foreground tabular-nums">
          <span>
            <span className="font-semibold text-[var(--macro-p)]">{m.p}</span> {m.grams(Math.round(proteinG))}
          </span>
          <span>
            <span className="font-semibold text-[var(--macro-c)]">{m.c}</span> {m.grams(Math.round(carbG))}
          </span>
          <span>
            <span className="font-semibold text-[var(--macro-f)]">{m.f}</span> {m.grams(Math.round(fatG))}
          </span>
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
  color: string;
}) {
  const ratio = target ? Math.min(value / target, 1) : 0;
  return (
    <div>
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="tabular-nums">
          <span className="font-semibold">{Math.round(value)}</span>
          <span className="text-muted-foreground"> / {target} g</span>
        </span>
      </div>
      <div className="pop-bar mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className={cn("h-full rounded-full", color)} style={{ width: `${ratio * 100}%` }} />
      </div>
    </div>
  );
}

/** Küçük etiket rozeti */
export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Tıbbi tavsiye uyarısı (koyu temaya uygun) */
export function DisclaimerNote() {
  return (
    <p role="note" className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-200">
      {tr.common.disclaimerBand}
    </p>
  );
}
