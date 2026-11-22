import Link from "next/link";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { MIN_KCAL } from "@/domain/nutrition/constants";
import { APP_TIME_ZONE, todayIn } from "@/domain/date";
import { estimateDayMinutes, formatReps, formatSignedKcal, formatSignedKg, programWeek } from "@/domain/training/program-view";
import { getCycleReview } from "@/server/weight-cycle";
import { getActiveProgram } from "@/server/active-program";
import { nutritionFor } from "@/domain/nutrition/foods";
import { MEALS, sumMacros } from "@/domain/nutrition/meal-log";
import { nextGenerationAt } from "@/domain/program-limit";
import { Bento, BrushLink, Hanko, Print, RedFujiScene, ScrollSection, Seasons, Tanzaku, Tokaido, UkiyoPage, WaveBand } from "@/components/ukiyo/ukiyo";
import { tr } from "@/i18n/tr";
import { CycleReview } from "./cycle-review";
import { GenerateProgramButton } from "./generate-program-button";

const t = tr.program;
const n = t.nutrition;
const u = t.ukiyo;

// Tarihler DB'de saat dilimsiz (@db.Date) tutulduğu için UTC ile gösterilir
const dateFormat = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", timeZone: "UTC" });

// Sunucunun değil, uygulamanın saat dilimi (Türkiye)
const availableAtFormat = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: APP_TIME_ZONE,
});

