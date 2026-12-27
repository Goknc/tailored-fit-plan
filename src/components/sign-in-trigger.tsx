"use client";

/** Giriş kodu düğmeye basılınca iner; ana sayfanın açılışını yavaşlatmaz */
async function signIn() {
  const { authClient } = await import("@/lib/auth-client");
  await authClient.signIn.social({ provider: "google", callbackURL: "/today" });
}

/**
 * Yalnızca tıklamayı yakalar. Yazı ve sınıflar dışarıdan gelir; böylece metin dosyası ve
 * düğme kütüphanesi ana sayfanın tarayıcıya inen koduna girmez.
 */
export function SignInTrigger({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <button type="button" data-slot="button" className={className} onClick={() => void signIn()}>
      {children}
    </button>
  );
}
