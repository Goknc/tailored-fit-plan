import type { LIMITATIONS, TRAINING_ENVS } from "../profile/enums";

type TrainingEnv = (typeof TRAINING_ENVS)[number];
export type Limitation = (typeof LIMITATIONS)[number];

type Exercise = { nameEn: string; level: string; equipment: string | null };

/**
 * Evde bulunmayan sabit düzenek isteyen hareketler: barfiks/paralel bar, ayarlı sehpa,
 * amuda kalkma vb. Ekipman alanı bunları "body only" ya da "dumbbell" gösterdiği için
 * ada bakılır. Sandalyeyle yapılabilenler (bench dips, incline push-up) serbesttir.
 */
const NEEDS_GYM_FIXTURE =
  /pull-?ups?\b|pullups?\b|chin-?ups?\b|muscle.?up|\bdips? -|ring dips|parallel bar|handstand|glute.?ham|inverted row|rope climb|\bdecline\b|bench press|incline dumbbell|incline .*(curl|row|press|fl[yi])|preacher|hyperextension|\bbench\b(?! dips)|\bhanging\b/i;
/** Ekipmanı "body only" görünen ama ağırlık ya da top isteyen hareketler: ekipmansız ortamda olmaz */
const NEEDS_GEAR = /dumbbell|barbell|kettlebell|\bball\b|weighted/i;

/** Her kısıtta programdan çıkarılan hareketler (ada göre). Liste temkinlidir: şüpheli olan çıkar. */
const AVOID: Partial<Record<Limitation, RegExp>> = {
  // Hafif tempo: sıçrama, patlayıcı ve denge/teknik isteyen hareketler yok
  GENTLE:
    /jump|plyo|burpee|explosive|clap|sprint|handstand|pistol|one[- ]arm (push|pull|chin)|muscle.?up|snatch|\bclean\b|jerk|swing|kipping|depth|bound|\bhop|mountain climber|box|sled|tire|log |atlas|farmer|yoke|headstand|dragon|human flag|planche|wipers|v-?up|jackknife|feet elevated|spider|crawl|side plank|pirate|halo|deadlift/i,
  // Bel: omurgaya yük bindiren öne eğilme, bükülme, ağır kaldırış ve bacak kaldırışları yok
  BACK: /deadlift|good morning|bent[- ]over|sit-?up|hyperextension|back extension|\bclean\b|snatch|jerk|swing|twist|toe touch|leg raise|leg lift|v-?up|jackknife|superman|t-bar|windmill|roll-?out|ab roller|wipers|flutter|butt-ups|bottoms up|side bend|barbell squat|front squat|overhead squat|barbell row|rack pull|hang(ing)? |crunch|cocoon|pull-in|elbow to knee|air bike|hip raise|knee raise|spider|feet elevated|hip thrust|barbell glute bridge|meadows|landmine squat|pendulum|shoulder taps/i,
  // Diz: derin bükülme, hamle ve sıçrama yok
  KNEE: /lunge|jump|pistol|squat|step[- ]?ups?|box|leg extension|sissy|skater|burpee|mountain climber|leg press|hack|bound|\bhop|duck walk|kneeling|knee push-up|fire hydrant/i,
  // Omuz: baş üstü itiş, dips, dik çekiş ve asılma yok
  SHOULDER:
    /overhead|shoulder press|military|arnold|upright row|\bdips?\b|handstand|behind the neck|snatch|jerk|push press|pull-?up|pullup|chin-?up|kipping|pike|bradford|cuban|see-?saw press|standing .*press|seated .*press|dumbbell press|kettlebell .*press|halo|windmill|turkish|\bclean\b|pullover|guillotine|around the world|anti-gravity|shoulder raise|chins\b|battling|feet elevated|side plank|landmine press|archer|deficit push|shoulder taps/i,
};

/** Hareket kullanıcının ortamına ve belirttiği kısıtlara uygun mu? */
export function isSuitable(exercise: Exercise, env: TrainingEnv, limitations: readonly Limitation[]): boolean {
  if (env !== "GYM" && NEEDS_GYM_FIXTURE.test(exercise.nameEn)) return false;
  // Dambılla kürek çekişi kanadı yerdeki çekişten çok daha iyi çalıştırır
  if (env === "HOME" && /prone lat pull|sliding floor lat/i.test(exercise.nameEn)) return false;
  if (env === "BODYWEIGHT" && NEEDS_GEAR.test(exercise.nameEn)) return false;
  if (limitations.includes("GENTLE") && (exercise.level !== "beginner" || exercise.equipment === "barbell")) return false;
  return !limitations.some((l) => AVOID[l]?.test(exercise.nameEn));
}
