import Link from "next/link";
import { Beef, Cookie, Droplet, Flame, Moon, Sun, Sunrise, Wheat, type LucideIcon } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { getActiveProgram } from "@/server/active-program";
import { nutritionFor } from "@/domain/nutrition/foods";
import { MEALS, sumMacros } from "@/domain/nutrition/meal-log";
import { buttonVariants } from "@/components/ui/button";
import { KcalRing, MacroBar, PageHeader, Panel, StatCard } from "@/components/dashboard/ui";
import { DetailDialog } from "@/components/dashboard/detail-dialog";
import { tr } from "@/i18n/tr";
import { NoProgram } from "../no-program";

const t = tr.dietPlan;
const m = tr.program.menus;
const numberFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

const MEAL_ICONS: Record<(typeof MEALS)[number], LucideIcon> = {
  BREAKFAST: Sunrise,
  LUNCH: Sun,
  DINNER: Moon,
  SNACK: Cookie,
};

export default async function DietPlanPage() {
  const user = await requireOnboardedUser();
  const program = await getActiveProgram(user.id);
  if (!program) return <NoProgram title={t.title} />;

  const menus = program.menuDays.map((day) => {
    const rows = day.items.map((item) => ({
      ...item,
      servings: Number(item.servings),
      macros: nutritionFor(item.food, { servings: Number(item.servings) }),
    }));
    const meals = MEALS.map((meal) => {
      const items = rows.filter((r) => r.meal === meal);
      return { meal, items, total: sumMacros(items.map((i) => i.macros)) };
    }).filter((g) => g.items.length > 0);
    return { id: day.id, index: day.menuIndex, rows, meals, total: sumMacros(rows.map((r) => r.macros)) };
  });

  return (
    <main className="space-y-6">
      <PageHeader title={t.title} subtitle={t.subtitle} />

      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard icon={Flame} label={t.target} value={`${program.targetKcal} ${t.kcalUnit}`} />
        <StatCard icon={Beef} label={tr.macros.protein} value={tr.macros.grams(program.proteinG)} />
        <StatCard icon={Wheat} label={tr.macros.carb} value={tr.macros.grams(program.carbG)} />
        <StatCard icon={Droplet} label={tr.macros.fat} value={tr.macros.grams(program.fatG)} />
      </section>

      {program.dietExplanation && (
        <Panel title={tr.program.why} id="diet-why">
          <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">{program.dietExplanation}</p>
        </Panel>
      )}

      <div>
        <h2 className="mb-4 flex items-center gap-2.5 font-semibold">
          <span aria-hidden className="h-4 w-1 rounded-full bg-primary" />
          {t.menusTitle}
        </h2>
        {menus.length === 0 ? (
          <Panel>
            <p className="text-sm text-muted-foreground">{m.none}</p>
          </Panel>
        ) : (
          <section className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
            {menus.map((menu) => (
              <article key={menu.id} className="space-y-5 rounded-2xl border bg-card p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    <Flame className="size-3" aria-hidden />
                    {m.menu(menu.index)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {t.meals(menu.meals.length)} · {t.items(menu.rows.length)}
                  </span>
                </div>
                <div className="flex items-center gap-5">
                  <KcalRing value={menu.total.kcal} />
                  <div className="min-w-0 flex-1 space-y-3">
                    <p className="font-hero font-semibold">{m.menu(menu.index)}</p>
                    <MacroBar proteinG={menu.total.proteinG} carbG={menu.total.carbG} fatG={menu.total.fatG} />
                  </div>
                </div>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {menu.meals.map((g) => (
                    <li key={g.meal} className="flex justify-between gap-2">
                      <span className="truncate">
                        <span className="text-foreground">{tr.log.meals[g.meal]}</span> ·{" "}
                        {g.items.map((i) => i.food.nameTr).join(", ")}
                      </span>
                      <span className="shrink-0 tabular-nums">{m.kcal(Math.round(g.total.kcal))}</span>
                    </li>
                  ))}
                </ul>
                <div className="border-t pt-4">
                  <DetailDialog
                    id={`menu-${menu.id}`}
                    title={m.menu(menu.index)}
                    closeLabel={t.close}
                    trigger={t.detail}
                    footer={
                      <Link href="/log" className={buttonVariants()}>
                        {t.logFoods}
                      </Link>
                    }
                  >
                    <div className="rounded-xl border bg-background/40 p-4">
                      <div className="flex items-center gap-5">
                        <KcalRing value={menu.total.kcal} label={t.kcalPerDay} size={88} />
                        <MacroBar proteinG={menu.total.proteinG} carbG={menu.total.carbG} fatG={menu.total.fatG} />
                      </div>
                    </div>
                    <p className="mt-5 mb-2 text-xs font-semibold tracking-[0.15em] text-muted-foreground uppercase">
                      {t.dailyMeals}
                    </p>
                    <ul className="space-y-2">
                      {menu.meals.map((g) => {
                        const Icon = MEAL_ICONS[g.meal];
                        return (
                          <li key={g.meal} className="rounded-xl border bg-background/40 p-3">
                            <div className="flex items-start gap-3">
                              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                                <Icon className="size-4" aria-hidden />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-baseline justify-between gap-2">
                                  <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    {tr.log.meals[g.meal]}
                                  </p>
                                  <p className="text-sm font-semibold text-primary tabular-nums">
                                    {m.kcal(Math.round(g.total.kcal))}
                                  </p>
                                </div>
                                <ul className="mt-1 space-y-0.5 text-sm">
                                  {g.items.map((item) => (
                                    <li key={item.id} className="flex justify-between gap-2">
                                      <span>
                                        {numberFormat.format(item.servings)}{" "}
                                        {tr.enums.servingUnit[item.food.servingUnit]} {item.food.nameTr}
                                        {item.food.source === "ESTIMATE" && (
                                          <span className="text-xs text-muted-foreground"> · {tr.log.estimated}</span>
                                        )}
                                      </span>
                                      <span className="shrink-0 text-muted-foreground tabular-nums">
                                        {m.kcal(item.macros.kcal)}
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </DetailDialog>
                </div>
              </article>
            ))}
          </section>
        )}
        <p className="mt-4 text-xs text-muted-foreground">{m.note}</p>
      </div>
    </main>
  );
}
