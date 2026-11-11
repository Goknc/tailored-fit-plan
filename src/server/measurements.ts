import { prisma } from "@/lib/prisma";
import { fromDbDate, toDbDate } from "@/domain/date";
import { MEASUREMENT_KEYS, type MeasurementInput, type MeasurementValues } from "@/domain/measurements";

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
