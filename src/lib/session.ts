import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

/** Giriş yapmamışsa ana sayfaya yönlendirir. */
export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/");
  return session.user;
}

export async function hasProfile(userId: string) {
  const profile = await prisma.profile.findUnique({
    where: { userId },
    select: { id: true },
  });
  return profile !== null;
}

/** Giriş yapmamışsa ana sayfaya, profili yoksa onboarding'e yönlendirir. */
export async function requireOnboardedUser() {
  const user = await requireUser();
  if (!(await hasProfile(user.id))) redirect("/onboarding");
  return user;
}