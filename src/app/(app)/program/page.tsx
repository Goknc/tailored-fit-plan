import Link from "next/link";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { MIN_KCAL } from "@/domain/nutrition/constants";
import { APP_TIME_ZONE, todayIn } from "@/domain/date";
import { estimateDayMinutes, formatReps, formatSignedKcal, formatSignedKg, PROGRAM_WEEKS, programWeek } from "@/domain/training/program-view";
import { getCycleReview } from "@/server/weight-cycle";
import { getActiveProgram } from "@/server/active-program";
import { nutritionFor } from "@/domain/nutrition/foods";
import { MEALS, sumMacros } from "@/domain/nutrition/meal-log";
import { nextGenerationAt } from "@/domain/program-limit";
import { BrickWall, Cassette, GoldChain, HipHopPage, Sticker, StickerLink, Tag, Tracklist, Vinyl } from "@/components/hiphop/hiphop";
import { tr } from "@/i18n/tr";
import { CycleReview } from "./cycle-review";
import { GenerateProgramButton } from "./generate-program-button";

const t = tr.program;
const n = t.nutrition;
const h = t.hiphop;

// Tarihler DB'de saat dilimsiz (@db.Date) tutulduğu için UTC ile gösterilir
const dateFormat = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" });

// Sunucunun değil, uygulamanın saat dilimi (Türkiye)
const availableAtFormat = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: APP_TIME_ZONE,
});

const SIDES = ["A", "B", "C", "D", "E", "F"];
const TAPE_COLORS = ["#ff2e88", "#00b3a4", "#f5c518"];

