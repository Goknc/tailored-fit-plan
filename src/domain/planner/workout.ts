import { isStaple, type CatalogExercise } from "../training/candidates";
import { dayStructureIssue, weeklyArmBalanceIssue } from "../training/day-rules";

/**
 * Kurallı antrenman planlayıcısı: yapay zekâ olmadan, günün adaylarından hareket seçer ve
 * hedefe/deneyime göre set, tekrar ve dinlenme verir. Seçim gün türünün hareket kalıplarına
 * göre yapılır (ör. üst gün: yatay itiş, dikey çekiş, yatay çekiş, omuz, kol); aynı gün türü
 * haftada iki kez geliyorsa ikinci varyant farklı hareketlerle kurulur.
 */

export type PlannerDay = {
  dayIndex: number;
  key: string;
  candidates: readonly CatalogExercise[];
};

export type PlannerProfile = {
  goal: string;
  experience: string;
  limitations: readonly string[];
};

export type PlannedExercise = {
  exerciseId: string;
  sets: number;
  repsMin: number;
  repsMax: number;
  restSec: number;
};

export type PlannedDay = { dayIndex: number; exercises: PlannedExercise[] };

/** 0 ile 1 arasında sayı üreten rastgele kaynak; testlerde sabitlenebilir */
export type Rng = () => number;

type Slot = {
  muscle: string;
  /** Hareket adında aranacak kalıp (ör. dikey çekiş: pulldown, pull-up) */
  name?: RegExp;
  mechanic?: "compound" | "isolation";
  /** Kalıba uyan yoksa atlanır; aynı kastan başka hareket konmaz (ör. çekiş gününde omuz presi olmaz) */
  strict?: boolean;
};

const VERTICAL_PULL = /pulldown|pull-?up|chin-?up/i;
const ROW = /row/i;
const PRESS = /press|push-?up|dip/i;
const FLAT_PRESS = /^(?!.*(incline|decline)).*(bench press|chest press|push-?up)/i;
const INCLINE = /incline/i;
const FLY = /fly|flye|crossover|butterfly|pec deck/i;
const OVERHEAD = /shoulder press|military|arnold|overhead press|seated dumbbell press/i;
const LATERAL = /lateral raise/i;
const REAR_DELT = /face pull|reverse fly|reverse machine|rear delt/i;
const SQUAT = /squat|leg press/i;
const HINGE = /deadlift|good morning|glute ham|pull through/i;
const LUNGE = /lunge|split squat|step up|leg extension/i;
const LEG_CURL = /leg curl|hamstring curl|hamstring walkout/i;
const SHRUG = /shrug/i;

const s = (muscle: string, name?: RegExp, mechanic?: Slot["mechanic"]): Slot => ({ muscle, name, mechanic });

