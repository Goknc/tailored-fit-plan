import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { AiRateLimitError } from "@/ai/provider";
import { hasCurrentConsents } from "@/server/consent";
import {
  generateProgram,
  ProfileIncompleteError,
  WeightGainBlockedError,
  WeightLossBlockedError,
} from "@/server/generate-program";

/** Kurallı motor birkaç saniyede biter; PROGRAM_ENGINE=ai açıkken AI istekleri 2 dakikayı bulabilir */
export const maxDuration = 300;

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;
  // Veriler AI'a gönderilmeden önce güncel açık rıza şart
  if (!(await hasCurrentConsents(userId))) {
    return NextResponse.json({ error: "consent_required" }, { status: 403 });
  }

  try {
    const program = await generateProgram(userId);
    return NextResponse.json({ programId: program.id }, { status: 201 });
  } catch (error) {
    console.error("Program üretilemedi:", error);
    if (error instanceof ProfileIncompleteError) {
      return NextResponse.json({ error: "profile_incomplete" }, { status: 409 });
    }
    if (error instanceof WeightLossBlockedError) {
      return NextResponse.json({ error: "weight_loss_blocked" }, { status: 409 });
    }
    if (error instanceof WeightGainBlockedError) {
      return NextResponse.json({ error: "weight_gain_blocked" }, { status: 409 });
    }
    if (error instanceof AiRateLimitError) {
      return NextResponse.json({ error: "ai_busy" }, { status: 503 });
    }
    return NextResponse.json({ error: "generation_failed" }, { status: 502 });
  }
}