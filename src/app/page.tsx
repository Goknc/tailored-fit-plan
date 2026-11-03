import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { tr } from "@/i18n/tr";

export default async function LandingPage() {
  const session = await getSession();
  if (session) redirect("/today");

  return (
    <main className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl font-bold">ShapeOnYou</h1>
      <p className="text-neutral-600">
        {tr.landing.tagline}
      </p>
      <GoogleSignInButton />
    </main>
  );
}