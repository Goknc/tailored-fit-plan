import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { searchExercises } from "@/server/workout-log";

export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const query = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 60);
  return NextResponse.json({ exercises: await searchExercises(query) });
}
