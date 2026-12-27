import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isDemoUser } from "@/domain/demo";
import { getExerciseDetail } from "@/server/exercise-detail";

export async function GET(request: Request, ctx: RouteContext<"/api/exercises/[id]">) {
  // Katalog herkese açık veri ama video araması kota harcar: sadece giriş yapanlar
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;

  const detail = await getExerciseDetail(id, { searchVideo: !isDemoUser(session.user.id) });
  if (!detail) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json(detail);
}
