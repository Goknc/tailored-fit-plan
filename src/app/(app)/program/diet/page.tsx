import Link from "next/link";
import { Info, Target } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { getActiveProgram } from "@/server/active-program";
import { nutritionFor } from "@/domain/nutrition/foods";
import { sumMacros } from "@/domain/nutrition/meal-log";
import { MEAL_SLOTS, mealToSlot, slotToMeal, type MealSlot } from "@/domain/nutrition/meal-plan";
import { buttonVariants } from "@/components/ui/button";
import { KcalRing, MacroBar, PageHeader, Panel, SectionHeading, StatCard } from "@/components/dashboard/ui";
import { Heading, TONE } from "@/components/kit/kit";
import { DetailDialog } from "@/components/dashboard/detail-dialog";
import { MEAL_TONES } from "@/components/meal-style";
import { tr } from "@/i18n/tr";
import { NoProgram } from "../no-program";
import { MenuItemActions } from "./menu-item-actions";
import { FoodThumb } from "@/components/food-thumb";
import { normalizeExplanation } from "@/domain/explanation";

const t = tr.dietPlan;
const m = tr.program.menus;
const numberFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });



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

function amount(item: MealGroup["items"][number]) {
  return `${numberFormat.format(item.servings)} ${tr.enums.servingUnit[item.food.servingUnit]}`;
}

/** Öğün kutusunun başlığı: ikon, öğün adı ve toplam kalori */
function MealHeader({ group }: { group: MealGroup }) {
  const meal = slotToMeal(group.slot).meal;
  const ink = MEAL_TONES[meal];
  return (
    <div className="flex items-center gap-2.5 border-b pb-2.5">
      <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: TONE[ink] }} />
      <p className="flex-1 font-semibold tracking-tight">{group.label}</p>
      <p className="text-xs font-semibold tabular-nums">{m.kcal(Math.round(group.total.kcal))}</p>
    </div>
  );
}

/** Kartta öğünün besinleri: miktar, ad ve kalori; düzenleme detay penceresinde */
function MealColumn({ group }: { group: MealGroup }) {
  return (
    <div className="space-y-4 rounded-lg border bg-muted/50 p-5">
      <MealHeader group={group} />
      <ul className="space-y-4 text-sm">
        {group.items.map((item) => (
          <li key={item.id} className="flex items-center gap-3">
            <FoodThumb foodKey={item.food.key} category={item.food.category} size={88} />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{item.food.nameTr}</span>
              <span className="text-xs text-muted-foreground">{amount(item)}</span>
            </span>
            <span className="shrink-0 text-xs tabular-nums">{m.kcal(item.macros.kcal)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Detay penceresinde öğün: her besinde değiştir / kaldır */
function EditableMeal({ group }: { group: MealGroup }) {
  return (
    <div className="rounded-lg space-y-3 border bg-muted/50 p-4">
      <MealHeader group={group} />
      <ul className="divide-y divide-border">
        {group.items.map((item) => (
          <li key={item.id} className="space-y-2 py-3 first:pt-0 last:pb-0">
            <div className="flex items-center gap-3 text-sm">
              <FoodThumb foodKey={item.food.key} category={item.food.category} size={88} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{item.food.nameTr}</span>
                <span className="text-xs text-muted-foreground">
                  {amount(item)}
                  {item.food.source === "ESTIMATE" && ` · ${tr.log.estimated}`}
                </span>
              </span>
              <span className="shrink-0 text-xs tabular-nums">{m.kcal(item.macros.kcal)}</span>
            </div>
            <MenuItemActions menuItemId={item.id} name={item.food.nameTr} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function DietPlanPage() {
  const user = await requireOnboardedUser();
  const program = await getActiveProgram(user.id);
  if (!program) return <NoProgram title={t.title} />;

  const menus = buildMenus(program);

  return (
    <main className="space-y-6">
      <PageHeader title={t.title} subtitle={t.subtitle} />

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Target} tone="green" label={t.target} value={`${program.targetKcal} ${t.kcalUnit}`} />
        <StatCard tone="violet" label={tr.macros.protein} value={tr.macros.grams(program.proteinG)} />
        <StatCard tone="blue" label={tr.macros.carb} value={tr.macros.grams(program.carbG)} />
        <StatCard tone="amber" label={tr.macros.fat} value={tr.macros.grams(program.fatG)} />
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
          <section className="space-y-8">
            {menus.map((menu) => (
              <article key={menu.id} className="rounded-xl grid gap-6 border bg-card p-5 lg:grid-cols-[17rem_minmax(0,1fr)] lg:p-6">
                <div className="flex flex-col gap-5">
                  <div className="flex items-end justify-between gap-2 border-b pb-3">
                    <div>
                      <Heading
                        as="h3"
                        className="text-3xl font-semibold tracking-tight text-muted-foreground tabular-nums"
                      >
                        {String(menu.index).padStart(2, "0")}
                      </Heading>
                      <p className="mt-1 text-xs">{m.menu(menu.index)}</p>
                    </div>
                    <span className="text-right text-xs text-muted-foreground">
                      {t.meals(menu.meals.length)}
                      <br />
                      {t.items(menu.rows.length)}
                    </span>
                  </div>
                  <div className="flex items-center gap-5 lg:flex-col lg:items-stretch">
                    <div className="lg:flex lg:justify-center">
                      <KcalRing value={menu.total.kcal} label={t.kcalPerDay} size={120} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <MacroBar proteinG={menu.total.proteinG} carbG={menu.total.carbG} fatG={menu.total.fatG} />
                    </div>
                  </div>
                  <div className="mt-auto">
                    <DetailDialog
                      id={`menu-${menu.id}`}
                      title={m.menu(menu.index)}
                      closeLabel={t.close}
                      trigger={t.detailEdit}
                      size="wide"
                      footer={
                        <Link href="/log" className={buttonVariants()}>
                          {t.logFoods}
                        </Link>
                      }
                    >
                      <div className="rounded-lg flex flex-wrap items-center gap-6 border bg-muted/50 p-4">
                        <KcalRing value={menu.total.kcal} label={t.kcalPerDay} size={88} />
                        <div className="min-w-60 flex-1">
                          <MacroBar proteinG={menu.total.proteinG} carbG={menu.total.carbG} fatG={menu.total.fatG} />
                        </div>
                      </div>
                      <p className="mt-4 text-xs text-muted-foreground">{t.editHint}</p>
                      <div className="mt-4 grid gap-4 md:grid-cols-2">
                        {menu.meals.map((g) => (
                          <EditableMeal key={g.slot} group={g} />
                        ))}
                      </div>
                    </DetailDialog>
                  </div>
                </div>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] gap-4">
                  {menu.meals.map((g) => (
                    <MealColumn key={g.slot} group={g} />
                  ))}
                </div>
              </article>
            ))}
          </section>
        )}
        <p className="mt-6 text-xs text-muted-foreground">{m.note}</p>
      </div>
    </main>
  );
}
