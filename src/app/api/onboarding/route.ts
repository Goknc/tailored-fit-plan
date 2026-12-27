import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { rejectDemo } from "@/lib/demo-guard";
import { prisma } from "@/lib/prisma";
import { CONSENT_TYPES, CONSENT_VERSION } from "@/domain/consent";
import { onboardingSchema, toProfileData } from "@/domain/profile/onboarding-schema";
import { toDbDate, todayIn } from "@/domain/date";

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const blocked = rejectDemo(session.user.id);
  if (blocked) return blocked;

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
  const today = toDbDate(todayIn());

  // Üç kayıt ya hep birlikte yazılır ya hiç yazılmaz
  await prisma.$transaction([
    prisma.consent.createMany({
      data: CONSENT_TYPES.map((type) => ({ userId, type, textVersion: CONSENT_VERSION })),
    }),
    prisma.profile.create({ data: { userId, ...toProfileData(d) } }),
    prisma.weightEntry.create({
      data: { userId, date: today, weightKg: d.weightKg },
    }),
  ]);

  return NextResponse.json({ ok: true }, { status: 201 });
}