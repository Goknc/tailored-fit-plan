import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { rejectDemo } from "@/lib/demo-guard";
import { prisma } from "@/lib/prisma";
import { softStyle } from "@/domain/training/soft-exercises";
import { profileSchema, toProfileData } from "@/domain/profile/onboarding-schema";
import { toDbDate, todayIn } from "@/domain/date";
import { assertPlausibleWeight, UnusualWeightChangeError } from "@/server/weight-cycle";

export async function PUT(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const blocked = rejectDemo(session.user.id);
  if (blocked) return blocked;

  // Onboarding'deki VKİ ve aralık kuralları aynı şemayla sunucuda da çalışır
  const body = await request.json().catch(() => null);
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid", issues: parsed.error.issues }, { status: 400 });
  }

  const userId = session.user.id;
  const [existing, lastWeight] = await Promise.all([
    prisma.profile.findUnique({ where: { userId }, select: { activityLevel: true, daysPerWeek: true, limitations: true } }),
    prisma.weightEntry.findFirst({ where: { userId }, orderBy: { date: "desc" } }),
  ]);
  if (!existing) {
    return NextResponse.json({ error: "not_onboarded" }, { status: 409 });
  }

  const d = parsed.data;
  const today = toDbDate(todayIn());
  // Kilo değişmediyse her kayıtta yeni tartı girişi oluşturma; değiştiyse bugünün tartısı olur
  const weightChanged = !lastWeight || Number(lastWeight.weightKg) !== d.weightKg;
  // Haftalık tartıdaki "yazım hatası olabilir mi?" kontrolü burada da geçerli
  if (weightChanged && body?.weightConfirmed !== true) {
    try {
      await assertPlausibleWeight(userId, todayIn(), d.weightKg);
    } catch (error) {
      if (error instanceof UnusualWeightChangeError) {
        return NextResponse.json({ error: "unusual_change", previous: error.previous }, { status: 409 });
      }
      throw error;
    }
  }
  // Kalori ayarı eski harcama tahmininin farkını düzeltiyordu; aktivite, antrenman günü ya da program tarzı değişince geçersiz
  const resetAdjustment = existing.activityLevel !== d.activityLevel || existing.daysPerWeek !== d.daysPerWeek ||
    (softStyle(existing.limitations) === null) !== (softStyle(d.limitations) === null);

  await prisma.$transaction([
    prisma.profile.update({
      where: { userId },
      data: { ...toProfileData(d), ...(resetAdjustment ? { kcalAdjustment: 0 } : {}) },
    }),
    ...(weightChanged
      ? [
          prisma.weightEntry.upsert({
            where: { userId_date: { userId, date: today } },
            create: { userId, date: today, weightKg: d.weightKg },
            update: { weightKg: d.weightKg },
          }),
        ]
      : []),
  ]);

  return NextResponse.json({ ok: true });
}