/** Gün türüne göre hareket kalıpları, önem sırasıyla; ilk N tanesi kullanılır */
const DAY_SLOTS: Record<string, readonly Slot[]> = {
  upper: [
    s("chest", PRESS, "compound"), s("lats", VERTICAL_PULL), s("middle back", ROW), s("shoulders", OVERHEAD),
    s("biceps"), s("triceps"), s("chest", INCLINE), s("shoulders", LATERAL),
  ],
  lower: [
    s("quadriceps", SQUAT), s("hamstrings", HINGE), s("quadriceps", LUNGE), s("hamstrings", LEG_CURL),
    s("calves"), s("abdominals"), s("glutes"), s("quadriceps"),
  ],
  push: [
    s("chest", FLAT_PRESS, "compound"), s("chest", INCLINE), s("shoulders", OVERHEAD), s("shoulders", LATERAL),
    s("triceps"), s("chest", FLY), s("triceps"), s("shoulders"),
  ],
  pull: [
    s("lats", VERTICAL_PULL), s("middle back", ROW), s("biceps"), s("middle back"), { ...s("shoulders", REAR_DELT), strict: true },
    s("biceps"), s("traps", SHRUG), s("lats"),
  ],
  legs: [
    s("quadriceps", SQUAT), s("hamstrings", HINGE), s("quadriceps", LUNGE), s("hamstrings", LEG_CURL),
    s("calves"), s("abdominals"), s("glutes"), s("quadriceps"),
  ],
  full_body_a: [
    s("quadriceps", SQUAT), s("chest", PRESS, "compound"), s("lats", VERTICAL_PULL), s("hamstrings", LEG_CURL),
    s("shoulders", OVERHEAD), s("abdominals"), s("biceps"), s("calves"),
  ],
  full_body_b: [
    s("hamstrings", HINGE), s("middle back", ROW), s("chest", INCLINE), s("quadriceps", LUNGE),
    s("triceps"), s("biceps"), s("shoulders", LATERAL), s("calves"),
  ],
  chest: [
    s("chest", FLAT_PRESS, "compound"), s("chest", INCLINE), s("chest", FLY), s("triceps"), s("chest"), s("triceps"), s("chest"),
  ],
  back: [
    s("lats", VERTICAL_PULL), s("middle back", ROW), s("lats"), s("middle back"), s("lower back"), s("lats"), s("middle back"),
  ],
  shoulders: [
    s("shoulders", OVERHEAD), s("shoulders", LATERAL), s("shoulders", REAR_DELT), s("traps", SHRUG), s("shoulders"),
    s("shoulders"), s("traps"),
  ],
  arms: [s("biceps"), s("triceps"), s("biceps"), s("triceps"), s("biceps"), s("triceps"), s("forearms")],
  core: [s("abdominals"), s("abdominals"), s("lower back"), s("abdominals"), s("abdominals"), s("lower back")],
};

const baseKey = (key: string) => key.replace(/_[ab]$/, "");

function slotsFor(key: string): readonly Slot[] {
  return DAY_SLOTS[key] ?? DAY_SLOTS[baseKey(key)] ?? [];
}

/**
 * Günlük hareket sayısı: deneyime göre, hafif tempoda daha kısa. Üst gün en çok kası taşır (göğüs,
 * sırt, omuz, kollar); orada bir hareket fazla olmazsa göğüs haftalık yeterli sete ulaşmaz.
 */
export function targetExerciseCount(experience: string, limits: { min: number; max: number }, gentle: boolean, key = ""): number {
  const wide = key === "upper" || key.startsWith("full_body");
  const wanted = gentle ? 4 : experience === "BEGINNER" ? (wide ? 6 : 5) : experience === "INTERMEDIATE" ? (key === "upper" ? 7 : 6) : 7;
  return Math.min(limits.max, Math.max(limits.min, wanted));
}

function matches(e: CatalogExercise, slot: Slot): boolean {
  return (
    e.primaryMuscles.includes(slot.muscle) &&
    (!slot.name || slot.name.test(e.nameEn)) &&
    (!slot.mechanic || e.mechanic === slot.mechanic)
  );
}

/**
 * Sıralı listeden seçim: adaylar en iyi hareket önde gelecek şekilde sıralıdır. Çoğunlukla
 * ilk üç uygun hareketten biri, daha seyrek olarak sıradaki temel hareketler seçilir; böylece
 * programlar hep aynı olmaz. Temel listede olmayan hareket ilk üçün dışından gelmez.
 */
function pickRanked(list: readonly CatalogExercise[], rng: Rng): CatalogExercise | undefined {
  const options = list.filter((e, i) => i < 3 || isStaple(e)).slice(0, PICK_WEIGHTS.length);
  let r = rng() * PICK_WEIGHTS.slice(0, options.length).reduce((a, b) => a + b, 0);
  return options.find((_, i) => (r -= PICK_WEIGHTS[i]) < 0) ?? options.at(-1);
}
const PICK_WEIGHTS = [40, 22, 13, 8, 6, 5, 3, 3];

