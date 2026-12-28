import { z } from "zod";
import type { CatalogExercise } from "../domain/training/candidates";
import { dayStructure, dayStructureIssue, weeklyArmBalanceIssue } from "../domain/training/day-rules";
import { AiResponseError, type ChatMessage } from "./provider";
import { normalizeExplanation } from "../domain/explanation";

export { AiResponseError, normalizeExplanation };

export type PlanDayInput = {
  dayIndex: number;
  key: string;
  focus: readonly string[];
  candidates: CatalogExercise[];
};

export type ProfileSummary = {
  sex: string;
  age: number;
  goal: string;
  experience: string;
  trainingEnv: string;
  daysPerWeek: number;
  /** Hareket kısıtları; boşsa kısıt yok */
  limitations?: readonly string[];
  split: string;
  targetKcal: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  expectedWeeklyChangeKg: number;
};

export type CountLimits = { min: number; max: number };

export type ValidatedPlan = {
  explanation: string;
  days: {
    dayIndex: number;
    exercises: {
      exerciseId: string;
      sets: number;
      repsMin: number;
      repsMax: number;
      restSec: number;
    }[];
  }[];
};

/**
 * Günlük hareket sayısı: yeni başlayan 4–6, orta/ileri 5–8. Hafif tempo (ileri yaş, uzun süre
 * hareketsizlik) seçildiyse daha kısa seans: 3–5. Bel/diz/omuz hassasiyeti sayıyı azaltmaz;
 * yalnızca uygun olmayan hareketler adaylardan çıkar.
 */
export function exerciseCountLimits(experience: string, limited = false): CountLimits {
  if (limited) return { min: 3, max: 5 };
  return experience === "BEGINNER" ? { min: 4, max: 6 } : { min: 5, max: 8 };
}

/** Her aday harekete kısa bir referans verir: e1, e2, ... */
export function assignRefs(days: PlanDayInput[]): Map<string, string> {
  const refs = new Map<string, string>();
  let n = 1;
  for (const day of days) {
    for (const c of day.candidates) {
      if (!refs.has(c.id)) refs.set(c.id, `e${n++}`);
    }
  }
  return refs;
}

