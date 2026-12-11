import { z } from "zod";
import type { CatalogExercise } from "../domain/training/candidates";
import { AiResponseError, type ChatMessage } from "./provider";

export { AiResponseError };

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
 * Günlük hareket sayısı: yeni başlayan 4–6, orta/ileri 5–8. Hareket kısıtı varsa (hafif tempo,
 * bel/diz/omuz) daha kısa seans: 3–5.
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
    "- The days list can contain more days than user.daysPerWeek: then the extra training day rotates from week to week (e.g. 4-day PPL: week 1 push, pull, legs, push; week 2 pull, legs, push, pull; week 3 legs, push, pull, legs), and a day type listed twice is its A and B variant. Give the A and B variants of the same type mostly different exercises (other angles, equipment or grips) so the two sessions in a week are not identical. In the explanation describe this weekly rotation in simple words; never say the user trains more days than user.daysPerWeek.",
    "- Cover the day's focus muscles in a balanced way.",
    "- sets: 2-5. repsMin and repsMax: 5-20, repsMin <= repsMax. restSec: 45-180.",
    "- Volume by goal (unless limitations apply): GAIN (muscle) = 3-4 sets per exercise (beginners 3), 6-12 reps on compound lifts and 8-15 on isolation, 90-150 s rest on compounds; a session should take roughly 45-70 minutes. LOSE = 3 sets, 8-15 reps, 60-90 s rest, roughly 40-60 minutes. MAINTAIN = 3 sets, 8-12 reps. Never give only 2 sets per exercise unless user.limitations is not empty.",
    "- Beginners get simpler, more stable movements (machines, dumbbells) rather than fewer sets.",
    "- If user.limitations is not empty the candidates are already filtered for it; additionally keep the plan gentle: choose the simplest, most stable movements, 2-3 sets, 10-15 reps, at least 75 s rest, and never suggest pushing through pain. GENTLE = older or long inactive person; BACK/KNEE/SHOULDER = sensitivity in that area.",
    "- Do not make exaggerated or absolute claims (e.g. 'maximizes fat burning', 'guaranteed results'). Keep a modest, realistic tone.",
    `- "explanation": a clear, friendly explanation in Turkish, 3 short paragraphs separated by a blank line ("\\n\\n" in JSON), 7-10 sentences in total. Paragraph 1: why this split and number of training days suit the user's goal, experience and training place. Paragraph 2: what each training day focuses on (by body region, e.g. upper body / lower body) and why the exercises were chosen (including any movement limitations). Paragraph 3: how the given calorie target supports the goal, and practical advice on rest days, sleep and gradually increasing the load when sets feel easy. Use simple everyday words, avoid jargon (explain a term in a few words if you must use one). Address the user informally ("sen", never "siz"). Do not give medical advice. Do not change the numbers you are given.`,
    "- In the explanation do not state specific set, rep or rest numbers; the user sees them in the plan, and a mismatch is confusing.",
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
    "days as dayIndex|type|focus|candidate refs:",
    ...days.map((d) =>
      [d.dayIndex, d.key, d.focus.join(","), d.candidates.map((c) => refs.get(c.id)).join(",")].join("|"),
    ),
  ].join("\n");

  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}

const exerciseSchema = z
  .object({
    ref: z.string(),
    sets: z.number().int().min(2).max(5),
    repsMin: z.number().int().min(5).max(20),
    repsMax: z.number().int().min(5).max(20),
    restSec: z.number().int().min(45).max(180),
  })
  .refine((e) => e.repsMin <= e.repsMax, "repsMin, repsMax'tan büyük olamaz");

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

  const parsed = responseSchema.safeParse(json);
  if (!parsed.success) throw new AiResponseError(parsed.error.message);

  const idByRef = new Map([...refs].map(([id, ref]) => [ref, id]));

  const result = days.map((day) => {
    const aiDay = parsed.data.days.find((d) => d.dayIndex === day.dayIndex);
    if (!aiDay) throw new AiResponseError(`${day.dayIndex}. gün eksik`);

    const allowed = new Set(day.candidates.map((c) => c.id));
    const seen = new Set<string>();

    const exercises = aiDay.exercises.map((e) => {
      const id = idByRef.get(e.ref);
      if (!id || !allowed.has(id)) {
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
    return { dayIndex: day.dayIndex, exercises };
  });

  return { explanation: parsed.data.explanation.trim(), days: result };
}