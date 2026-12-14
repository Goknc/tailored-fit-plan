/** Dünya Sağlık Örgütü'nün zayıflık sınırı */
export const UNDERWEIGHT_BMI = 18.5;

/** Dünya Sağlık Örgütü'nün fazla kilo sınırı */
export const OVERWEIGHT_BMI = 25;
/** Obezite sınırı */
export const OBESE_BMI = 30;

export function calculateBmi(weightKg: number, heightCm: number): number {
  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}

/** VKİ zayıflık sınırının altındaysa kilo verme hedefi sunulmaz. */
export function canChooseWeightLoss(weightKg: number, heightCm: number): boolean {
  return calculateBmi(weightKg, heightCm) >= UNDERWEIGHT_BMI;
}

/** VKİ fazla kilo sınırındaysa ya da üstündeyse kilo alma hedefi sunulmaz; kas kazanmak seçilebilir. */
export function canChooseWeightGain(weightKg: number, heightCm: number): boolean {
  return calculateBmi(weightKg, heightCm) < OVERWEIGHT_BMI;
}