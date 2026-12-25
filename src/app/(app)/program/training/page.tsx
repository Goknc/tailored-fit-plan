import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/session";
import { getActiveProgram } from "@/server/active-program";
import { estimateDayMinutes, formatReps, programTypeLabel, programWeek } from "@/domain/training/program-view";
import { repsNote, repsText, SOFT_CATEGORY } from "@/domain/training/soft-exercises";
import { dayVariant, rotatesWeekly, weekDays } from "@/domain/training/week-layout";
import { todayIn } from "@/domain/date";
import { PageHeader, Panel } from "@/components/dashboard/ui";
import { tr } from "@/i18n/tr";
import { NoProgram } from "../no-program";
import { TrainingBoard } from "./training-board";
import { normalizeExplanation } from "@/domain/explanation";

export const metadata: Metadata = { title: tr.nav.training };

const t = tr.trainingPlan;
const p = tr.program;

export default async function TrainingPlanPage() {
  const user = await requireOnboardedUser();
  const program = await getActiveProgram(user.id);
  if (!program) return <NoProgram title={t.title} />;

  // Bu haftanın günleri; ek gün haftadan haftaya dönebilir
  const week = programWeek(program.startDate, new Date(`${todayIn()}T00:00:00Z`));
  const days = weekDays(program.workoutDays, program.daysPerWeek, week).map((day) => ({
    ...day,
    minutes: estimateDayMinutes(day.exercises, day.key),
    sets: day.exercises.reduce((sum, e) => sum + e.sets, 0),
  }));
  const split = programTypeLabel(program, tr.enums.splitType, tr.program.softType);

  return (
    <main className="space-y-6">
      <PageHeader title={t.title} subtitle={t.subtitle(split, days.length)} />
      {rotatesWeekly(program.workoutDays, program.daysPerWeek) && (
        <p className="text-sm text-muted-foreground">
          {p.rotation(
            p.dayKeys[days[days.length - 1].key] ?? days[days.length - 1].key,
            (() => {
              const next = weekDays(program.workoutDays, program.daysPerWeek, week + 1);
              return p.dayKeys[next[next.length - 1].key] ?? next[next.length - 1].key;
            })(),
          )}
        </p>
      )}

      <TrainingBoard
        days={days.map((day) => ({
          id: day.id,
          tag: p.day(day.slot),
          name: `${p.dayKeys[day.key] ?? day.key}${p.variant(dayVariant(program.workoutDays, day))}`,
          meta: t.meta(day.exercises.length, day.sets, day.minutes),
          sets: day.sets,
          exercises: day.exercises.map((we) => ({
            id: we.id,
            exerciseId: we.exerciseId,
            name: we.exercise.nameTr ?? we.exercise.nameEn,
            image: we.exercise.images[0] ?? null,
            reps: repsText(we.sets, formatReps(we.repsMin, we.repsMax), we.exercise.externalId),
            repsNote: repsNote(we.exercise.externalId),
            restSec: we.restSec,
            primary: we.exercise.primaryMuscles,
            secondary: we.exercise.secondaryMuscles,
            instructions: we.exercise.instructionsEn,
            instructionsInEnglish: we.exercise.category !== SOFT_CATEGORY,
          })),
        }))}
      />

      <Panel title={p.why} id="why-title">
        <p className="leading-relaxed whitespace-pre-line text-muted-foreground">{normalizeExplanation(program.aiExplanation)}</p>
      </Panel>
    </main>
  );
}
