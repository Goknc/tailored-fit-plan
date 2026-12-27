import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { rejectDemo } from "@/lib/demo-guard";
import { MenuItemNotFoundError, removeMenuItem } from "@/server/menu-swap";

const bodySchema = z.object({ exclude: z.boolean() });

export async function DELETE(request: Request, ctx: RouteContext<"/api/program/menu-items/[id]">) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const blocked = rejectDemo(session.user.id);
  if (blocked) return blocked;
  const { id } = await ctx.params;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  try {
    await removeMenuItem(session.user.id, id, parsed.data.exclude);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof MenuItemNotFoundError) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    throw error;
  }
}
