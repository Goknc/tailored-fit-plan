import { nutritionFor } from "@/domain/nutrition/foods";
import { MEALS, sumMacros } from "@/domain/nutrition/meal-log";
import { tr } from "@/i18n/tr";

const t = tr.program.menus;
const numberFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

type ServingUnit = keyof typeof tr.enums.servingUnit;
type Meal = (typeof MEALS)[number];

export type MenuDayView = {
  id: string;
  menuIndex: number;
  items: {
    id: string;
    meal: Meal;
    servings: number;
    food: {
      nameTr: string;
      servingUnit: ServingUnit;
      servingGrams: number;
      kcal: number;
      proteinG: number;
      carbG: number;
      fatG: number;
      source: string;
    };
  }[];
};

/** Örnek günlük menüler; ilk menü açık gelir */
export function Menus({ explanation, days }: { explanation: string; days: MenuDayView[] }) {
  return (
    <section aria-labelledby="menus-title" className="space-y-3">
      <h2 id="menus-title" className="font-semibold">
        {t.title}
      </h2>
      {explanation && <p className="whitespace-pre-line">{explanation}</p>}
      {days.map((day) => {
        const rows = day.items.map((item) => ({
          ...item,
          macros: nutritionFor(item.food, { servings: item.servings }),
        }));
        const total = sumMacros(rows.map((r) => r.macros));
        return (
          <details key={day.id} open={day.menuIndex === 1} className="rounded-xl border p-4">
            <summary className="cursor-pointer font-medium">
              {t.menu(day.menuIndex)} · {t.kcal(Math.round(total.kcal))}
            </summary>
            <div className="mt-3 space-y-3">
              {MEALS.map((meal) => {
                const mealRows = rows.filter((r) => r.meal === meal);
                if (mealRows.length === 0) return null;
                return (
                  <div key={meal}>
                    <h3 className="text-sm font-medium">{tr.log.meals[meal]}</h3>
                    <ul className="text-sm">
                      {mealRows.map((r) => (
                        <li key={r.id} className="flex justify-between gap-2">
                          <span>
                            {numberFormat.format(r.servings)} {tr.enums.servingUnit[r.food.servingUnit]}{" "}
                            {r.food.nameTr}
                            {r.food.source === "ESTIMATE" && (
                              <span className="text-xs text-neutral-500"> · {tr.log.estimated}</span>
                            )}
                          </span>
                          <span className="shrink-0 text-neutral-600">{t.kcal(r.macros.kcal)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
              <p className="text-sm text-neutral-600">
                {t.totals(
                  Math.round(total.proteinG),
                  Math.round(total.carbG),
                  Math.round(total.fatG),
                )}
              </p>
            </div>
          </details>
        );
      })}
      <p className="text-xs text-neutral-600">{t.note}</p>
    </section>
  );
}
