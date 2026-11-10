import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getFoodAlternatives, MenuItemNotFoundError } from "@/server/menu-swap";

export async function GET(request: Request, ctx: RouteContext<"/api/program/menu-items/[id]/alternatives">) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;

  try {
    const alternatives = await getFoodAlternatives(session.user.id, id);
    return NextResponse.json({ alternatives });
  } catch (error) {
    // Başkasının kaydı da "bulunamadı" döner; varlığı sızdırılmaz
    if (error instanceof MenuItemNotFoundError) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    throw error;
  }
}