export function buildWorkoutMessages(
  profile: ProfileSummary,
  days: PlanDayInput[],
  refs: Map<string, string>,
  limits: CountLimits,
): ChatMessage[] {
  const system = [
    "You are an experienced strength coach designing a weekly workout plan.",
    "Choose exercises ONLY from the candidate refs listed for each day.",
    "Rules:",
    "- Respond with a single JSON object and nothing else.",
    `- For each day choose ${limits.min} to ${limits.max} exercises from THAT day's candidates, using their ref (e.g. "e12"). Never invent refs. No duplicates within a day.`,
    "- Put compound movements first, isolation movements after.",
    "- The days list can contain more days than user.daysPerWeek: then the extra training day rotates from week to week (e.g. 4-day PPL: week 1 push, pull, legs, push; week 2 pull, legs, push, pull; week 3 legs, push, pull, legs), and a day type listed twice is its A and B variant. Give the A and B variants of the same type mostly different exercises (other angles, equipment or grips) so the two sessions in a week are not identical. In the explanation describe this weekly rotation in simple words; never say the user trains more days than user.daysPerWeek, and never mention day numbers above user.daysPerWeek (say e.g. 'the extra day alternates between push and pull from week to week' instead of 'days 5 and 6').",
    "- Build every day from movement slots (given per day below as \"slots\"), one exercise per slot, in that order: big compound lifts first, isolation after. Upper days MUST include a vertical pull (pull-up or lat pulldown) and a horizontal row; lower/leg days MUST include a squat or leg press pattern AND a hip hinge (Romanian deadlift) or leg curl for the hamstrings.",
    "- At most ONE core (abdominal) exercise per day (except a core day). At most 2 biceps and 2 triceps exercises per day, and over the week keep biceps and triceps work about equal.",
    "- Prefer well-known, effective gym staples (e.g. bench press, lat pulldown, rows, squat, leg press, Romanian deadlift, leg curl, lateral raise). Never choose olympic lifts, balance, rehab or stretching movements.",
    "- sets: 2-5. repsMin and repsMax: 5-20, repsMin <= repsMax. restSec: 45-180.",
    "- Volume by goal (unless user.limitations contains GENTLE): MUSCLE (build muscle, hypertrophy) = 3-4 sets per exercise (beginners 3), 6-12 reps on compound lifts and 8-15 on isolation, 90-150 s rest on compounds; a session should take roughly 45-70 minutes. GAIN (gain weight, usually a thin person) = focus on the big compound lifts with progressive load, 3-4 sets of 6-10 reps, 120-180 s rest, fewer isolation exercises, no extra cardio; roughly 45-60 minutes. LOSE = 3 sets, 8-15 reps, 60-90 s rest, roughly 40-60 minutes. MAINTAIN = 3 sets, 8-12 reps. Never give only 2 sets per exercise unless user.limitations contains GENTLE.",
    "- Beginners get simpler, more stable movements (machines, dumbbells) rather than fewer sets.",
    "- user.limitations: the candidates are already filtered for it. GENTLE (older or long inactive person) = keep the whole plan gentle: simplest, most stable movements, 2-3 sets, 10-15 reps, at least 75 s rest. BACK/KNEE/SHOULDER (sensitivity in that area) = keep the normal volume for the goal, but prefer supported, stable versions (machines, chest-supported rows, seated presses) for that area and use controlled, moderate reps (8-15) instead of very heavy low-rep sets. Never suggest pushing through pain.",
    "- Do not make exaggerated or absolute claims (e.g. 'maximizes fat burning', 'guaranteed results'). Keep a modest, realistic tone.",
    `- "explanation": a clear, friendly explanation in Turkish without semicolons, 3 short paragraphs separated by a blank line ("\\n\\n" in JSON), 7-10 sentences in total. Paragraph 1: why this split and number of training days suit the user's goal, experience and training place. Paragraph 2: what each training day focuses on, describing the first user.daysPerWeek days in dayIndex order (day 1, day 2 ...) and then, if there are more days, the weekly rotation in one sentence (by body region, e.g. upper body / lower body) and why the exercises were chosen (including any movement limitations). Paragraph 3: in words only, how eating in a calorie surplus, deficit or at maintenance supports the goal, and practical advice on rest days, sleep and gradually increasing the load when sets feel easy. Use simple everyday words, avoid jargon (explain a term in a few words if you must use one). Address the user informally ("sen", never "siz"). Do not give medical advice. Do not change the numbers you are given.`,
    "- In the explanation do not state specific set, rep, rest, calorie or gram numbers; the user sees them elsewhere, and a mismatch is confusing.",
    'JSON shape: {"explanation": string, "days": [{"dayIndex": number, "exercises": [{"ref": string, "sets": number, "repsMin": number, "repsMax": number, "restSec": number}]}]}',
  ].join("\n");

  // Token sınırı için: aday hareketler bir kez, kısa satırlar halinde; günler yalnızca ref listesi
  const unique = new Map(days.flatMap((d) => d.candidates).map((c) => [c.id, c]));
  const user = [
    `user: ${JSON.stringify(profile)}`,
    "exercises as ref|name|primary muscles|mechanic|equipment:",
    ...[...unique.values()].map((c) =>
      [refs.get(c.id), c.nameEn, c.primaryMuscles.join(","), c.mechanic ?? "-", c.equipment ?? "-"].join("|"),
    ),
    "days as dayIndex|type|focus|slots|candidate refs:",
    ...days.map((d) =>
      [
        d.dayIndex,
        d.key,
        d.focus.join(","),
        dayStructure(d.key)?.slots ?? "-",
        d.candidates.map((c) => refs.get(c.id)).join(","),
      ].join("|"),
    ),
  ].join("\n");

  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}

