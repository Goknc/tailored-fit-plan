import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { rejectDemo } from "@/lib/demo-guard";
import { todayIn } from "@/domain/date";
import { weeklyActionSchema } from "@/domain/measurements";
import { repeatLastMeasurement, skipWeeklyMeasurement } from "@/server/measurements";

/** Haftalık ölçü hatırlatmasına hızlı cevap: "bu hafta ölçmedim" ya da "ölçülerim aynı" */
export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const blocked = rejectDemo(session.user.id);
  if (blocked) return blocked;
  const parsed = weeklyActionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  const today = todayIn();
  if (parsed.data.action === "skip") {
    await skipWeeklyMeasurement(session.user.id, today);
    return NextResponse.json({ ok: true });
  }
  if (!(await repeatLastMeasurement(session.user.id, today))) {
    return NextResponse.json({ error: "no_previous" }, { status: 409 });
  }
  return NextResponse.json({ ok: true });
}
