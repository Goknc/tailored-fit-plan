/** Uygulamanın "bugün"ü bu saat dilimine göre belirlenir (Türkiye UTC+3) */
export const APP_TIME_ZONE = "Europe/Istanbul";

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Verilen andaki takvim günü, "YYYY-MM-DD" (sunucunun saat diliminden bağımsız) */
export function todayIn(timeZone: string = APP_TIME_ZONE, now: Date = new Date()): string {
  // en-CA biçimi doğrudan YYYY-MM-DD üretir
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
}

/** "YYYY-MM-DD" tarihine gün ekler/çıkarır */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "YYYY-MM-DD" geçerli bir takvim günü mü (ör. 2026-02-30 değil) */
export function isValidDate(date: string): boolean {
  return DATE_RE.test(date) && addDays(date, 0) === date;
}

/** DB'deki @db.Date sütunu için gece yarısı UTC */
export function toDbDate(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

/** DB'deki @db.Date sütunundan "YYYY-MM-DD" */
export function fromDbDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

const dayMonthFormat = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** "2026-10-31" → "31 Ekim" */
export function formatDayMonth(date: string): string {
  return dayMonthFormat.format(new Date(`${date}T00:00:00Z`));
}
