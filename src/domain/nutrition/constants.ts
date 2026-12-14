/** Mifflin-St Jeor BMR'sini günlük harcamaya çeviren aktivite çarpanları */
export const ACTIVITY_FACTORS = {
  SEDENTARY: 1.2,
  LIGHT: 1.375,
  MODERATE: 1.55,
  HIGH: 1.725,
  VERY_HIGH: 1.9,
} as const;

/** 1 kg vücut ağırlığı değişimi için yaklaşık enerji (yaygın kullanılan yaklaşık değer) */
export const KCAL_PER_KG = 7700;

/** Doktor gözetimi dışında önerilen günlük alt sınır (Harvard Health) */
export const MIN_KCAL = { MALE: 1500, FEMALE: 1200 } as const;

/** Haftalık kilo kaybı üst sınırı (NHS/CDC: haftada 0.5–1 kg) */
export const MAX_WEEKLY_LOSS_KG = 1;

/** Haftalık kilo kaybı, vücut ağırlığının oranı olarak (Helms vd. 2014: %0.5–1) */
export const LOSS_RATE = { SLOW: 0.005, MEDIUM: 0.0075, FAST: 0.01 } as const;

/** Haftalık kilo alma oranı; üst sınır %0.5 (kodlamada doğrulanacak, gereksinim dokümanı) */
export const GAIN_RATE = { SLOW: 0.0025, MEDIUM: 0.00375, FAST: 0.005 } as const;

/**
 * Kas kazanma hedefinde haftalık değişim oranı VKİ'ye göre seçilir: normal kiloda hafif fazla
 * (yavaş "lean bulk"), fazla kiloda bakım (rekompozisyon), obezitede hafif açık. Böylece 60 kg ile
 * 100 kg'lık iki kişiye aynı kalori fazlası verilmez.
 */
export const MUSCLE_RATE = { NORMAL: 0.0015, OVERWEIGHT: 0, OBESE: -0.004 } as const;

/** Kilogram başına günlük protein (gram), önerilen 1.6–2.2 aralığında */
export const PROTEIN_G_PER_KG = { LOSE: 2.0, MAINTAIN: 1.6, GAIN: 1.8, MUSCLE: 2.0 } as const;

/** Yağ toplam kalorinin en az bu oranı */
export const FAT_MIN_SHARE = 0.25;

/** Protein toplam kalorinin en fazla bu oranı (yüksek kilolarda proteinin aşırı çıkmaması için) */
export const PROTEIN_MAX_SHARE = 0.4;

export const KCAL_PER_GRAM = { protein: 4, carb: 4, fat: 9 } as const;
/** Döngü sonunda gerçek ve beklenen haftalık değişim farkı bunu aşarsa kalori ayarı önerilir (kg/hafta) */
export const ADJUSTMENT_TOLERANCE_KG = 0.15;

/** Önerilen kalori ayarı bu adıma yuvarlanır */
export const ADJUSTMENT_STEP_KCAL = 50;

/** Bir döngüde önerilebilecek en büyük ayar (kcal/gün) */
export const MAX_CYCLE_ADJUSTMENT_KCAL = 250;

/** Kabul edilen ayarların toplamı bu aralıkta kalır (kcal/gün) */
export const MAX_TOTAL_ADJUSTMENT_KCAL = 500;

/** Kilo eğilimi hesaplamak için tartıların yayılması gereken en kısa süre (gün) */
export const MIN_TREND_SPAN_DAYS = 14;
