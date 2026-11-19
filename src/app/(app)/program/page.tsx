import Link from "next/link";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { MIN_KCAL } from "@/domain/nutrition/constants";
import { APP_TIME_ZONE, todayIn } from "@/domain/date";
import {
  estimateDayMinutes,
  formatReps,
  formatSignedKcal,
  formatSignedKg,
  PROGRAM_WEEKS,
  programWeek,
} from "@/domain/training/program-view";
import { getCycleReview } from "@/server/weight-cycle";
import { getActiveProgram } from "@/server/active-program";
import { nutritionFor } from "@/domain/nutrition/foods";
import { MEALS, sumMacros } from "@/domain/nutrition/meal-log";
import { nextGenerationAt } from "@/domain/program-limit";
import { AsciiBar, BlockLink, BrutalPage, Cell, LeaderRow, Strip, percent } from "@/components/brutal/brutal";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";
import { CycleReview } from "./cycle-review";
import { GenerateProgramButton } from "./generate-program-button";

const t = tr.program;
const n = t.nutrition;
const b = t.brutal;

// Tarihler DB'de saat dilimsiz (@db.Date) tutulduğu için UTC ile gösterilir
const dateFormat = new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

// Sunucunun değil, uygulamanın saat dilimi (Türkiye)
const availableAtFormat = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: APP_TIME_ZONE,
});

