import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { NO_SESSION_PARAM } from "@/lib/no-session";

// Hızlı ön kontrol: çerez yoksa giriş sayfasına at.
// Asıl doğrulama sunucu tarafında (src/lib/session.ts) yapılır.
// Buraya veritabanı kodu alınmaz: her sayfadan önce çalışır, ilk açılışı yavaşlatır.
export function proxy(request: NextRequest) {
  const hasCookie = getSessionCookie(request) !== null;
  // Ana sayfa statik kalsın diye yönlendirme burada. Çerezi olup oturumu geçersiz çıkan, sayfadan
  // NO_SESSION_PARAM ile geri gelir; o burada durur, "/" ile "/today" arasında sonsuza dek dönmez
  if (request.nextUrl.pathname === "/") {
    const signedIn = hasCookie && !request.nextUrl.searchParams.has(NO_SESSION_PARAM);
    return signedIn ? NextResponse.redirect(new URL("/today", request.url)) : NextResponse.next();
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