import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { rejectDemo } from "@/lib/demo-guard";
import { todayIn } from "@/domain/date";
import { isLoggableDate, mealEntryInputSchema } from "@/domain/nutrition/meal-log";
import { addMealEntry, FoodNotFoundError } from "@/server/meal-log";

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const blocked = rejectDemo(session.user.id);
  if (blocked) return blocked;

  const parsed = mealEntryInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid", issues: parsed.error.issues }, { status: 400 });
  }
  if (!isLoggableDate(parsed.data.date, todayIn())) {
    return NextResponse.json({ error: "invalid_date" }, { status: 400 });
  }

  try {
    const entry = await addMealEntry(session.user.id, parsed.data);
    return NextResponse.json({ id: entry.id }, { status: 201 });
  } catch (error) {
    if (error instanceof FoodNotFoundError) {
      return NextResponse.json({ error: "food_not_found" }, { status: 400 });
    }
    throw error;
  }
}
