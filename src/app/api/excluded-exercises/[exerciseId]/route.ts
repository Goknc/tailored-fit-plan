import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { rejectDemo } from "@/lib/demo-guard";
import { prisma } from "@/lib/prisma";

/** Hareketi kullanıcının "bir daha önerme" listesinden çıkarır. */
export async function DELETE(
  request: Request,
  ctx: RouteContext<"/api/excluded-exercises/[exerciseId]">,
) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const blocked = rejectDemo(session.user.id);
  if (blocked) return blocked;
  const { exerciseId } = await ctx.params;

  // Sadece kendi satırı silinir; yoksa da sonuç aynı (idempotent)
  await prisma.excludedExercise.deleteMany({
    where: { userId: session.user.id, exerciseId },
  });
  return NextResponse.json({ ok: true });
}
