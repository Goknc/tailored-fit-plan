import { SignInTrigger } from "@/components/sign-in-trigger";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";

export function GoogleSignInButton({ className }: { className?: string }) {
  return <SignInTrigger className={cn(buttonVariants(), className)}>{tr.common.signIn}</SignInTrigger>;
}
