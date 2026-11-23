import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { INK, InkBlock, Misprint, type Ink } from "@/components/riso/riso";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";

/** Sayfa başlığı: kayık baskı başlık, mono alt metin, sağda eylemler; altında mürekkep çizgi */
export function PageHeader({
  title,
  subtitle,
  actions,
  eyebrow,
}: {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  /** Başlığın üstünde küçük mono satır (tarih, hafta vb.) */
  eyebrow?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 border-b-2 border-riso-ink pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="font-type mb-2 text-xs uppercase">{eyebrow}</p>}
        <Misprint as="h1" className="text-4xl leading-[0.95] font-extrabold tracking-tight sm:text-5xl">
          {title}
        </Misprint>
        {subtitle && <p className="font-type mt-3 max-w-2xl text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

/** Bölüm başlığı: kalın başlık, arkasında mürekkep vurgu; isteğe bağlı açıklama ve sağda eylem */
export function SectionHeading({
  children,
  hint,
  action,
  ink = "yellow",
  id,
}: {
  children: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
  ink?: Ink;
  id?: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
      <div>
        <h2 id={id} className="relative inline-block text-2xl font-extrabold tracking-tight">
          <span aria-hidden className="absolute inset-x-[-0.15em] bottom-[0.08em] h-[0.45em] mix-blend-multiply" style={{ background: INK[ink] }} />
          <span className="relative">{children}</span>
        </h2>
        {hint && <p className="font-type mt-1 text-xs text-muted-foreground">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

/** Kâğıt kart: mürekkep çerçeve ve kayık gölge; başlık verilirse vurgulu başlık satırı */
export function Panel({
  title,
  action,
  className,
  children,
  id,
  ink = "yellow",
}: {
  title?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
  id?: string;
  /** Başlık vurgusunun mürekkebi */
  ink?: Ink;
}) {
  return (
    <section
      aria-labelledby={title && id ? id : undefined}
      className={cn("border-2 border-riso-ink bg-riso-sheet p-5 text-card-foreground shadow-[4px_4px_0_rgb(0_120_191/0.22)] sm:p-6", className)}
    >
      {(title || action) && (
        <div className="mb-5 flex items-center justify-between gap-3">
          {title && (
            <h2 id={id} className="relative inline-block text-lg font-extrabold tracking-tight">
              <span aria-hidden className="absolute inset-x-[-0.2em] bottom-[0.1em] h-[0.5em] mix-blend-multiply" style={{ background: INK[ink] }} />
              <span className="relative">{title}</span>
            </h2>
          )}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Üst sıradaki özet: düz mürekkep bloğu, köşede overprint daire, büyük değer, kesikli doluluk */
export function StatCard({
  icon,
  label,
  value,
  hint,
  progress,
  ink = "blue",
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  /** 0–1 arası; verilirse altta 10 bölmeli doluluk */
  progress?: number | null;
  ink?: Ink;
}) {
  return <InkBlock ink={ink} icon={icon} label={label} value={value} note={hint} progress={progress} />;
}

/**
 * Kalori halkası: kesikli iz üstünde pembe doluluk, mavi kopyası birkaç piksel kayık basılır.
 * Hedef aşılınca doluluk maviye döner.
 */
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
  const stroke = Math.max(6, Math.round(size / 14));
  const r = (size - stroke) / 2 - 3;
  const c = 2 * Math.PI * r;
  const ratio = target ? Math.min(value / target, 1) : 1;
  const over = target ? value > target : false;
  const main = over ? INK.blue : INK.pink;
  const shadow = over ? INK.pink : INK.blue;
  const ring = (color: string, dx: number) => (
    <circle
      cx={size / 2 + dx}
      cy={size / 2 + dx}
      r={r}
      fill="none"
      stroke={color}
      strokeWidth={stroke}
      strokeDasharray={c}
      strokeDashoffset={c * (1 - ratio)}
      style={{ mixBlendMode: "multiply" }}
    />
  );
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 overflow-visible" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1d1d2c" strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="3 4" />
        {ring(shadow, 2.5)}
        {ring(main, 0)}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="leading-none font-extrabold tracking-tight tabular-nums" style={{ fontSize: Math.max(16, size / 5.2) }}>
          {Math.round(value)}
        </span>
        <span className="font-type mt-1 text-[10px] uppercase">{label}</span>
      </div>
    </div>
  );
}

/** Makro mürekkepleri: protein pembe, karbonhidrat mavi, yağ sarı (tüm uygulamada aynı) */
export const MACRO_INKS = { protein: "pink", carb: "blue", fat: "yellow" } as const satisfies Record<string, Ink>;
export const MACRO_COLORS = {
  protein: "bg-riso-pink",
  carb: "bg-riso-blue",
  fat: "bg-riso-yellow",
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
    { key: "p", label: m.p, grams: proteinG, share: kcal.p / total, ink: INK.pink },
    { key: "c", label: m.c, grams: carbG, share: kcal.c / total, ink: INK.blue },
    { key: "f", label: m.f, grams: fatG, share: kcal.f / total, ink: INK.yellow },
  ];
  return (
    <div className="w-full">
      <div className="flex h-3 overflow-hidden border-2 border-riso-ink" aria-hidden>
        {parts.map((p) => (
          <div key={p.key} className="mix-blend-multiply" style={{ width: `${p.share * 100}%`, background: p.ink }} />
        ))}
      </div>
      {showLabels && (
        <div className="font-type mt-2 flex justify-between text-xs tabular-nums">
          {parts.map((p) => (
            <span key={p.key} className="inline-flex items-center gap-1.5">
              <span aria-hidden className="size-2.5 border border-riso-ink" style={{ background: p.ink }} />
              <span className="font-semibold">{p.label}</span> {m.grams(Math.round(p.grams))}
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
  const ratio = target ? Math.min(value / target, 1) : 0;
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span className="font-semibold">{label}</span>
        <span className="font-type text-xs tabular-nums">
          <span className="font-semibold">{Math.round(value)}</span> / {target} g
        </span>
      </div>
      <div className="mt-1.5 h-3 border-2 border-riso-ink bg-riso-sheet" aria-hidden>
        <div className={cn("h-full mix-blend-multiply", color)} style={{ width: `${ratio * 100}%` }} />
      </div>
    </div>
  );
}

/** Küçük etiket rozeti */
export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("font-type inline-flex items-center gap-1 border border-riso-ink bg-riso-yellow px-1.5 py-0.5 text-xs font-semibold", className)}>
      {children}
    </span>
  );
}

/** Tıbbi tavsiye uyarısı: kesikli çizgiler arasında mono bant */
export function DisclaimerNote() {
  return (
    <p role="note" className="font-type border-y-2 border-dashed border-riso-ink/40 py-3 text-xs">
      {tr.common.disclaimerBand}
    </p>
  );
}

/** Uyarı / bilgi kutusu: sarı mürekkep zemin (eski amber uyarıların yerine) */
export function Notice({ children, className, role = "note" }: { children: ReactNode; className?: string; role?: "note" | "alert" | "status" }) {
  return (
    <div role={role} className={cn("border-2 border-riso-ink bg-riso-yellow/70 p-3 text-sm text-riso-ink", className)}>
      {children}
    </div>
  );
}
