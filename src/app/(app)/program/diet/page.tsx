import type { Metadata } from "next";
import Link from "next/link";
import { Info, Sparkles, Target } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { getActiveProgram } from "@/server/active-program";
import { nutritionFor } from "@/domain/nutrition/foods";
import { sumMacros } from "@/domain/nutrition/meal-log";
import { MEAL_SLOTS, mealToSlot, slotToMeal, type MealSlot } from "@/domain/nutrition/meal-plan";
import { buttonVariants } from "@/components/ui/button";
import { MacroBar, PageHeader, Panel, SectionHeading, StatCard } from "@/components/dashboard/ui";
import { TONE } from "@/components/kit/kit";
import { tr } from "@/i18n/tr";
import { NoProgram } from "../no-program";
import { FoodChoice } from "./food-choice";
import { foodGroup, optionIndex } from "@/domain/nutrition/food-groups";
import { programAlternatives, userCandidates, type FoodAlternative } from "@/server/menu-swap";
import { MenuTabs } from "./menu-tabs";
import { MealPicker } from "./meal-picker";
import { normalizeExplanation } from "@/domain/explanation";

export const metadata: Metadata = { title: tr.nav.diet };

const t = tr.dietPlan;
const m = tr.program.menus;

type Menu = ReturnType<typeof buildMenus>[number];
type MealGroup = Menu["meals"][number];

function buildMenus(program: NonNullable<Awaited<ReturnType<typeof getActiveProgram>>>) {
  return program.menuDays.map((day) => {
    const rows = day.items.map((item) => ({
      ...item,
      servings: Number(item.servings),
      macros: nutritionFor(item.food, { servings: Number(item.servings) }),
    }));
    const meals = MEAL_SLOTS.map((slot) => {
      const items = rows.filter((r) => mealToSlot(r.meal, r.slot) === slot);
      return { slot, items, total: sumMacros(items.map((i) => i.macros)) };
    }).filter((g) => g.items.length > 0);
    const snackCount = meals.filter((g) => slotToMeal(g.slot).meal === "SNACK").length;
    return {
      id: day.id,
      index: day.menuIndex,
      rows,
      meals: meals.map((g) => ({ ...g, label: slotLabel(g.slot, snackCount) })),
      total: sumMacros(rows.map((r) => r.macros)),
    };
  });
}

/** Tek ara öğün varsa "Ara öğün", birden fazlaysa sırasıyla "1. ara öğün" ... */
function slotLabel(slot: MealSlot, snackCount: number): string {
  const { meal, slot: index } = slotToMeal(slot);
  if (meal !== "SNACK") return tr.log.meals[meal];
  return snackCount > 1 ? t.snackN(index) : tr.log.meals.SNACK;
}

/** Seçili öğünün tabağı: başlık, makrolar, günlüğe ekleme ve besin kartları (değiştir / kaldır) */
function MealPlate({ group, alternatives }: { group: MealGroup; alternatives: ReadonlyMap<string, FoodAlternative[]> }) {
  const macro = (value: number, label: string, color: string) => (
    <span style={{ color }}>
      {Math.round(value)}g {label}
    </span>
  );
  return (
    <section className="h-full rounded-2xl border bg-card p-5 lg:p-7">
      <div className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            {t.items(group.items.length)} · {Math.round(group.total.kcal)} kcal
          </p>
          <h3 className="mt-1 text-3xl leading-tight lg:text-4xl">{group.label}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex gap-3 rounded-full bg-muted px-4 py-2 text-sm tabular-nums">
            {macro(group.total.proteinG, tr.macros.p, TONE.blue)}
            {macro(group.total.carbG, tr.macros.c, TONE.amber)}
            {macro(group.total.fatG, tr.macros.f, TONE.green)}
          </span>
          <Link href="/log" className={buttonVariants({ className: "rounded-full px-5" })}>
            {t.logMeal}
          </Link>
        </div>
      </div>
      <ul className="mt-6 grid gap-4 xl:grid-cols-2">
        {group.items.map((item) => (
          <FoodChoice
            key={item.id}
            menuItemId={item.id}
            group={groupTitle(item.food, item.meal)}
            food={{
              id: item.food.id,
              key: item.food.key,
              name: item.food.nameTr,
              category: item.food.category,
              servingUnit: item.food.servingUnit,
              servings: item.servings,
              kcal: Math.round(item.macros.kcal),
            }}
            position={optionIndex(item.food, item.meal, alternatives.get(item.id) ?? [])}
            alternatives={alternatives.get(item.id) ?? []}
          />
        ))}
      </ul>
      <p className="mt-6 flex items-start gap-3 rounded-2xl border bg-accent/40 p-4 text-sm text-accent-foreground">
        <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden />
        {t.editHint}
      </p>
    </section>
  );
}