/** Programım (90'lar hip-hop): mixtape kapağı, albüm notlarında hesap, 4 haftalık plak, albüm yüzleri, kasetler */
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
      <HipHopPage>
        <Tag>{t.title}</Tag>
        <div className="max-w-xl space-y-4 pt-6">
          <p className="text-lg">{t.empty}</p>
          <p className="text-sm text-muted-foreground">{n.floor(floorKcal)}</p>
          <StickerLink href="/settings">{t.editProfile}</StickerLink>
          <GenerateProgramButton hasProgram={false} />
        </div>
      </HipHopPage>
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
      meals: MEALS.map((meal) => {
        const items = rows.filter((r) => r.meal === meal);
        return { meal, names: items.map((i) => i.name), kcal: Math.round(sumMacros(items.map((i) => i.macros)).kcal) };
      }).filter((m) => m.names.length > 0),
    };
  });

  return (
    <HipHopPage>
      {/* Mixtape kapağı + albüm notları */}
      <BrickWall>
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_auto]">
          <div className="space-y-8">
            <p className="inline-block rotate-1 bg-hh-asphalt px-3 py-1 font-sign text-sm text-hh-teal">
              {h.dates(dateFormat.format(program.startDate), dateFormat.format(program.endDate))}
            </p>
            <Tag>{t.title}</Tag>
            <p className="font-sign text-2xl text-hh-cream [text-shadow:3px_3px_0_#17151b]">{h.vol(tr.enums.splitType[program.splitType])}</p>
            <div className="flex flex-wrap gap-4">
              <StickerLink href="/program/diet">{tr.nav.diet}</StickerLink>
              <StickerLink href="/program/training" color="teal" tilt={2}>
                {tr.nav.training}
              </StickerLink>
              <StickerLink href="/settings" color="pink" tilt={-1}>
                {t.editProfile}
              </StickerLink>
              <StickerLink href="/program/history" tilt={1}>
                {t.historyLink}
              </StickerLink>
            </div>
          </div>
          <Sticker top={h.stickerTop} value={program.targetKcal} bottom={h.stickerBottom} className="mx-auto rotate-6 lg:mx-0" />
        </div>
      </BrickWall>

      <p className="border-l-4 border-hh-pink pl-4 text-sm text-muted-foreground">{tr.common.disclaimerBand}</p>

      {cycleEnded && review && (
        <div className="rounded-xl bg-hh-cream p-4 text-hh-asphalt">
          <CycleReview
            expectedWeeklyChangeKg={review.expectedWeeklyChangeKg}
            observedWeeklyChangeKg={review.observedWeeklyChangeKg}
            suggestion={review.suggestion}
            reviewed={review.reviewed}
          />
        </div>
      )}

      {/* Plak: 4 hafta = 4 parça; albüm notları: hesap */}
      <section className="grid items-center gap-10 lg:grid-cols-[auto_1fr]">
        <div className="relative mx-auto">
          <Vinyl label={h.vinylLabel} sub={h.week(week, PROGRAM_WEEKS)} color="#00b3a4" size={300} />
          {/* Pikap kolu */}
          <span aria-hidden className="absolute -top-4 -right-6 h-44 w-3 origin-top rotate-[24deg] rounded-full bg-[linear-gradient(90deg,#9a9a9a,#e0e0e0,#9a9a9a)] shadow-lg" />
        </div>
        <div className="grid gap-8 md:grid-cols-2">
          <Tracklist
            side={h.cycleSide}
            tracks={Array.from({ length: PROGRAM_WEEKS }, (_, i) => ({
              title: h.weekNames[i],
              meta: h.weekMeta(i + 1),
              duration: i + 1 < week ? h.done : i + 1 === week ? h.now : h.next,
              current: i + 1 === week,
            }))}
          />
          <div className="rounded-lg bg-hh-cream p-5 text-hh-asphalt shadow-[6px_6px_0_#ff2e88]">
            <p className="font-sign text-sm text-hh-purple">{h.liner}</p>
            <div className="mt-3 space-y-1.5 font-tape text-xl">
              <p>{h.formula.tdee(program.tdee)}</p>
              <p>
                {goalReason}: {diff >= 0 ? "+" : "−"} {Math.abs(diff)} kcal
              </p>
              {program.kcalAdjustment !== 0 && <p>{h.formula.adjustment(formatSignedKcal(program.kcalAdjustment))}</p>}
              <p className="border-t-2 border-dashed border-hh-asphalt/30 pt-2 font-sign text-2xl">{h.formula.result(program.targetKcal)}</p>
            </div>
            <p className="mt-3 text-sm">
              {h.formula.macros(program.proteinG, program.carbG, program.fatG)} · {h.formula.change(formatSignedKg(Number(program.expectedWeeklyChangeKg)))}
            </p>
            {program.clampedToFloor && <p className="mt-2 text-sm font-bold">{n.clamped(floorKcal)}</p>}
          </div>
        </div>
      </section>

      <GoldChain />

      {/* Albüm yüzleri: her antrenman günü bir yüz, hareketler parça */}
      <section>
        <h2 className="mb-6 text-3xl text-hh-gold">{h.sides}</h2>
        <div className="grid gap-10 md:grid-cols-2 xl:grid-cols-3">
          {program.workoutDays.map((day, i) => (
            <div key={day.id} className="rounded-xl border-2 border-white/10 bg-black/30 p-5">
              <Tracklist
                side={`${h.side} ${SIDES[i] ?? i + 1} · ${t.dayKeys[day.key] ?? day.key}`}
                tracks={day.exercises.map((e) => ({
                  title: e.exercise.nameTr ?? e.exercise.nameEn,
                  duration: `${e.sets}×${formatReps(e.repsMin, e.repsMax)}`,
                }))}
              />
              <p className="mt-3 font-sign text-xs text-hh-teal">{tr.workout.dayMeta(day.exercises.length, estimateDayMinutes(day.exercises))}</p>
            </div>
          ))}
        </div>
      </section>

      {menus.length > 0 && (
        <>
          <GoldChain />
          <section>
            <h2 className="mb-6 text-3xl text-hh-gold">{h.tapes}</h2>
            <div className="grid gap-8 lg:grid-cols-3">
              {menus.map((m, i) => (
                <Cassette
                  key={m.id}
                  side={i % 2 ? "B" : "A"}
                  title={t.menus.menu(m.index)}
                  value={`${m.total} kcal`}
                  note={
                    <span className="block space-y-0.5 text-sm">
                      {m.meals.map((meal) => (
                        <span key={meal.meal} className="block">
                          <strong>{tr.log.meals[meal.meal]}</strong> ({meal.kcal}): {meal.names.join(", ")}
                        </span>
                      ))}
                    </span>
                  }
                  color={TAPE_COLORS[i % TAPE_COLORS.length]}
                />
              ))}
            </div>
            <p className="mt-6">
              <Link href="/program/diet" className="font-sign text-hh-gold underline">
                {h.editMenus}
              </Link>
            </p>
          </section>
        </>
      )}

      <section className="max-w-3xl">
        <h2 className="text-3xl text-hh-gold">{t.why}</h2>
        {program.splitAdjusted && <p className="mt-3 font-semibold">{t.splitAdjusted(tr.enums.splitType[program.splitType])}</p>}
        <p className="mt-4 font-tape text-2xl leading-relaxed whitespace-pre-line">{program.aiExplanation}</p>
        <div className="mt-8">
          {!cycleEnded &&
            (availableAt ? (
              <p className="text-sm text-muted-foreground">{t.regenerateAvailableAt(availableAtFormat.format(availableAt))}</p>
            ) : (
              <GenerateProgramButton hasProgram />
            ))}
        </div>
      </section>
    </HipHopPage>
  );
}
