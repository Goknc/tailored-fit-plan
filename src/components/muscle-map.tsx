import { tr } from "@/i18n/tr";
import { cn } from "@/lib/utils";
import { BodyFigure } from "@/components/body-figure";

/**
 * Spor salonu aletlerindeki gibi vücut figürü: hareketin çalıştırdığı kaslar renklenir.
 * Kas adları free-exercise-db ile aynı (chest, shoulders, lats...).
 * Ana kaslar koyu kırmızı, yardımcı kaslar açık kırmızı; diğerleri nötr.
 */

function Figure({ view, primary, secondary, label, height }: { view: "front" | "back"; primary: string[]; secondary: string[]; label: string; height: number }) {
  return (
    <figure className="flex flex-col items-center gap-1">
      <BodyFigure view={view} primary={primary} secondary={secondary} height={height} />
      <figcaption className="text-xs text-muted-foreground">{label}</figcaption>
    </figure>
  );
}

/** Kartlar için yalnızca figürler (önden + arkadan); bir antrenman gününün tüm kasları verilebilir */
export function MuscleFigures({ primary, secondary = [], className, height = 160 }: { primary: string[]; secondary?: string[]; className?: string; height?: number }) {
  return (
    <div className={cn("flex items-end justify-center gap-3", className)}>
      <Figure view="front" primary={primary} secondary={secondary} label={tr.muscleMap.front} height={height} />
      <Figure view="back" primary={primary} secondary={secondary} label={tr.muscleMap.back} height={height} />
    </div>
  );
}

/** Bir günün hareketlerinden ana ve yardımcı kasları toplar */
export function dayMuscles(exercises: { primaryMuscles: string[]; secondaryMuscles?: string[] }[]) {
  const primary = [...new Set(exercises.flatMap((e) => e.primaryMuscles))];
  const secondary = [...new Set(exercises.flatMap((e) => e.secondaryMuscles ?? []))].filter((m) => !primary.includes(m));
  return { primary, secondary };
}

export function muscleLabel(muscle: string): string {
  return (tr.enums.muscle as Record<string, string>)[muscle] ?? muscle;
}

/** Önden ve arkadan figür + ana/yardımcı kas listesi */
export function MuscleMap({ primary, secondary = [], className }: { primary: string[]; secondary?: string[]; className?: string }) {
  const s = secondary.filter((m) => !primary.includes(m));
  const t = tr.muscleMap;
  return (
    <div className={cn("flex flex-wrap items-center gap-6", className)}>
      <MuscleFigures primary={primary} secondary={s} height={220} />
      <dl className="space-y-3 text-sm">
        {primary.length > 0 && (
          <div>
            <dt className="flex items-center gap-2 text-xs text-muted-foreground">
              <span aria-hidden className="size-2.5 rounded-full bg-red-600" />
              {t.primary}
            </dt>
            <dd className="mt-0.5 font-medium">{primary.map(muscleLabel).join(", ")}</dd>
          </div>
        )}
        {s.length > 0 && (
          <div>
            <dt className="flex items-center gap-2 text-xs text-muted-foreground">
              <span aria-hidden className="size-2.5 rounded-full bg-red-300" />
              {t.secondary}
            </dt>
            <dd className="mt-0.5">{s.map(muscleLabel).join(", ")}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