/** Programım (ukiyo-e): kızıl Fuji baskısı, rulo bölümleri, dört mevsim döngü, Tōkaidō günleri, bento menüler */
export default async function ProgramPage() {
  const user = await requireOnboardedUser();

  const today = todayIn();
  const [profile, program, review] = await Promise.all([
    prisma.profile.findUniqueOrThrow({ where: { userId: user.id }, select: { sex: true, goal: true } }),
    getActiveProgram(user.id),
    getCycleReview(user.id, today),
  ]);
  const floorKcal = MIN_KCAL[profile.sex];

  if (!program) {
    return (
      <UkiyoPage>
        <h1 className="text-4xl">{t.title}</h1>
        <p className="max-w-xl">{t.empty}</p>
        <p className="text-sm text-muted-foreground">{n.floor(floorKcal)}</p>
        <BrushLink href="/settings">{t.editProfile}</BrushLink>
        <GenerateProgramButton hasProgram={false} />
      </UkiyoPage>
    );
  }

  const week = programWeek(program.startDate, new Date(`${today}T00:00:00Z`));
  const cycleEnded = review?.programId === program.id && review.ended;
  const availableAt = nextGenerationAt(program.createdAt, new Date());
  const diff = program.targetKcal - program.tdee;
  const goalReason = profile.goal === "LOSE" ? n.reasonLose : profile.goal === "GAIN" ? n.reasonGain : n.reasonMaintain;

  const menus = program.menuDays.map((day) => {
    const rows = day.items.map((item) => ({
      meal: item.meal,
      name: item.food.nameTr,
      macros: nutritionFor(item.food, { servings: Number(item.servings) }),
    }));
    return {
      id: day.id,
      index: day.menuIndex,
      total: Math.round(sumMacros(rows.map((r) => r.macros)).kcal),
      compartments: MEALS.map((meal) => {
        const items = rows.filter((r) => r.meal === meal);
        return {
          label: tr.log.meals[meal],
          kcal: `${Math.round(sumMacros(items.map((i) => i.macros)).kcal)} kcal`,
          items: items.map((i) => i.name).join(", "),
          empty: items.length === 0,
        };
      }).filter((c) => !c.empty),
    };
  });

  return (
    <UkiyoPage>
      <Print
        scene={<RedFujiScene />}
        tanzaku={<Tanzaku title={t.title} sub={u.dates(dateFormat.format(program.startDate), dateFormat.format(program.endDate))} />}
        seal={<Hanko value={program.targetKcal} label={u.seal} />}
        caption={u.caption(program.workoutDays.length, program.menuDays.length, tr.enums.splitType[program.splitType])}
        actions={
          <>
            <BrushLink href="/program/diet" red>
              {tr.nav.diet}
            </BrushLink>
            <BrushLink href="/program/training">{tr.nav.training}</BrushLink>
            <BrushLink href="/settings">{t.editProfile}</BrushLink>
            <BrushLink href="/program/history">{t.historyLink}</BrushLink>
          </>
        }
      />

      <p className="border-l-4 border-vermillion bg-[#f5ecd8] px-4 py-3 text-sm">{tr.common.disclaimerBand}</p>

      {cycleEnded && review && (
        <CycleReview
          expectedWeeklyChangeKg={review.expectedWeeklyChangeKg}
          observedWeeklyChangeKg={review.observedWeeklyChangeKg}
          suggestion={review.suggestion}
          reviewed={review.reviewed}
        />
      )}

      <ScrollSection title={u.target}>
        <div className="grid gap-8 lg:grid-cols-[1fr_auto]">
          <div className="space-y-2 text-lg">
            <p>
              {u.formula.tdee} <strong>{program.tdee} kcal</strong>
            </p>
            <p>
              {goalReason}: <strong className="text-vermillion">{diff >= 0 ? "+" : "−"} {Math.abs(diff)} kcal</strong>
            </p>
            {program.kcalAdjustment !== 0 && (
              <p>
                {u.formula.adjustment} <strong>{formatSignedKcal(program.kcalAdjustment)} kcal</strong>
              </p>
            )}
            <p className="border-t border-sumi/40 pt-2 text-2xl font-extrabold">
              {u.formula.result} {program.targetKcal} kcal
            </p>
            <p className="text-sm text-muted-foreground">
              {u.formula.extra(program.bmr, formatSignedKg(Number(program.expectedWeeklyChangeKg)), floorKcal)}
            </p>
            {program.clampedToFloor && <p className="border-l-4 border-vermillion pl-3 text-sm">{n.clamped(floorKcal)}</p>}
          </div>
          <div className="flex gap-4">
            <Hanko value={`${program.proteinG}g`} label={tr.macros.protein} size={104} className="rotate-3" />
            <Hanko value={`${program.carbG}g`} label={tr.macros.carb} size={104} className="-rotate-2 bg-prussian outline-prussian" />
            <Hanko value={`${program.fatG}g`} label={tr.macros.fat} size={104} className="rotate-1 bg-[#a87a2a] outline-[#a87a2a]" />
          </div>
        </div>
      </ScrollSection>

      <ScrollSection title={u.seasons}>
        <Seasons current={week} labels={{ week: u.week, names: u.seasonNames }} />
        <p className="mt-4 text-sm text-muted-foreground">{u.seasonsHint}</p>
      </ScrollSection>

      <ScrollSection title={u.road}>
        <Tokaido
          stations={program.workoutDays.map((day) => ({
            key: day.id,
            title: t.dayKeys[day.key] ?? day.key,
            meta: tr.workout.dayMeta(day.exercises.length, estimateDayMinutes(day.exercises)),
            href: "/program/training",
            body: (
              <ul className="space-y-1 border-l-2 border-wood/40 pl-3 text-sm">
                {day.exercises.map((e) => (
                  <li key={e.id} className="flex justify-between gap-3">
                    <span>{e.exercise.nameTr ?? e.exercise.nameEn}</span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">
                      {e.sets}×{formatReps(e.repsMin, e.repsMax)}
                    </span>
                  </li>
                ))}
              </ul>
            ),
          }))}
        />
      </ScrollSection>

      {menus.length > 0 && (
        <ScrollSection title={u.bento}>
          <div className="grid gap-6 lg:grid-cols-3">
            {menus.map((m) => (
              <Bento key={m.id} title={t.menus.menu(m.index)} total={`${m.total} kcal`} compartments={m.compartments} />
            ))}
          </div>
          <p className="mt-4 text-sm">
            <Link href="/program/diet" className="font-bold text-indigo underline">
              {u.bentoLink}
            </Link>
          </p>
        </ScrollSection>
      )}

      <ScrollSection title={t.why}>
        {program.splitAdjusted && <p className="mb-2 text-sm font-bold">{t.splitAdjusted(tr.enums.splitType[program.splitType])}</p>}
        <p className="max-w-3xl text-lg leading-relaxed whitespace-pre-line">{program.aiExplanation}</p>
      </ScrollSection>

      {!cycleEnded &&
        (availableAt ? (
          <p className="text-sm text-muted-foreground">{t.regenerateAvailableAt(availableAtFormat.format(availableAt))}</p>
        ) : (
          <GenerateProgramButton hasProgram />
        ))}

      <WaveBand />
    </UkiyoPage>
  );
}
