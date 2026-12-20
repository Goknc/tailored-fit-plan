import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { todayIn } from "@/domain/date";
import { exportUserData } from "@/server/account";

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const data = await exportUserData(session.user.id);
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="tailoredfit-verilerim-${todayIn()}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
