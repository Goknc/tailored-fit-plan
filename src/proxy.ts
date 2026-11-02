import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// Hızlı ön kontrol: çerez yoksa giriş sayfasına at.
// Asıl doğrulama sunucu tarafında (src/lib/session.ts) yapılır.
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/today/:path*",
    "/log/:path*",
    "/workout/:path*",
    "/program/:path*",
    "/progress/:path*",
    "/settings/:path*",
    "/onboarding/:path*",
  ],
};