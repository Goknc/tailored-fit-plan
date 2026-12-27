import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { rejectDemo } from "@/lib/demo-guard";
import { amountSchema } from "@/domain/nutrition/meal-log";
import { deleteMealEntry, EntryNotFoundError, updateMealEntry } from "@/server/meal-log";

const patchSchema = z.object({ amount: amountSchema });

export async function PATCH(request: Request, ctx: RouteContext<"/api/meals/[id]">) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const blocked = rejectDemo(session.user.id);
  if (blocked) return blocked;
  const { id } = await ctx.params;

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  try {
    await updateMealEntry(session.user.id, id, parsed.data.amount);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof EntryNotFoundError) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    throw error;
  }
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/meals/[id]">) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const blocked = rejectDemo(session.user.id);
  if (blocked) return blocked;
  const { id } = await ctx.params;

  try {
    await deleteMealEntry(session.user.id, id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof EntryNotFoundError) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    throw error;
  }
}
