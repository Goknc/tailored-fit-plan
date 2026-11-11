import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { deleteMeasurement } from "@/server/measurements";

export async function DELETE(request: Request, ctx: RouteContext<"/api/measurements/[id]">) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  // Başkasının kaydı da "bulunamadı" döner; varlığı sızdırılmaz
  if (!(await deleteMeasurement(session.user.id, id))) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
