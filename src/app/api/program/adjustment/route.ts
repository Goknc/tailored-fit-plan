import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { todayIn } from "@/domain/date";
import { CycleNotReviewableError, decideAdjustment } from "@/server/weight-cycle";

const decisionSchema = z.object({ accept: z.boolean() });

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const parsed = decisionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid", issues: parsed.error.issues }, { status: 400 });
  }

  try {
    return NextResponse.json(await decideAdjustment(session.user.id, todayIn(), parsed.data.accept));
  } catch (error) {
    if (error instanceof CycleNotReviewableError) {
      return NextResponse.json({ error: "not_reviewable" }, { status: 409 });
    }
    throw error;
  }
}
