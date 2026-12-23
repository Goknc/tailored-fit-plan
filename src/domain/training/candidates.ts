import type { EXPERIENCES, TRAINING_ENVS } from "../profile/enums";
import { isEquipmentAvailable } from "./equipment";
import { isSuitable, type Limitation } from "./suitability";
import type { DayTemplate } from "./week-layout";

type Experience = (typeof EXPERIENCES)[number];
type TrainingEnv = (typeof TRAINING_ENVS)[number];

export type CatalogExercise = {
  id: string;
  nameEn: string;
  level: string;
  mechanic: string | null;
  equipment: string | null;
  primaryMuscles: string[];
};

export const LEVELS_BY_EXPERIENCE: Record<Experience, readonly string[]> = {
  BEGINNER: ["beginner"],
  INTERMEDIATE: ["beginner", "intermediate"],
  ADVANCED: ["beginner", "intermediate", "expert"],
};

/** Kas başına AI'a gönderilecek en fazla aday sayısı (token bütçesi için) */
export const MAX_PER_MUSCLE = 8;
/** Kurallı motorda kas başına aday sayısı: token bütçesi yok, çeşit daha geniş */
export const MAX_PER_MUSCLE_RULES = 16;
/**
 * Kas/güç programına uymayan hareketler: olimpik kaldırışlar (teknik ister, sakatlık riski),
 * denge/rehab hareketleri, sıçramalı ve oyun tipi hareketler. Adaylara hiç girmez.
 */
const EXCLUDED_NAME =
  /\bclean\b|snatch|jerk|swing|balance|downward facing|flutter kick|kipping|muscle up|rope climb|get-up|pirate ship|halo|car drivers|iron cross|london bridges|\bsled\b|battling|power partials|around the worlds|jammer|speed squats|with chains|jump|sprint|spell caster|cocoons|otis-up|figure 8|pass between|landmine 180|judo flip|bottoms up|gorilla|prone manual|platform hamstring|^leg lift$|knee raise|body-up|plyo|anti-gravity|neck press|guillotine|behind the neck|behind neck|bent press|windmill|thruster|isometric|cuban press|bradford|rocky|zercher|jefferson|squat with plate movers|lunge pass through|\bslam\b|sumo high pull|lying (pro|supi)nation|side deadlift/i;

/** Tekrarla değil süreyle yapılan hareketler: program set × tekrar gösterdiği için önerilmez */
const HOLD = /plank|wall sit|side bridge|\bhold\b/i;

export function isProgramWorthy(e: Pick<CatalogExercise, "nameEn">): boolean {
  return !EXCLUDED_NAME.test(e.nameEn) && !HOLD.test(e.nameEn);
}

/**
 * Kas kazanımı için yerleşik temel hareketler, her kasta önem sırasıyla. Adaylar bu sırayla
 * öne alınır; listede olmayanlar sonra gelir (önce bileşik hareketler). Böylece AI'a alfabetik
 * ilk 8 hareket değil, en iyi seçenekler gider.
 */
