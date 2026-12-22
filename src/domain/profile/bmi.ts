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
/** Hedefin VKİ sınırına bu kadar kala (yaklaşık 1,5 kg) kullanıcı önceden uyarılır */
export const NEAR_LIMIT_BMI = 0.5;

export type GoalLimit = {
  /** near: sınıra çok yakın; crossed: sınır geçildi, hedef artık önerilmez */
  status: "near" | "crossed";
  goal: "LOSE" | "GAIN";
  /** Kilo vermede izin verilen en düşük, kilo almada hedefin kapandığı kilo (0,1 kg'a yuvarlı) */
  limitKg: number;
  /** Sınır geçilince önerilen hedef */
  nextGoal: "MAINTAIN" | "MUSCLE";
};

/** Kilo verme/alma hedefinin VKİ sınırına göre durumu; sorun yoksa null */
export function goalLimit(goal: string | undefined, weightKg: number, heightCm: number): GoalLimit | null {
  if (goal !== "LOSE" && goal !== "GAIN") return null;
  const losing = goal === "LOSE";
  const bmi = calculateBmi(weightKg, heightCm);
  const allowed = losing ? canChooseWeightLoss(weightKg, heightCm) : canChooseWeightGain(weightKg, heightCm);
  const distance = losing ? bmi - UNDERWEIGHT_BMI : OVERWEIGHT_BMI - bmi;
  if (allowed && distance > NEAR_LIMIT_BMI) return null;
  const exactKg = (losing ? UNDERWEIGHT_BMI : OVERWEIGHT_BMI) * (heightCm / 100) ** 2;
  return {
    status: allowed ? "near" : "crossed",
    goal,
    // Küçük pay: 81.00000001 gibi kayan nokta hatası 81.1'e yuvarlanmasın
    limitKg: Math.ceil(exactKg * 10 - 1e-6) / 10,
    nextGoal: losing ? "MAINTAIN" : "MUSCLE",
  };
}