/** Programım (brutalist): teknik şartname gibi anahtar/değer satırları, açık formül, fiş menüler */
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
      <BrutalPage>
        <Strip items={["GokoFit", t.title, b.none]} />
        <div className="space-y-4 p-4 sm:p-6 lg:p-10">
          <h1 className="text-5xl">{t.title}</h1>
          <p className="max-w-xl">{t.empty}</p>
          <p className="text-sm">{n.floor(floorKcal)}</p>
          <Link href="/settings">{t.editProfile}</Link>
          <GenerateProgramButton hasProgram={false} />
        </div>
      </BrutalPage>
    );
  }

  const week = programWeek(program.startDate, new Date(`${today}T00:00:00Z`));
  const cycleEnded = review?.programId === program.id && review.ended;
  const availableAt = nextGenerationAt(program.createdAt, new Date());
  const diff = program.targetKcal - program.tdee;
  const goalReason = profile.goal === "LOSE" ? n.reasonLose : profile.goal === "GAIN" ? n.reasonGain : n.reasonMaintain;

  const macros = [
    { label: tr.macros.protein, g: program.proteinG, kcal: program.proteinG * 4 },
    { label: tr.macros.carb, g: program.carbG, kcal: program.carbG * 4 },
    { label: tr.macros.fat, g: program.fatG, kcal: program.fatG * 9 },
  ];

  const menus = program.menuDays.map((day) => {
    const rows = day.items.map((item) => ({
      meal: item.meal,
      name: item.food.nameTr,
      macros: nutritionFor(item.food, { servings: Number(item.servings) }),
    }));
    return {
      id: day.id,
      index: day.menuIndex,
      total: sumMacros(rows.map((r) => r.macros)),
      meals: MEALS.map((meal) => {
        const items = rows.filter((r) => r.meal === meal);
        return { meal, names: items.map((i) => i.name), kcal: Math.round(sumMacros(items.map((i) => i.macros)).kcal) };
      }).filter((m) => m.names.length > 0),
    };
  });

  const spec: [string, string][] = [
    [b.spec.start, dateFormat.format(program.startDate)],
    [b.spec.end, dateFormat.format(program.endDate)],
    [b.spec.week, `${week} / ${PROGRAM_WEEKS}`],
    [b.spec.goal, tr.enums.goal[profile.goal]],
    [b.spec.split, tr.enums.splitType[program.splitType]],
    [b.spec.days, String(program.workoutDays.length)],
    [b.spec.change, `${formatSignedKg(Number(program.expectedWeeklyChangeKg))} kg/hafta`],
    [b.spec.floor, `${floorKcal} kcal`],
  ];

  return (
    <BrutalPage>
      <Strip items={["GokoFit", b.file, `${b.rev} ${program.createdAt.toISOString().slice(0, 10)}`, b.week(week, PROGRAM_WEEKS)]} />

      <p className="border-b-[3px] border-black bg-[#c6ff00] px-4 py-2 text-xs font-bold uppercase sm:px-6 lg:px-10">
        ⚠ {tr.common.disclaimerBand}
      </p>

      {cycleEnded && review && (
        <div className="border-b-[3px] border-black p-4 sm:p-6 lg:px-10">
          <CycleReview
            expectedWeeklyChangeKg={review.expectedWeeklyChangeKg}
            observedWeeklyChangeKg={review.observedWeeklyChangeKg}
            suggestion={review.suggestion}
            reviewed={review.reviewed}
          />
        </div>
      )}

      {/* Başlık + şartname tablosu */}
      <div className="grid border-b-[3px] border-black lg:grid-cols-12">
        <div className="flex flex-col justify-between gap-6 p-4 sm:p-6 lg:col-span-7 lg:border-r-[3px] lg:border-black lg:p-10">
          <h1 className="text-[clamp(3rem,7vw,6.5rem)] leading-[0.85]">{t.title}</h1>
          <dl className="grid max-w-xl grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
            {spec.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="uppercase opacity-60">{k}</dt>
                <dd className="font-bold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="space-y-[-3px] p-4 sm:p-6 lg:col-span-5">
          <BlockLink href="/program/diet" accent>
            {b.toDiet}
          </BlockLink>
          <BlockLink href="/program/training">{b.toTraining}</BlockLink>
          <BlockLink href="/settings">{t.editProfile}</BlockLink>
          <BlockLink href="/program/history">{t.historyLink}</BlockLink>
        </div>
      </div>

      {/* Hedef: açık formül */}
      <div className="grid pr-[3px] pb-[3px] lg:grid-cols-12">
        <Cell label={b.target} className="lg:col-span-7">
          <p className="font-display text-[clamp(3.5rem,10vw,9rem)] leading-[0.85] tracking-[-0.05em]">
            {program.targetKcal}
            <span className="ml-3 align-top text-2xl tracking-normal">KCAL</span>
          </p>
          <div className="mt-6 space-y-1 text-sm">
            <LeaderRow left={b.bmr} right={`${program.bmr} kcal`} />
            <LeaderRow left={b.tdee} right={`${program.tdee} kcal`} />
            <LeaderRow left={goalReason} right={`${diff >= 0 ? "+" : "−"}${Math.abs(diff)} kcal`} />
            {program.kcalAdjustment !== 0 && <LeaderRow left={b.adjustment} right={`${formatSignedKcal(program.kcalAdjustment)} kcal`} />}
            <LeaderRow left={<strong>{b.result}</strong>} right={<strong>{program.targetKcal} kcal</strong>} className="border-t-2 border-black pt-1" />
          </div>
          {program.clampedToFloor && <p className="mt-4 bg-[#ff3d00] p-3 text-sm font-bold text-white">{n.clamped(floorKcal)}</p>}
        </Cell>

        <Cell label={b.macros} className="lg:col-span-5">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="border-b-2 border-black text-left text-[11px] uppercase">
                <th className="py-1">{b.col.macro}</th>
                <th className="py-1 text-right">{b.col.g}</th>
                <th className="py-1 text-right">{b.col.kcal}</th>
                <th className="py-1 text-right">%</th>
              </tr>
            </thead>
            <tbody>
              {macros.map((m) => (
                <tr key={m.label} className="border-b border-dashed border-black/40">
                  <td className="py-2 font-bold uppercase">{m.label}</td>
                  <td className="py-2 text-right">{m.g}</td>
                  <td className="py-2 text-right">{m.kcal}</td>
                  <td className="py-2 text-right">{percent(m.kcal, program.targetKcal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4 space-y-1 overflow-x-auto text-sm">
            {macros.map((m) => (
              <div key={m.label} className="flex items-center gap-3 whitespace-nowrap">
                <span className="w-6 font-bold">{m.label.slice(0, 1)}</span>
                <AsciiBar value={m.kcal} target={program.targetKcal} width={26} />
              </div>
            ))}
          </div>
        </Cell>
      </div>

      {/* Döngü: 4 hafta hücresi */}
      <div className="grid grid-cols-4 border-b-[3px] border-black">
        {Array.from({ length: PROGRAM_WEEKS }, (_, i) => {
          const state = i + 1 < week ? "done" : i + 1 === week ? "current" : "next";
          return (
            <div
              key={i}
              aria-current={state === "current" ? "step" : undefined}
              className={cn(
                "border-r-[3px] border-black p-4 last:border-r-0 sm:p-6",
                state === "current" && "bg-black text-[#c6ff00]",
                state === "done" && "bg-[#c6ff00]",
              )}
            >
              <p className="text-[11px] font-bold uppercase">{b.weekLabel}</p>
              <p className="font-display text-5xl leading-none">{String(i + 1).padStart(2, "0")}</p>
              <p className="mt-2 text-[11px] uppercase">{b.weekState[state]}</p>
            </div>
          );
        })}
      </div>

      {/* Antrenman günleri: fiş gibi hareket listeleri */}
      <div className="border-b-[3px] border-black px-4 pt-6 sm:px-6 lg:px-10">
        <h2 className="text-3xl">{b.trainingTitle}</h2>
      </div>
      <div className="grid pr-[3px] pb-[3px] md:grid-cols-2 2xl:grid-cols-3">
        {program.workoutDays.map((day) => (
          <Cell key={day.id} label={`${t.day(day.dayIndex)} · ${tr.workout.dayMeta(day.exercises.length, estimateDayMinutes(day.exercises))}`}>
            <h3 className="mb-3 text-2xl">{t.dayKeys[day.key] ?? day.key}</h3>
            <ol className="space-y-1 text-sm">
              {day.exercises.map((e, i) => (
                <li key={e.id}>
                  <LeaderRow
                    left={
                      <>
                        <span className="opacity-50">{String(i + 1).padStart(2, "0")} </span>
                        {e.exercise.nameTr ?? e.exercise.nameEn}
                      </>
                    }
                    right={`${e.sets}×${formatReps(e.repsMin, e.repsMax)}`}
                  />
                </li>
              ))}
            </ol>
          </Cell>
        ))}
      </div>

      {/* Menüler: fiş */}
      {menus.length > 0 && (
        <>
          <div className="border-b-[3px] border-black px-4 pt-6 sm:px-6 lg:px-10">
            <h2 className="text-3xl">{tr.dietPlan.menusTitle}</h2>
          </div>
          <div className="grid pr-[3px] pb-[3px] lg:grid-cols-3">
            {menus.map((menu) => (
              <Cell key={menu.id} label={`${b.receipt} #${String(menu.index).padStart(3, "0")}`}>
                <div className="space-y-3 text-sm">
                  {menu.meals.map((m) => (
                    <div key={m.meal}>
                      <LeaderRow left={<strong className="uppercase">{tr.log.meals[m.meal]}</strong>} right={`${m.kcal} kcal`} />
                      <p className="mt-0.5 text-xs opacity-70">{m.names.join(", ")}</p>
                    </div>
                  ))}
                  <LeaderRow
                    left={<strong>{b.total}</strong>}
                    right={<strong>{Math.round(menu.total.kcal)} kcal</strong>}
                    className="border-t-2 border-dashed border-black pt-2"
                  />
                  <p className="text-xs uppercase tabular-nums opacity-70">
                    P {Math.round(menu.total.proteinG)}g · K {Math.round(menu.total.carbG)}g · Y {Math.round(menu.total.fatG)}g
                  </p>
                </div>
              </Cell>
            ))}
          </div>
        </>
      )}

      {/* Neden bu program */}
      <div className="grid border-b-[3px] border-black lg:grid-cols-12">
        <div className="border-black p-4 sm:p-6 lg:col-span-3 lg:border-r-[3px] lg:p-10">
          <h2 className="text-3xl">{t.why}</h2>
        </div>
        <div className="space-y-3 p-4 sm:p-6 lg:col-span-9 lg:p-10">
          {program.splitAdjusted && <p className="text-sm font-bold">{t.splitAdjusted(tr.enums.splitType[program.splitType])}</p>}
          <p className="max-w-3xl leading-relaxed whitespace-pre-line">{program.aiExplanation}</p>
        </div>
      </div>

      <div className="p-4 sm:p-6 lg:px-10">
        {!cycleEnded &&
          (availableAt ? (
            <p className="text-sm uppercase">{t.regenerateAvailableAt(availableAtFormat.format(availableAt))}</p>
          ) : (
            <GenerateProgramButton hasProgram />
          ))}
      </div>
    </BrutalPage>
  );
}
