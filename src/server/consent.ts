import { prisma } from "@/lib/prisma";
import { CONSENT_TYPES, CONSENT_VERSION, missingConsents } from "@/domain/consent";

export async function hasCurrentConsents(userId: string): Promise<boolean> {
  const accepted = await prisma.consent.findMany({
    where: { userId, textVersion: CONSENT_VERSION },
    select: { type: true, textVersion: true },
  });
  return missingConsents(accepted).length === 0;
}

/** Güncel metinleri onaylar; eski onay kayıtları geçmiş olarak kalır */
export async function acceptCurrentConsents(userId: string) {
  await prisma.consent.createMany({
    data: CONSENT_TYPES.map((type) => ({ userId, type, textVersion: CONSENT_VERSION })),
  });
}
