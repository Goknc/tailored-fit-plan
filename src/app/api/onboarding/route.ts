import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CONSENT_VERSION } from "@/domain/consent";
import { onboardingSchema, parseExcludedFoods } from "@/domain/profile/onboarding-schema";

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // Tarayıcıdaki doğrulamaya güvenmiyoruz: aynı şema sunucuda tekrar çalışır
  const body = await request.json().catch(() => null);
  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid", issues: parsed.error.issues }, { status: 400 });
  }

  const userId = session.user.id;
  const existing = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
  if (existing) {
    return NextResponse.json({ error: "already_onboarded" }, { status: 409 });
  }

  const d = parsed.data;
  const today = new Date(new Date().toISOString().slice(0, 10));

  // Üç kayıt ya hep birlikte yazılır ya hiç yazılmaz
  await prisma.$transaction([
    prisma.consent.createMany({
      data: [
        { userId, type: "KVKK", textVersion: CONSENT_VERSION },
        { userId, type: "DISCLAIMER", textVersion: CONSENT_VERSION },
      ],
    }),
    prisma.profile.create({
      data: {
        userId,
        sex: d.sex,
        birthDate: new Date(d.birthDate),
        heightCm: d.heightCm,
        activityLevel: d.activityLevel,
        goal: d.goal,
        pace: d.goal === "MAINTAIN" ? "SLOW" : d.pace,
        trainingEnv: d.trainingEnv,
        daysPerWeek: d.daysPerWeek,
        experience: d.experience,
        splitType: d.splitType,
        dietPrefs: d.dietPrefs,
        excludedFoods: parseExcludedFoods(d.excludedFoods),
      },
    }),
    prisma.weightEntry.create({
      data: { userId, date: today, weightKg: d.weightKg },
    }),
  ]);

  return NextResponse.json({ ok: true }, { status: 201 });
}