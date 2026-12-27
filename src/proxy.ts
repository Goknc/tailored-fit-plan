import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { auth } from "@/lib/auth";

// Hızlı ön kontrol: çerez yoksa giriş sayfasına at.
// Asıl doğrulama sunucu tarafında (src/lib/session.ts) yapılır.
export async function proxy(request: NextRequest) {
  const hasCookie = getSessionCookie(request) !== null;
  // Ana sayfa statik kalsın diye yönlendirme burada. Oturum gerçekten geçerli mi diye bakılır:
  // yalnızca çereze güvenilse süresi dolmuş oturum "/" ile "/today" arasında sonsuza dek dönerdi
  if (request.nextUrl.pathname === "/") {
    const session = hasCookie ? await auth.api.getSession({ headers: request.headers }) : null;
    return session ? NextResponse.redirect(new URL("/today", request.url)) : NextResponse.next();
  }
  if (!hasCookie) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/today/:path*",
    "/log/:path*",
    "/workout/:path*",
    "/program/:path*",
    "/progress/:path*",
    "/settings/:path*",
    "/onboarding/:path*",
  ],
};