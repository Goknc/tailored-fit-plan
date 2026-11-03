export const PROGRAM_WEEKS = 4;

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

/** Haftalık kilo değişimini işaretli gösterir: "-0.4", "+0.2", "0" */
export function formatSignedKg(kg: number): string {
  if (kg === 0) return "0";
  return `${kg > 0 ? "+" : ""}${kg.toFixed(1)}`;
}

/** Kalori ayarını işaretli gösterir: "-150", "+100", "0" */
export function formatSignedKcal(kcal: number): string {
  return kcal > 0 ? `+${kcal}` : `${kcal}`;
}
