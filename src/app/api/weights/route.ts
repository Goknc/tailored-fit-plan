import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { rejectDemo } from "@/lib/demo-guard";
import { todayIn } from "@/domain/date";
import { weightInputSchema } from "@/domain/weight";
import { getGoalLimit } from "@/server/goal-limit";
import { saveTodayWeight, UnusualWeightChangeError } from "@/server/weight-cycle";

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const blocked = rejectDemo(session.user.id);
  if (blocked) return blocked;

  const parsed = weightInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid", issues: parsed.error.issues }, { status: 400 });
  }

  try {
    await saveTodayWeight(session.user.id, todayIn(), parsed.data);
    // Yeni tartı hedefi VKİ sınırına yaklaştırdıysa ya da geçirdiyse istemci hemen uyarır
    const limit = await getGoalLimit(session.user.id);
    return NextResponse.json({ ok: true, limit: limit?.status ?? null });
  } catch (error) {
    if (error instanceof UnusualWeightChangeError) {
      return NextResponse.json(
        { error: "unusual_change", previous: error.previous },
        { status: 409 },
      );
    }
    throw error;
  }
}
