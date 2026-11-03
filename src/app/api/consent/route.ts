import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { acceptCurrentConsents } from "@/server/consent";

const schema = z.object({
  kvkk: z.literal(true),
  disclaimer: z.literal(true),
  crossBorder: z.literal(true),
});

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  await acceptCurrentConsents(session.user.id);
  return NextResponse.json({ ok: true });
}
