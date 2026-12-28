import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { NO_SESSION_PARAM } from "@/lib/no-session";
import { prisma } from "@/lib/prisma";
import { hasCurrentConsents } from "@/server/consent";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

/** Giriş yapmamışsa ana sayfaya yönlendirir. */
export async function requireUser() {
  const session = await getSession();
  if (!session) redirect(`/?${NO_SESSION_PARAM}=1`);
  return session.user;
}

export async function hasProfile(userId: string) {
  const profile = await prisma.profile.findUnique({
    where: { userId },
    select: { id: true },
  });
  return profile !== null;
}

/**
 * Giriş yapmamışsa ana sayfaya, profili yoksa onboarding'e, onay metinleri güncellendiyse
 * ve yenisini onaylamadıysa yeniden onay sayfasına yönlendirir. Yerleşim ve sayfa ayrı ayrı
 * çağırır; aynı istekte sorgular bir kez çalışır.
 */
export const requireOnboardedUser = cache(async () => {
  const user = await requireUser();
  const [profile, consents] = await Promise.all([hasProfile(user.id), hasCurrentConsents(user.id)]);
  if (!profile) redirect("/onboarding");
  if (!consents) redirect("/consent");
  return user;
});