/** Claude'a verilen cevap şeması (structured outputs); sayı sınırları kodda ayrıca doğrulanır */
export const WORKOUT_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["explanation", "days"],
  properties: {
    explanation: { type: "string" },
    days: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["dayIndex", "exercises"],
        properties: {
          dayIndex: { type: "integer" },
          exercises: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["ref", "sets", "repsMin", "repsMax", "restSec"],
              properties: {
                ref: { type: "string" },
                sets: { type: "integer" },
                repsMin: { type: "integer" },
                repsMax: { type: "integer" },
                restSec: { type: "integer" },
              },
            },
          },
        },
      },
    },
  },
};

/** Sayı aralık dışındaysa reddetmek yerine sınıra çekilir (ör. baldırda 25 tekrar → 20) */
const clampedInt = (min: number, max: number) =>
  z.number().transform((v) => Math.min(max, Math.max(min, Math.round(v))));

const exerciseSchema = z
  .object({
    ref: z.string(),
    sets: clampedInt(2, 5),
    repsMin: clampedInt(5, 20),
    repsMax: clampedInt(5, 20),
    restSec: clampedInt(45, 180),
  })
  .transform((e) => (e.repsMin <= e.repsMax ? e : { ...e, repsMin: e.repsMax, repsMax: e.repsMin }));

const responseSchema = z.object({
  explanation: z.string().min(20).max(3000),
  days: z.array(
    z.object({
      dayIndex: z.number().int(),
      exercises: z.array(exerciseSchema),
    }),
  ),
});

/**
 * AI cevabını doğrular: geçerli JSON mu, sayılar aralıkta mı,
 * her gün var mı, seçilen hareketler o günün adayları arasında mı?
 */
export function parseWorkoutResponse(
  raw: string,
  days: PlanDayInput[],
  refs: Map<string, string>,
  limits: CountLimits,
): ValidatedPlan {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    throw new AiResponseError("Cevap geçerli JSON değil");
  }

  // Bazı cevaplar nesne yerine yalnızca gün dizisi döndürür
  if (Array.isArray(json)) throw new AiResponseError('top-level JSON must be an object {"explanation": ..., "days": [...]}, not an array');
  const parsed = responseSchema.safeParse(json);
  if (!parsed.success) throw new AiResponseError(parsed.error.message);

  const idByRef = new Map([...refs].map(([id, ref]) => [ref, id]));

  const chosenByDay: CatalogExercise[][] = [];
  const result = days.map((day) => {
    const aiDay = parsed.data.days.find((d) => d.dayIndex === day.dayIndex);
    if (!aiDay) throw new AiResponseError(`${day.dayIndex}. gün eksik`);

    const byId = new Map(day.candidates.map((c) => [c.id, c]));
    const seen = new Set<string>();

    const exercises = aiDay.exercises.map((e) => {
      const id = idByRef.get(e.ref);
      if (!id || !byId.has(id)) {
        throw new AiResponseError(`${day.dayIndex}. günde geçersiz hareket: ${e.ref}`);
      }
      if (seen.has(id)) {
        throw new AiResponseError(`${day.dayIndex}. günde tekrar eden hareket: ${e.ref}`);
      }
      seen.add(id);
      return {
        exerciseId: id,
        sets: e.sets,
        repsMin: e.repsMin,
        repsMax: e.repsMax,
        restSec: e.restSec,
      };
    });

    if (exercises.length < limits.min || exercises.length > limits.max) {
      throw new AiResponseError(
        `${day.dayIndex}. günde ${exercises.length} hareket var, ${limits.min}-${limits.max} olmalı`,
      );
    }
    const chosen = exercises.map((e) => byId.get(e.exerciseId)!);
    const available = new Set(day.candidates.flatMap((c) => c.primaryMuscles));
    const issue = dayStructureIssue(day.key, chosen, available, limits.min);
    if (issue) throw new AiResponseError(`day ${day.dayIndex}: ${issue}`);
    chosenByDay.push(chosen);
    return { dayIndex: day.dayIndex, exercises };
  });
  const armIssue = weeklyArmBalanceIssue(chosenByDay);
  if (armIssue) throw new AiResponseError(armIssue);

  return { explanation: normalizeExplanation(parsed.data.explanation), days: result };
}
