import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { rejectDemo } from "@/lib/demo-guard";
import { DELETE_CONFIRM_WORD } from "@/domain/consent";
import { deleteAccount } from "@/server/account";

const schema = z.object({ confirm: z.literal(DELETE_CONFIRM_WORD) });

export async function DELETE(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const blocked = rejectDemo(session.user.id);
  if (blocked) return blocked;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  await deleteAccount(session.user.id);
  return NextResponse.json({ ok: true });
}
