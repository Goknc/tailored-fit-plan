import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { rejectDemo } from "@/lib/demo-guard";
import { deleteWorkoutLog, WorkoutLogNotFoundError } from "@/server/workout-log";

export async function DELETE(request: Request, ctx: RouteContext<"/api/workouts/[id]">) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const blocked = rejectDemo(session.user.id);
  if (blocked) return blocked;
  const { id } = await ctx.params;

  try {
    await deleteWorkoutLog(session.user.id, id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof WorkoutLogNotFoundError) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    throw error;
  }
}
