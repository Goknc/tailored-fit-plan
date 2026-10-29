import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getAlternatives, SwapNotFoundError } from "@/server/exercise-swap";

export async function GET(request: Request, ctx: RouteContext<"/api/program/exercises/[id]/alternatives">) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;

  try {
    const alternatives = await getAlternatives(session.user.id, id);
    return NextResponse.json({ alternatives });
  } catch (error) {
    // Başkasının kaydı da "bulunamadı" döner; varlığı sızdırılmaz
    if (error instanceof SwapNotFoundError) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    throw error;
  }
}
