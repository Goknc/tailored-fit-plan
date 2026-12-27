import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { rejectDemo } from "@/lib/demo-guard";
import { switchGoalPastLimit } from "@/server/goal-limit";

/** VKİ sınırı geçildiğinde hedefi güvenli olana çevirir; yeni hedefi istemci değil sunucu belirler */
export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const blocked = rejectDemo(session.user.id);
  if (blocked) return blocked;
  await switchGoalPastLimit(session.user.id);
  return NextResponse.json({ ok: true });
}
