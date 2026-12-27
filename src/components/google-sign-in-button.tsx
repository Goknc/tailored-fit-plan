"use client";

import { Button } from "@/components/ui/button";
import { tr } from "@/i18n/tr";

/** Giriş kodu düğmeye basılınca iner; ana sayfanın açılışını yavaşlatmaz */
async function signIn() {
  const { authClient } = await import("@/lib/auth-client");
  await authClient.signIn.social({ provider: "google", callbackURL: "/today" });
}

export function GoogleSignInButton({ className }: { className?: string }) {
  return (
    <Button className={className} onClick={() => void signIn()}>
      {tr.common.signIn}
    </Button>
  );
}
