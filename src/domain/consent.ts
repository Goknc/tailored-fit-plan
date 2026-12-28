/** Onay metinleri değiştiğinde artırılır; kullanıcılar yeni metni yeniden onaylar */
export const CONSENT_VERSION = "2026-12-v5";

export const CONSENT_TYPES = ["KVKK", "DISCLAIMER"] as const;
/** CROSS_BORDER artık istenmiyor (yapay zekaya veri gönderilmiyor), eski kayıtlarda duruyor */
type ConsentType = (typeof CONSENT_TYPES)[number] | "CROSS_BORDER";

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
