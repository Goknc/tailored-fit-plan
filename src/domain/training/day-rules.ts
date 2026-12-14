/**
 * Gün türüne göre program yapısı: hangi hareket kalıpları bulunmalı, hangileri sınırlı.
 * AI hareketleri seçer; bu kurallar sonucu doğrular (ör. üst günde dikey çekiş yoksa,
 * alt günün yarısı karınsa ya da pazu/arka kol dengesizse cevap reddedilir).
 */

/** Gün türü başına, önem sırasıyla bulunması gereken ana kaslar ve AI'a anlatılacak kalıplar */
export const DAY_STRUCTURE: Record<string, { required: readonly string[]; slots: string }> = {
  upper: {
    required: ["chest", "lats", "middle back", "shoulders"],
    slots: "horizontal press (chest), vertical pull (pull-up/lat pulldown, lats), horizontal row (middle back), shoulder press or lateral raise, then biceps and triceps",
  },
  lower: {
    required: ["quadriceps", "hamstrings"],
    slots: "squat or leg press pattern (quadriceps), hip hinge such as Romanian deadlift (hamstrings), lunge/split squat or leg extension, leg curl, calf raise, at most one core exercise",
  },
  push: {
    required: ["chest", "shoulders", "triceps"],
    slots: "heavy chest press, incline or second chest press, shoulder press, lateral raise, 1-2 triceps exercises",
  },
  pull: {
    required: ["lats", "middle back", "biceps"],
    slots: "vertical pull (pull-up/lat pulldown), horizontal row, second row or pulldown variation, rear delt or shrug, 1-2 biceps exercises",
  },
  legs: {
    required: ["quadriceps", "hamstrings"],
    slots: "squat or leg press, hip hinge (Romanian deadlift), lunge/split squat or leg extension, leg curl, calf raise",
  },
  full_body_a: {
    required: ["quadriceps", "chest", "lats"],
    slots: "squat pattern, chest press, vertical pull, shoulder press, optionally one core exercise",
  },
  full_body_b: {
    required: ["hamstrings", "middle back", "chest"],
    slots: "hip hinge, row, chest or incline press, lunge or leg press, biceps/triceps",
  },
  chest: { required: ["chest", "triceps"], slots: "flat press, incline press, fly, dips or second press, triceps" },
  back: { required: ["lats", "middle back"], slots: "vertical pull, horizontal row, second pulldown/row variation, back extension" },
  shoulders: { required: ["shoulders"], slots: "overhead press, lateral raise, rear delt fly or face pull, shrug" },
  arms: { required: ["biceps", "triceps"], slots: "biceps and triceps exercises in equal number" },
  core: { required: ["abdominals"], slots: "anti-extension (plank, rollout), flexion (crunch, leg raise), anti-rotation, back extension" },
};

/** Karın hareketi sınırı: karın günü dışında en fazla 1 */
const MAX_CORE = 1;
/** Kol hareketi sınırı: kol günü dışında pazu ve arka kol ayrı ayrı en fazla 2 */
const MAX_ARM = 2;

export type RuleExercise = { primaryMuscles: readonly string[]; nameEn: string };

/** Varyant anahtarı (ör. "upper" iki kez) aynı kuralları kullanır */
export function dayStructure(key: string) {
  return DAY_STRUCTURE[key.replace(/_[ab]$/, "")] ?? DAY_STRUCTURE[key];
}

/**
 * Bir günün hareketlerini yapı kurallarına göre denetler; ilk sorunu (İngilizce, AI'a geri
 * bildirim için) döndürür. `available` o günün adaylarında bulunan kaslardır: adayı olmayan kas
 * istenmez. `maxRequired`: kısa seanslarda (az hareket) yalnızca ilk birkaç kas zorunludur.
 */
export function dayStructureIssue(
  key: string,
  exercises: readonly RuleExercise[],
  available: ReadonlySet<string>,
  maxRequired: number,
): string | null {
  const count = (muscle: string) => exercises.filter((e) => e.primaryMuscles.includes(muscle)).length;
  const structure = dayStructure(key);
  if (structure) {
    const required = structure.required.filter((m) => available.has(m)).slice(0, maxRequired);
    const missing = required.filter((m) => count(m) === 0);
    if (missing.length > 0) return `day type ${key} has no exercise for: ${missing.join(", ")} (needed: ${structure.slots})`;
  }
  if (key !== "core" && count("abdominals") > MAX_CORE) {
    return `day type ${key} has ${count("abdominals")} core exercises; at most ${MAX_CORE}`;
  }
  if (key !== "arms") {
    const biceps = count("biceps");
    const triceps = count("triceps");
    if (biceps > MAX_ARM || triceps > MAX_ARM) return `day type ${key} has too many arm exercises; at most ${MAX_ARM} biceps and ${MAX_ARM} triceps`;
  }
  return null;
}

/**
 * Haftalık pazu/arka kol dengesi: biri diğerinin iki katını ve 2 hareketten fazlasını aşamaz
 * (ör. haftada 6 curl, 2 triceps hareketi reddedilir).
 */
export function weeklyArmBalanceIssue(days: readonly (readonly RuleExercise[])[]): string | null {
  const all = days.flat();
  const biceps = all.filter((e) => e.primaryMuscles.includes("biceps")).length;
  const triceps = all.filter((e) => e.primaryMuscles.includes("triceps")).length;
  if (Math.abs(biceps - triceps) > 2 && Math.max(biceps, triceps) > 2 * Math.min(biceps, triceps)) {
    return `weekly arm work is unbalanced: ${biceps} biceps vs ${triceps} triceps exercises; keep them about equal`;
  }
  return null;
}
