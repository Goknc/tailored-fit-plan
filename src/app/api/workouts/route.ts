import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { rejectDemo } from "@/lib/demo-guard";
import { todayIn } from "@/domain/date";
import { isLoggableDate } from "@/domain/nutrition/meal-log";
import { workoutLogInputSchema } from "@/domain/training/workout-log";
import {
  InvalidWorkoutExercisesError,
  saveWorkoutLog,
  WeightMissingError,
  WorkoutDayNotFoundError,
} from "@/server/workout-log";

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const blocked = rejectDemo(session.user.id);
  if (blocked) return blocked;

  const parsed = workoutLogInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid", issues: parsed.error.issues }, { status: 400 });
  }
  if (!isLoggableDate(parsed.data.date, todayIn())) {
    return NextResponse.json({ error: "invalid_date" }, { status: 400 });
  }

  try {
    const log = await saveWorkoutLog(session.user.id, parsed.data);
    return NextResponse.json({ id: log.id });
  } catch (error) {
    if (error instanceof WorkoutDayNotFoundError) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    if (error instanceof InvalidWorkoutExercisesError) {
      return NextResponse.json({ error: "invalid_exercises" }, { status: 400 });
    }
    if (error instanceof WeightMissingError) {
      return NextResponse.json({ error: "weight_missing" }, { status: 409 });
    }
    throw error;
  }
}