const isHeavy = (e: Pick<CatalogExercise, "mechanic" | "nameEn">) => e.mechanic === "compound" && !REAR_DELT.test(e.nameEn);

/** Hedef, deneyim ve kısıtlara göre set/tekrar/dinlenme */
export function prescription(
  exercise: Pick<CatalogExercise, "mechanic" | "primaryMuscles"> & Partial<Pick<CatalogExercise, "nameEn" | "equipment">>,
  profile: PlannerProfile,
): Omit<PlannedExercise, "exerciseId"> {
  // Face pull katalogda bileşik görünür ama ağır, düşük tekrarlı yapılmaz
  const compound = isHeavy({ mechanic: exercise.mechanic, nameEn: exercise.nameEn ?? "" });
  const muscle = exercise.primaryMuscles[0] ?? "";
  const beginner = profile.experience === "BEGINNER";
  const gentle = profile.limitations.includes("GENTLE");
  const sensitive = profile.limitations.some((l) => l === "BACK" || l === "KNEE" || l === "SHOULDER");

  let p: Omit<PlannedExercise, "exerciseId">;
  if (muscle === "abdominals") p = { sets: 3, repsMin: 12, repsMax: 20, restSec: 45 };
  else if (muscle === "calves") p = { sets: 3, repsMin: 12, repsMax: 20, restSec: 60 };
  else if (gentle) p = { sets: compound ? 3 : 2, repsMin: 10, repsMax: 15, restSec: compound ? 90 : 75 };
  else if (profile.goal === "MUSCLE") {
    p = compound
      ? { sets: beginner ? 3 : 4, repsMin: beginner ? 8 : 6, repsMax: beginner ? 12 : 10, restSec: 120 }
      : { sets: 3, repsMin: 10, repsMax: 15, restSec: 75 };
  } else if (profile.goal === "GAIN") {
    p = compound
      ? { sets: beginner ? 3 : 4, repsMin: 6, repsMax: 10, restSec: 150 }
      : { sets: 3, repsMin: 8, repsMax: 12, restSec: 90 };
  } else if (profile.goal === "LOSE") {
    p = compound ? { sets: 3, repsMin: 8, repsMax: 12, restSec: 75 } : { sets: 3, repsMin: 12, repsMax: 15, restSec: 60 };
  } else {
    p = compound ? { sets: 3, repsMin: 8, repsMax: 12, restSec: 90 } : { sets: 3, repsMin: 10, repsMax: 12, restSec: 60 };
  }
  // Bel/diz/omuz hassasiyeti: çok ağır, düşük tekrarlı set yok
  if (sensitive && p.repsMin < 8) p = { ...p, repsMin: 8, repsMax: Math.max(p.repsMax, 12) };
  // Ağırlıksız hareketlerde (şınav, vücut ağırlığıyla squat) yük artmaz, tekrar artar; barfiks ve dips zaten ağırdır
  if (exercise.equipment === "body only" && !HARD_BODYWEIGHT.test(exercise.nameEn ?? "") && p.repsMax < 20) {
    p = { ...p, repsMin: 10, repsMax: 20 };
  }
  return p;
}

/** Yeni başlayanın çoğunlukla tek tekrar bile yapamadığı vücut ağırlığı hareketleri */
const HARD_BODYWEIGHT = /^(?!.*(assisted|bench)).*(pull-?ups?|chin-?ups?|\bdips?\b)/i;

/** Aynı kas için başka aday varken yeni başlayana çok zor hareketleri çıkarır; aday azsa dokunmaz */
function suitableCandidates(candidates: readonly CatalogExercise[], profile: PlannerProfile, minCount: number, key: string): readonly CatalogExercise[] {
  const easy = profile.experience === "BEGINNER" || profile.limitations.includes("GENTLE");
  // Diz üstü şınav yeni başlayanlar içindir; deneyimliye çok hafif gelir
  if (!easy) return candidates.filter((e) => e.nameEn !== "Knee Push-Up");
  const avoid = (e: CatalogExercise) => HARD_BODYWEIGHT.test(e.nameEn);
  const covered = new Set(candidates.filter((e) => !avoid(e)).flatMap((e) => e.primaryMuscles));
  const result = candidates.filter((e) => !avoid(e) || !e.primaryMuscles.every((m) => covered.has(m)));
  return result.filter((e) => key === "core" || !e.primaryMuscles.includes("abdominals")).length >= minCount ? result : candidates;
}

