import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { rejectDemo } from "@/lib/demo-guard";
import {
  InvalidAlternativeError,
  replaceExercise,
  SwapNotFoundError,
} from "@/server/exercise-swap";

const bodySchema = z.object({
  exerciseId: z.string().min(1),
  exclude: z.boolean(),
});

export async function POST(request: Request, ctx: RouteContext<"/api/program/exercises/[id]/replace">) {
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
    await replaceExercise(session.user.id, id, parsed.data.exerciseId, parsed.data.exclude);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof SwapNotFoundError) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    if (error instanceof InvalidAlternativeError) {
      return NextResponse.json({ error: "invalid_alternative" }, { status: 400 });
    }
    throw error;
  }
}
