"use client";

import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";

export function GoogleSignInButton() {
  return (
    <Button
      onClick={() =>
        authClient.signIn.social({ provider: "google", callbackURL: "/today" })
      }
    >
      Google ile giriş yap
    </Button>
  );
}