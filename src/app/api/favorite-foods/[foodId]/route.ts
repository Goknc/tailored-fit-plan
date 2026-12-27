import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { rejectDemo } from "@/lib/demo-guard";
import { addFavoriteFood, removeFavoriteFood } from "@/server/favorite-foods";
import { FoodNotFoundError } from "@/server/meal-log";

/** Besini favorilere ekler; zaten favoriyse sonuç aynı */
export async function PUT(request: Request, ctx: RouteContext<"/api/favorite-foods/[foodId]">) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const blocked = rejectDemo(session.user.id);
  if (blocked) return blocked;
  const { foodId } = await ctx.params;
  try {
    await addFavoriteFood(session.user.id, foodId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof FoodNotFoundError) {
      return NextResponse.json({ error: "food_not_found" }, { status: 404 });
    }
    throw error;
  }
}

/** Besini favorilerden çıkarır; favori değilse sonuç aynı */
export async function DELETE(request: Request, ctx: RouteContext<"/api/favorite-foods/[foodId]">) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const blocked = rejectDemo(session.user.id);
  if (blocked) return blocked;
  const { foodId } = await ctx.params;
  await removeFavoriteFood(session.user.id, foodId);
  return NextResponse.json({ ok: true });
}
