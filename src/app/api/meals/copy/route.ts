import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { rejectDemo } from "@/lib/demo-guard";
import { todayIn } from "@/domain/date";
import { copyMealInputSchema, isLoggableDate } from "@/domain/nutrition/meal-log";
import { copyPreviousMeal } from "@/server/meal-log";

/** Bir önceki günün aynı öğününü verilen güne kopyalar */
export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const blocked = rejectDemo(session.user.id);
  if (blocked) return blocked;

  const parsed = copyMealInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid", issues: parsed.error.issues }, { status: 400 });
  }
  if (!isLoggableDate(parsed.data.date, todayIn())) {
    return NextResponse.json({ error: "invalid_date" }, { status: 400 });
  }

  const added = await copyPreviousMeal(session.user.id, parsed.data.date, parsed.data.meal);
  return NextResponse.json({ added }, { status: added > 0 ? 201 : 200 });
}