/** Çekiş gününde omuzdan yalnızca arka omuz hareketleri aday olur; presler itiş gününün işi */
const dayCandidates = (d: PlannerDay) =>
  d.key === "pull" ? d.candidates.filter((e) => !e.primaryMuscles.includes("shoulders") || REAR_DELT.test(e.nameEn)) : d.candidates;

/** Kalan yer doldurulurken bir kastan günde en fazla bu kadar hareket (tek bölge günleri hariç) */
const MAX_PER_MUSCLE_DAY = 2;
const SINGLE_MUSCLE_DAYS = new Set(["chest", "back", "shoulders", "arms", "core"]);

/** Bir günün hareketlerini kalıplara göre seçer; `avoid` önceki varyantta kullanılanlardır */
function pickDay(
  day: PlannerDay,
  count: number,
  minCount: number,
  avoid: ReadonlySet<string>,
  rng: Rng,
): CatalogExercise[] {
  const chosen: CatalogExercise[] = [];
  const used = new Set<string>();
  const take = (list: readonly CatalogExercise[]) => {
    const fresh = list.filter((e) => !used.has(e.id));
    // Önceki varyantta olmayanlar önce; yoksa aynı hareket tekrar edebilir
    const preferred = fresh.filter((e) => !avoid.has(e.id));
    const e = pickRanked(preferred.length > 0 ? preferred : fresh, rng);
    if (e) {
      chosen.push(e);
      used.add(e.id);
    }
    return e;
  };

  for (const slot of slotsFor(day.key)) {
    if (chosen.length >= count) break;
    if (!take(day.candidates.filter((e) => matches(e, slot))) && !slot.strict) {
      // Kalıba uyan yoksa aynı kastan herhangi bir hareket
      const same = take(day.candidates.filter((e) => e.primaryMuscles.includes(slot.muscle)));
      // Evde kanat hareketi yoksa (barfiks demiri, makine yok) sırt, kürek çekişiyle çalışır
      if (!same && slot.muscle === "lats") take(day.candidates.filter((e) => e.primaryMuscles.includes("middle back")));
    }
  }
  // Eksik kalırsa (ör. ekipmansız ortamda az aday) kalan adaylardan tamamlanır
  while (chosen.length < count) {
    const load = (e: CatalogExercise) => chosen.filter((c) => c.primaryMuscles[0] === e.primaryMuscles[0]).length;
    const rest = day.candidates.filter((e) => !used.has(e.id) && !e.primaryMuscles.includes("abdominals"));
    // En az çalışan kas önce; aynı kasa üçüncü hareket yalnızca alt sınır dolmadıysa
    const least = Math.min(...rest.map(load));
    if (rest.length === 0 || (least >= MAX_PER_MUSCLE_DAY && chosen.length >= minCount && !SINGLE_MUSCLE_DAYS.has(day.key))) break;
    take(rest.filter((e) => load(e) === least));
  }
  // Bileşik hareketler önce, izole hareketler sonra, karın en sonda (yorgun karın squat'ta beli korumaz)
  const order = (e: CatalogExercise) => (e.primaryMuscles.includes("abdominals") ? 2 : isHeavy(e) ? 0 : 1);
  return chosen.toSorted((a, b) => order(a) - order(b));
}

/**
 * Bir günün yapı kurallarına uymasını sağlar: zorunlu kası eksikse sondaki hareketin yerine
 * o kastan bir hareket konur, fazla karın/kol hareketi çıkarılır.
 */
