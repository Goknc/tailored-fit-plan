/** Onay metinleri değiştiğinde artırılır; kullanıcılar yeni metni yeniden onaylar */
export const CONSENT_VERSION = "2026-11-v2";

export const CONSENT_TYPES = ["KVKK", "DISCLAIMER", "CROSS_BORDER"] as const;
type ConsentType = (typeof CONSENT_TYPES)[number];

/** Güncel sürümü onaylanmamış onay türleri; boşsa kullanıcı devam edebilir */
export function missingConsents(
  accepted: readonly { type: ConsentType; textVersion: string }[],
  version: string = CONSENT_VERSION,
): ConsentType[] {
  return CONSENT_TYPES.filter(
    (type) => !accepted.some((c) => c.type === type && c.textVersion === version),
  );
}

/** Hesap silme onayında kullanıcının yazması gereken kelime */
export const DELETE_CONFIRM_WORD = "SİL";
