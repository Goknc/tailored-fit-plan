import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { todayIn } from "@/domain/date";
import { measurementInputSchema } from "@/domain/measurements";
import { saveTodayMeasurement } from "@/server/measurements";

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const parsed = measurementInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid", issues: parsed.error.issues }, { status: 400 });
  }

  await saveTodayMeasurement(session.user.id, todayIn(), parsed.data);
  return NextResponse.json({ ok: true });
}
