/** Dünya Sağlık Örgütü'nün zayıflık sınırı */
export const UNDERWEIGHT_BMI = 18.5;

export function calculateBmi(weightKg: number, heightCm: number): number {
  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}

/** VKİ zayıflık sınırının altındaysa kilo verme hedefi sunulmaz. */
export function canChooseWeightLoss(weightKg: number, heightCm: number): boolean {
  return calculateBmi(weightKg, heightCm) >= UNDERWEIGHT_BMI;
}