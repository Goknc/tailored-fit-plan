import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { fromDbDate, toDbDate } from "@/domain/date";
import { MEASUREMENT_KEYS, measurementDue, type MeasurementInput, type MeasurementValues } from "@/domain/measurements";

export type MeasurementEntry = { id: string; date: string } & MeasurementValues;

/** Kullanıcının ölçüleri, tarihe göre artan */
export async function getMeasurements(userId: string): Promise<MeasurementEntry[]> {
  const rows = await prisma.bodyMeasurement.findMany({ where: { userId }, orderBy: { date: "asc" } });
  return rows.map((row) => ({
    id: row.id,
    date: fromDbDate(row.date),
    ...Object.fromEntries(
      MEASUREMENT_KEYS.filter((k) => row[k] !== null).map((k) => [k, Number(row[k])]),
    ),
  }));
}

/** Bugünün ölçülerini kaydeder; aynı gün tekrar kaydedilirse üzerine yazılır (boş alan silinir) */
export async function saveTodayMeasurement(userId: string, today: string, input: MeasurementInput) {
  const values = Object.fromEntries(MEASUREMENT_KEYS.map((k) => [k, input[k] ?? null]));
  const date = toDbDate(today);
  await prisma.bodyMeasurement.upsert({
    where: { userId_date: { userId, date } },
    create: { userId, date, ...values },
    update: values,
  });
}

/** Ölçü kaydını siler; başkasının kaydıysa hiçbir şey silinmez */
export async function deleteMeasurement(userId: string, id: string): Promise<boolean> {
  const { count } = await prisma.bodyMeasurement.deleteMany({ where: { id, userId } });
  return count > 0;
}

/** Haftalık ölçü hatırlatmasının durumu: gösterilmeli mi, "aynı" seçeneği için önceki ölçü var mı */
export const getWeeklyMeasurementStatus = cache(async (userId: string, today: string) => {
  const [profile, last] = await Promise.all([
    prisma.profile.findUnique({ where: { userId }, select: { trackMeasurements: true, measurementSkippedOn: true } }),
    prisma.bodyMeasurement.findFirst({ where: { userId }, orderBy: { date: "desc" }, select: { date: true } }),
  ]);
  const due = measurementDue({
    today,
    track: profile?.trackMeasurements ?? false,
    lastMeasurement: last ? fromDbDate(last.date) : null,
    skippedOn: profile?.measurementSkippedOn ? fromDbDate(profile.measurementSkippedOn) : null,
  });
  return { due, hasPrevious: last !== null };
});

/** "Bu hafta ölçmedim": haftanın hatırlatmasını kapatır */
export async function skipWeeklyMeasurement(userId: string, today: string) {
  await prisma.profile.update({ where: { userId }, data: { measurementSkippedOn: toDbDate(today) } });
}

/** "Ölçülerim aynı": son ölçüyü bugünün tarihiyle tekrar kaydeder; önceki ölçü yoksa false */
export async function repeatLastMeasurement(userId: string, today: string): Promise<boolean> {
  const last = await prisma.bodyMeasurement.findFirst({ where: { userId }, orderBy: { date: "desc" } });
  if (!last) return false;
  const values = Object.fromEntries(MEASUREMENT_KEYS.map((k) => [k, last[k]]));
  const date = toDbDate(today);
  await prisma.bodyMeasurement.upsert({
    where: { userId_date: { userId, date } },
    create: { userId, date, ...values },
    update: values,
  });
  return true;
}
