"use client";

import { authClient } from "@/lib/auth-client";

export default function Home() {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) return <p className="p-8">Yükleniyor...</p>;

  return (
    <main className="p-8 space-y-4">
      {session ? (
        <>
          <p>
            Merhaba {session.user.name} ({session.user.email})
          </p>
          <button
            className="rounded bg-neutral-900 px-4 py-2 text-white"
            onClick={() => authClient.signOut()}
          >
            Çıkış yap
          </button>
        </>
      ) : (
        <button
          className="rounded bg-neutral-900 px-4 py-2 text-white"
          onClick={() =>
            authClient.signIn.social({ provider: "google", callbackURL: "/" })
          }
        >
          Google ile giriş yap
        </button>
      )}
    </main>
  );
}
