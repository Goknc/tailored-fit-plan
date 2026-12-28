/**
 * Günlük yaşamın (antrenman HARİÇ) bazal metabolizmaya çarpanı. Yaygın 1.2/1.375/1.55... tablosu
 * antrenmanı da içerir; bizde kullanıcıya antrenman dışı hareketi sorulur, antrenman ayrıca eklenir.
 * FAO/WHO/UNU'ya göre normal yaşayan hareketsiz yetişkin 1.40–1.69 aralığındadır: en az antrenmanla
 * (haftada 2 gün) hareketsiz profil 1.40'a denk gelir.
 */
export const ACTIVITY_FACTORS = {
  SEDENTARY: 1.35,
  LIGHT: 1.45,
  MODERATE: 1.55,
  HIGH: 1.7,
  VERY_HIGH: 1.85,
} as const;

/** Ağırlık antrenmanının MET değeri (Compendium of Physical Activities: 3.5–6) ve ortalama süresi (saat) */
export const TRAINING_MET = 5;
export const TRAINING_HOURS = 1;
/** Hafif ev programı: evde hafif egzersiz (Compendium: 2,8), yaklaşık yarım saat */
export const SOFT_TRAINING_MET = 2.8;
export const SOFT_TRAINING_HOURS = 0.5;

/** 1 kg vücut ağırlığı değişimi için yaklaşık enerji (yaygın kullanılan yaklaşık değer) */
export const KCAL_PER_KG = 7700;

/** Doktor gözetimi dışında önerilen günlük alt sınır (Harvard Health) */
export const MIN_KCAL = { MALE: 1500, FEMALE: 1200 } as const;

/**
 * Haftalık en fazla kayıp (kg). Güvenli üst sınır 1 kg; diğer hızların sınırı daha düşük, yoksa
 * çok kilolularda bütün hızlar aynı hedefe düşerdi.
 */
export const MAX_WEEKLY_LOSS_KG = { SLOW: 0.6, MEDIUM: 0.8, FAST: 1 } as const;

/** Haftalık kilo kaybı, vücut ağırlığının oranı olarak (Helms vd. 2014: %0.5–1) */
export const LOSS_RATE = { SLOW: 0.005, MEDIUM: 0.0075, FAST: 0.01 } as const;

/**
 * Günlük açık, harcamanın en fazla bu oranı (2013 AHA/ACC/TOS: 500–750 kcal ya da %30). Hafif
 * kişilerde aşırı açığı önler; çok kilolularda da hızların birbirinden farklı kalmasını sağlar.
 */
export const MAX_DEFICIT_SHARE = { SLOW: 0.15, MEDIUM: 0.225, FAST: 0.3 } as const;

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

/**
 * Fazla kiloda protein gerçek kiloya göre değil düzeltilmiş kiloya göre verilir: VKİ 25'teki kilo +
 * fazlalığın bu oranı. Yağ dokusu kas kadar protein gerektirmez.
 */
export const EXCESS_WEIGHT_SHARE = 0.25;

/** Yağ toplam kalorinin en az bu oranı */
export const FAT_MIN_SHARE = 0.25;

/**
 * "Düşük karbonhidrat" tercihinde karbonhidratın kalorideki payı (yaygın tanım: %26'nın altı); kalan
 * kalori yağdan gelir. Normal karbonhidrat hedefi verilse uygun besinlerle tutmaz, menüler kaloride eksik kalır.
 */
export const LOW_CARB_KCAL_SHARE = 0.2;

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