const STAPLES: readonly string[] = [
  // göğüs
  "Barbell Bench Press - Medium Grip", "Dumbbell Bench Press", "Incline Dumbbell Press",
  "Barbell Incline Bench Press - Medium Grip", "Cable Crossover", "Dumbbell Flyes", "Machine Bench Press",
  "Leverage Chest Press", "Pushups", "Dips - Chest Version", "Butterfly", "Incline Push-Up", "Dumbbell Floor Press", "Dumbbell Floor Fly", "Standing Band Chest Press", "Knee Push-Up",
  // kanat (dikey çekiş)
  "Pullups", "Wide-Grip Lat Pulldown", "Chin-Up", "Close-Grip Front Lat Pulldown", "V-Bar Pulldown",
  "Underhand Cable Pulldowns", "Band Assisted Pull-Up", "One Arm Lat Pulldown", "Straight-Arm Pulldown", "Neutral-Grip Lat Pulldown", "Assisted Pull-Up Machine", "Band Lat Pulldown", "Band Straight-Arm Pulldown",
  "Sliding Floor Lat Pull", "Prone Lat Pull",
  // orta sırt (yatay çekiş)
  "Seated Cable Rows", "Bent Over Barbell Row", "One-Arm Dumbbell Row", "Chest-Supported Dumbbell Row",
  "T-Bar Row with Handle", "Pendlay Row", "Inverted Row", "Bent Over Two-Dumbbell Row",
  "Seated One-arm Cable Pulley Rows", "Leverage High Row", "Chest-Supported Machine Row", "Seated Band Row", "Meadows Row", "Doorway Towel Row", "Reverse Snow Angel",
  // omuz
  "Dumbbell Shoulder Press", "Seated Dumbbell Press", "Standing Military Press", "Machine Shoulder (Military) Press",
  "Side Lateral Raise", "Seated Side Lateral Raise", "Face Pull", "Reverse Flyes", "Arnold Dumbbell Press",
  "Standing Cable Lateral Raise", "Cable Seated Lateral Raise", "Reverse Machine Flyes", "Pike Push-Up", "Prone Y Raise", "Lateral Raise - With Bands", "Machine Lateral Raise", "Landmine Press", "Band Face Pull", "Shoulder Press - With Bands",
  // ön bacak
  "Barbell Squat", "Leg Press", "Goblet Squat", "Hack Squat", "Front Barbell Squat", "Bulgarian Split Squat",
  "Dumbbell Lunges", "Leg Extensions", "Dumbbell Squat", "Split Squat with Dumbbells", "Dumbbell Step Ups",
  "Smith Machine Squat", "Dumbbell Reverse Lunge", "Bodyweight Squat", "Bodyweight Walking Lunge", "Bodyweight Reverse Lunge", "Bodyweight Split Squat", "Bodyweight Step-Up", "Dumbbell Walking Lunge", "Smith Machine Reverse Lunge", "Pendulum Squat", "Dumbbell Front Squat", "Barbell Bulgarian Split Squat", "Heel-Elevated Goblet Squat", "Belt Squat Machine",
  // arka bacak (kalça menteşesi ve bacak bükme)
  "Romanian Deadlift", "Dumbbell Romanian Deadlift", "Lying Leg Curls", "Seated Leg Curl", "Stiff-Legged Dumbbell Deadlift",
  "Stiff-Legged Barbell Deadlift", "Single-Leg Romanian Deadlift", "Standing Leg Curl", "Sliding Leg Curl", "Hamstring Walkout", "Ball Leg Curl",
  "Natural Glute Ham Raise", "Kettlebell One-Legged Deadlift", "Seated Band Hamstring Curl", "Cable Romanian Deadlift", "Kettlebell Deadlift", "Hamstring Bridge", "Single-Leg Hamstring Bridge",
  // kalça
  "Barbell Hip Thrust", "Dumbbell Hip Thrust", "Machine Hip Thrust", "Butt Lift (Bridge)", "Single Leg Glute Bridge", "Pull Through", "Glute Kickback", "One-Legged Cable Kickback", "Banded Glute Bridge", "Frog Pump",
  // baldır
  "Standing Calf Raises", "Seated Calf Raise", "Calf Press On The Leg Press Machine", "Standing Dumbbell Calf Raise",
  "Smith Machine Calf Raise", "Donkey Calf Raises", "Single-Leg Calf Raise", "Bodyweight Calf Raise", "Calf Raises - With Bands", "Seated Dumbbell Calf Raise",
  // pazu
  "Barbell Curl", "Dumbbell Bicep Curl", "Hammer Curls", "Incline Dumbbell Curl", "EZ-Bar Curl", "Preacher Curl",
  "Cable Hammer Curls - Rope Attachment", "Standing Biceps Cable Curl", "Concentration Curls", "Machine Bicep Curl", "Band Biceps Curl", "Kettlebell Biceps Curl", "Bayesian Cable Curl", "Underhand Doorway Row", "Self-Resisted Towel Curl",
  // arka kol
  "Triceps Pushdown - Rope Attachment", "Triceps Pushdown", "Close-Grip Barbell Bench Press", "EZ-Bar Skullcrusher",
  "Cable Rope Overhead Triceps Extension", "Dips - Triceps Version", "Standing Dumbbell Triceps Extension",
  "Bench Dips", "Push-Ups - Close Triceps Position", "Tricep Dumbbell Kickback", "Machine Triceps Extension", "Band Triceps Pushdown", "Cross-Body Cable Triceps Extension",
  // karın
  "Cable Crunch", "Hanging Leg Raise", "Ab Roller", "Dead Bug", "Reverse Crunch", "Crunches",
  "Pallof Press", "Ab Crunch Machine", "Lying Leg Raise", "Banded Pallof Press", "Toe Touch Crunch", "Captain's Chair Leg Raise", "Shoulder Taps",
  // trapez ve bel
  "Dumbbell Shrug", "Barbell Shrug", "Cable Shrugs", "Barbell Deadlift", "Hyperextensions (Back Extensions)", "Bird Dog", "Superman",
];
const STAPLE_RANK = new Map(STAPLES.map((name, i) => [name.toLowerCase(), i]));

/** Yerleşik temel hareket mi? Çeşit artırılırken yalnızca bunlar arasında seçim yapılır */
export const isStaple = (e: Pick<CatalogExercise, "nameEn">): boolean => STAPLE_RANK.has(e.nameEn.toLowerCase());

export function bestFirst(a: CatalogExercise, b: CatalogExercise): number {
  const rank = (e: CatalogExercise) => STAPLE_RANK.get(e.nameEn.toLowerCase()) ?? STAPLES.length;
  const compound = (e: CatalogExercise) => (e.mechanic === "compound" ? 0 : 1);
  return rank(a) - rank(b) || compound(a) - compound(b) || a.nameEn.localeCompare(b.nameEn);
}

/**
 * Bir antrenman günü için katalogdan aday hareketleri seçer:
 * ortamda bulunan ekipman, deneyime uygun seviye, günün hedef kasları.
 */
export function selectCandidates(
  catalog: CatalogExercise[],
  day: DayTemplate,
  env: TrainingEnv,
  experience: Experience,
  excludedIds: ReadonlySet<string> = new Set(),
  limitations: readonly Limitation[] = [],
  maxPerMuscle: number = MAX_PER_MUSCLE,
): CatalogExercise[] {
  const levels = LEVELS_BY_EXPERIENCE[experience];
  const available = catalog.filter(
    (e) => !excludedIds.has(e.id) && isProgramWorthy(e) && isEquipmentAvailable(e.equipment, env) && isSuitable(e, env, limitations),
  );

  const picked = new Map<string, CatalogExercise>();
  for (const muscle of day.focus) {
    const forMuscle = available.filter((e) => e.primaryMuscles.includes(muscle));
    let matching = forMuscle.filter((e) => levels.includes(e.level));
    // Seviyeye uygun hiç hareket yoksa o kas için seviye filtresi gevşer; kas boş kalmasın
    if (matching.length === 0) matching = forMuscle;

    for (const e of [...matching].sort(bestFirst).slice(0, maxPerMuscle)) {
      picked.set(e.id, e);
    }
  }
  return [...picked.values()];
}