function repairDay(day: PlannerDay, chosen: CatalogExercise[], minCount: number): CatalogExercise[] {
  let result = [...chosen];
  const available = new Set(day.candidates.flatMap((c) => c.primaryMuscles));
  for (let i = 0; i < 6; i++) {
    const issue = dayStructureIssue(day.key, result, available, minCount);
    if (!issue) break;
    const missing = /no exercise for: (.+?) \(/.exec(issue)?.[1]?.split(", ")[0];
    if (missing) {
      const add = day.candidates.find((c) => c.primaryMuscles.includes(missing) && !result.some((r) => r.id === c.id));
      if (!add) break;
      result = result.length >= minCount ? [...result.slice(0, -1), add] : [...result, add];
      continue;
    }
    // Fazla karın ya da kol hareketi: o kastan sondaki hareket çıkarılır
    const count = (m: string) => result.filter((e) => e.primaryMuscles.includes(m)).length;
    const muscle = /core/.test(issue) ? "abdominals" : count("biceps") >= count("triceps") ? "biceps" : "triceps";
    const index = result.findLastIndex((e) => e.primaryMuscles.includes(muscle));
    if (index < 0) break;
    result.splice(index, 1);
  }
  // Alt sınırın altında kaldıysa kuralları bozmayan adaylarla tamamlanır
  for (const c of day.candidates) {
    if (result.length >= minCount) break;
    if (result.some((r) => r.id === c.id)) continue;
    const trial = [...result, c];
    if (!dayStructureIssue(day.key, trial, available, minCount)) result = trial;
  }
  return result;
}

export function planWorkoutDays(
  days: readonly PlannerDay[],
  profile: PlannerProfile,
  limits: { min: number; max: number },
  rng: Rng = Math.random,
): PlannedDay[] {
  // Aynı gün türünün önceki varyantlarında seçilen hareketler: B günü A'dan farklı olsun
  const usedByKey = new Map<string, Set<string>>();

  const chosenDays = days.map((d) => {
    const day = { ...d, candidates: suitableCandidates(dayCandidates(d), profile, limits.min, d.key) };
    const avoid = usedByKey.get(day.key) ?? new Set<string>();
    const count = targetExerciseCount(profile.experience, limits, profile.limitations.includes("GENTLE"), day.key);
    const chosen = repairDay(day, pickDay(day, count, limits.min, avoid, rng), limits.min);
    usedByKey.set(day.key, new Set([...avoid, ...chosen.map((e) => e.id)]));
    return { day, chosen };
  });

  // Haftalık pazu/arka kol dengesi bozulduysa fazla olan taraftan izole hareket çıkarılır
  for (let i = 0; i < 10 && weeklyArmBalanceIssue(chosenDays.map((d) => d.chosen)); i++) {
    const all = chosenDays.flatMap((d) => d.chosen);
    const biceps = all.filter((e) => e.primaryMuscles.includes("biceps")).length;
    const triceps = all.filter((e) => e.primaryMuscles.includes("triceps")).length;
    const extra = biceps > triceps ? "biceps" : "triceps";
    // Günün yapı kuralını bozmayan ilk çıkarma yapılır (ör. göğüs gününün tek arka kol hareketi kalır)
    let removed = false;
    for (const d of chosenDays) {
      if (d.chosen.length <= limits.min) continue;
      const index = d.chosen.findLastIndex((e) => e.primaryMuscles.includes(extra));
      if (index < 0) continue;
      const trial = d.chosen.filter((_, i) => i !== index);
      const available = new Set(d.day.candidates.flatMap((c) => c.primaryMuscles));
      if (dayStructureIssue(d.day.key, trial, available, limits.min)) continue;
      d.chosen = trial;
      removed = true;
      break;
    }
    if (!removed) break;
  }

  return chosenDays.map(({ day, chosen }) => ({
    dayIndex: day.dayIndex,
    exercises: chosen.map((e) => ({ exerciseId: e.id, ...prescription(e, profile) })),
  }));
}
