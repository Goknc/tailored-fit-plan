import { isSoftDay } from "./soft-exercises";
import { formatDecimal } from "../format";

export const PROGRAM_WEEKS = 4;

/** Programın düzen adı; hafif ev programının bölüm tipi (Full Body vb.) yoktur */
export function programTypeLabel<T extends string>(
  program: { splitType: T; workoutDays: readonly { key: string }[] },
  labels: Record<T, string>,
  softLabel: string,
): string {
  return program.workoutDays.some((d) => isSoftDay(d.key)) ? softLabel : labels[program.splitType];
}

/** "8–12" veya aralık yoksa "10" */
export function formatReps(repsMin: number, repsMax: number): string {
  return repsMin === repsMax ? `${repsMin}` : `${repsMin}–${repsMax}`;
}

/** Programın kaçıncı haftasındayız (1–4). Başlangıçtan önce 1, bitişten sonra 4 döner. */
export function programWeek(startDate: Date, today: Date): number {
  const dayMs = 24 * 60 * 60 * 1000;
  const start = Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate());
  const now = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const week = Math.floor((now - start) / dayMs / 7) + 1;
  return Math.min(Math.max(week, 1), PROGRAM_WEEKS);
}

/** Haftalık kilo değişimini işaretli gösterir: "-0,4", "+0,2", "0" */
export function formatSignedKg(kg: number): string {
  if (kg === 0) return "0";
  return `${kg > 0 ? "+" : ""}${formatDecimal(kg)}`;
}

/** Kalori ayarını işaretli gösterir: "-150", "+100", "0" */
export function formatSignedKcal(kcal: number): string {
  return kcal > 0 ? `+${kcal}` : `${kcal}`;
}

/** Set başına ortalama çalışma süresi (saniye); dinlenme hareketin kendi süresiyle eklenir */
export const WORK_SEC_PER_SET = 45;
/** Hareket başına hazırlık: ağırlık/aleti ayarlama, ısınma seti, yer değiştirme (saniye) */
export const SETUP_SEC_PER_EXERCISE = 150;
/** Hafif programda hareketler arası geçiş (saniye) */
const SOFT_SETUP_SEC = 45;
/** Antrenman başı ısınma (dakika) */
export const WARMUP_MIN = 8;

/**
 * Bir antrenman gününün yaklaşık süresi (dakika): ısınma + her hareketin hazırlığı +
 * her set için çalışma ve dinlenme. Son setten sonraki dinlenme sayılmaz.
 */
export function estimateDayMinutes(exercises: readonly { sets: number; restSec: number }[], dayKey = ""): number {
  if (exercises.length === 0) return 0;
  // Hafif programda ısınma hareketlerin içindedir ve ekipman hazırlığı yoktur
  const soft = isSoftDay(dayKey);
  const seconds = exercises.reduce(
    (sum, e) => sum + (soft ? SOFT_SETUP_SEC : SETUP_SEC_PER_EXERCISE) + e.sets * WORK_SEC_PER_SET + Math.max(0, e.sets - 1) * e.restSec,
    0,
  );
  return Math.round((soft ? 0 : WARMUP_MIN) + seconds / 60);
}

/** Haftanın kaçıncı günü (Pazartesi 0 … Pazar 6); tarih "YYYY-MM-DD" */
export function weekdayIndex(date: string): number {
  return (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
}

/**
 * Haftada N antrenman için önerilen günler (Pzt 0 … Paz 6); dinlenme günleri araya dağıtılır.
 * Program günleri haftanın günlerine bağlı değildir; takvimde öneri olarak gösterilir.
 */
const SUGGESTED_WEEKDAYS: Record<number, readonly number[]> = {
  1: [0],
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
  7: [0, 1, 2, 3, 4, 5, 6],
};

export function suggestedWeekdays(days: number): readonly number[] {
  return SUGGESTED_WEEKDAYS[Math.min(7, Math.max(1, days))];
}

/**
 * Bu haftanın kalan günlerine (bugün dahil) henüz yapılmamış antrenmanları sırayla yerleştirir.
 * Önce önerilen günler kullanılır; yetmezse diğer boş günler eklenir. Antrenman kaydı olan
 * günlere plan konmaz. Dönüş: haftanın günü → program günü kimliği.
 */
export function planRemainingWeek(
  dayIds: readonly string[],
  loggedDayIds: ReadonlySet<string>,
  busyWeekdays: ReadonlySet<number>,
  todayIndex: number,
): Map<number, string> {
  const remaining = dayIds.filter((id) => !loggedDayIds.has(id));
  const free = (d: number) => d >= todayIndex && !busyWeekdays.has(d);
  const suggested = suggestedWeekdays(dayIds.length).filter(free);
  const others = [0, 1, 2, 3, 4, 5, 6].filter((d) => free(d) && !suggested.includes(d));
  const weekdays = [...suggested, ...others].slice(0, remaining.length).toSorted((a, b) => a - b);
  return new Map(weekdays.map((d, i) => [d, remaining[i]]));
}
