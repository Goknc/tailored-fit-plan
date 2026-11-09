"use client";

import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { tr } from "@/i18n/tr";

export function GoogleSignInButton({ className }: { className?: string }) {
  return (
    <Button
      className={className}
      onClick={() =>
        authClient.signIn.social({ provider: "google", callbackURL: "/today" })
      }
    >
      {tr.common.signIn}
    </Button>
  );
}