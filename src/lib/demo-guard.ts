import { NextResponse } from "next/server";
import { DEMO_BLOCKED_HEADER, isDemoUser } from "@/domain/demo";

/** Demo hesabı salt okunur: veri değiştiren her API işleyicisi oturum kontrolünden hemen sonra bunu çağırır */
export function rejectDemo(userId: string): NextResponse | null {
  if (!isDemoUser(userId)) return null;
  return NextResponse.json({ error: "demo_read_only" }, { status: 403, headers: { [DEMO_BLOCKED_HEADER]: "1" } });
}