/** Yumurta grubunda yumurtasız bir yemek (vegan menüdeki tofulu menemen) seçiliyse başlık yumurta demez */
function groupTitle(food: Parameters<typeof foodGroup>[0] & { tags: readonly string[] }, meal: Parameters<typeof foodGroup>[1]): string {
  const group = foodGroup(food, meal);
  return group === "EGG" && !food.tags.includes("EGG") ? tr.dietPlan.eggFreeGroup : tr.dietPlan.groups[group];
}

export default async function DietPlanPage() {
  const user = await requireOnboardedUser();
  const [program, candidates] = await Promise.all([getActiveProgram(user.id), userCandidates(user.id)]);
  if (!program) return <NoProgram title={t.title} />;

  const menus = buildMenus(program);
  const alternatives = programAlternatives(candidates, program.menuDays);

  return (
    <main className="space-y-6">
      <PageHeader title={t.title} subtitle={t.subtitle} />

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Target} tone="green" label={t.target} value={`${program.targetKcal} ${t.kcalUnit}`} />
        <StatCard tone="blue" label={tr.macros.protein} value={tr.macros.grams(program.proteinG)} />
        <StatCard tone="amber" label={tr.macros.carb} value={tr.macros.grams(program.carbG)} />
        <StatCard tone="green" label={tr.macros.fat} value={tr.macros.grams(program.fatG)} />
      </section>

      <p role="note" className="flex items-start gap-2.5 border-y border-dashed py-3 text-xs">
        <Info className="size-4 shrink-0 text-tone-blue-text" aria-hidden />
        {t.supplementNote}
      </p>

      {program.dietExplanation && (
        <Panel title={tr.program.why} id="diet-why">
          <p className="leading-relaxed whitespace-pre-line text-muted-foreground">{normalizeExplanation(program.dietExplanation)}</p>
        </Panel>
      )}

      <div>
        <div className="mb-6">
          <SectionHeading>{t.menusTitle}</SectionHeading>
        </div>
        {menus.length === 0 ? (
          <Panel>
            <p className="text-sm text-muted-foreground">{m.none}</p>
          </Panel>
        ) : (
          <MenuTabs
            tabs={menus.map((menu) => ({
              id: menu.id,
              label: m.menu(menu.index),
              meta: `${Math.round(menu.total.kcal)} kcal`,
              panel: (
                <article className="space-y-6">
                  {/* Üst şerit: menü numarası, günlük kalori ve makro dağılımı */}
                  <div className="flex flex-col gap-5 rounded-2xl border bg-card p-5 lg:flex-row lg:items-center lg:gap-8 lg:p-6">
                    <div className="flex items-center gap-4">
                      <span className="font-hero text-5xl leading-none text-primary">{String(menu.index).padStart(2, "0")}</span>
                      <div>
                        <p className="stat-value text-2xl whitespace-nowrap tabular-nums">{Math.round(menu.total.kcal)} kcal</p>
                        <p className="text-xs text-muted-foreground">
                          {t.meals(menu.meals.length)} · {t.items(menu.rows.length)}
                        </p>
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <MacroBar proteinG={menu.total.proteinG} carbG={menu.total.carbG} fatG={menu.total.fatG} />
                    </div>
                  </div>
                  <MealPicker
                    heading={t.dayRhythm}
                    meals={menu.meals.map((g) => ({
                      id: `${menu.id}-${g.slot}`,
                      label: g.label,
                      meta: t.items(g.items.length),
                      kcal: Math.round(g.total.kcal),
                      panel: <MealPlate group={g} alternatives={alternatives} />,
                    }))}
                  />
                </article>
              ),
            }))}
          />
        )}
        <p className="mt-6 text-xs text-muted-foreground">{m.note}</p>
      </div>
    </main>
  );
}
