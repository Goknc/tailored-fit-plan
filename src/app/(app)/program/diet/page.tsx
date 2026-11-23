import Link from "next/link";
import { Beef, Cookie, Droplet, Flame, Info, Moon, Sun, Sunrise, Wheat, type LucideIcon } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { getActiveProgram } from "@/server/active-program";
import { nutritionFor } from "@/domain/nutrition/foods";
import { sumMacros, type MEALS } from "@/domain/nutrition/meal-log";
import { MEAL_SLOTS, mealToSlot, slotToMeal, type MealSlot } from "@/domain/nutrition/meal-plan";
import { buttonVariants } from "@/components/ui/button";
import { KcalRing, MacroBar, PageHeader, Panel, SectionHeading, StatCard } from "@/components/dashboard/ui";
import { INK, Misprint, ON_INK, type Ink } from "@/components/riso/riso";
import { DetailDialog } from "@/components/dashboard/detail-dialog";
import { tr } from "@/i18n/tr";
import { NoProgram } from "../no-program";
import { MenuItemActions } from "./menu-item-actions";
import { FoodThumb } from "@/components/food-thumb";

const t = tr.dietPlan;
const m = tr.program.menus;
const numberFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

const MEAL_ICONS: Record<(typeof MEALS)[number], LucideIcon> = {
  BREAKFAST: Sunrise,
  LUNCH: Sun,
  DINNER: Moon,
  SNACK: Cookie,
};

/** Öğünlerin mürekkebi (yemek günlüğüyle aynı): sabah sarı, öğle pembe, akşam mavi, ara öğün sarı */
const MEAL_INKS: Record<(typeof MEALS)[number], Ink> = {
  BREAKFAST: "yellow",
  LUNCH: "pink",
  DINNER: "blue",
  SNACK: "yellow",
};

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
  const Icon = MEAL_ICONS[meal];
  const ink = MEAL_INKS[meal];
  return (
    <div className="flex items-center gap-2.5 border-b-2 border-riso-ink pb-2.5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-riso-ink" style={{ background: INK[ink], color: ON_INK[ink] }}>
        <Icon className="size-4" aria-hidden />
      </span>
      <p className="flex-1 font-extrabold tracking-tight">{group.label}</p>
      <p className="font-type text-xs font-semibold tabular-nums">{m.kcal(Math.round(group.total.kcal))}</p>
    </div>
  );
}

/** Kartta öğünün besinleri: miktar, ad ve kalori; düzenleme detay penceresinde */
function MealColumn({ group }: { group: MealGroup }) {
  return (
    <div className="space-y-3 border-2 border-riso-ink bg-riso-paper p-4">
      <MealHeader group={group} />
      <ul className="space-y-3 text-sm">
        {group.items.map((item) => (
          <li key={item.id} className="flex items-center gap-3">
            <FoodThumb foodKey={item.food.key} size={60} />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{item.food.nameTr}</span>
              <span className="font-type text-xs text-muted-foreground">{amount(item)}</span>
            </span>
            <span className="font-type shrink-0 text-xs tabular-nums">{m.kcal(item.macros.kcal)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Detay penceresinde öğün: her besinde değiştir / kaldır */
function EditableMeal({ group }: { group: MealGroup }) {
  return (
    <div className="space-y-3 border-2 border-riso-ink bg-riso-paper p-4">
      <MealHeader group={group} />
      <ul className="divide-y divide-dashed divide-riso-ink/30">
        {group.items.map((item) => (
          <li key={item.id} className="space-y-2 py-3 first:pt-0 last:pb-0">
            <div className="flex items-center gap-3 text-sm">
              <FoodThumb foodKey={item.food.key} size={72} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{item.food.nameTr}</span>
                <span className="font-type text-xs text-muted-foreground">
                  {amount(item)}
                  {item.food.source === "ESTIMATE" && ` · ${tr.log.estimated}`}
                </span>
              </span>
              <span className="font-type shrink-0 text-xs tabular-nums">{m.kcal(item.macros.kcal)}</span>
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

      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard icon={Flame} ink="yellow" label={t.target} value={`${program.targetKcal} ${t.kcalUnit}`} />
        <StatCard icon={Beef} ink="pink" label={tr.macros.protein} value={tr.macros.grams(program.proteinG)} />
        <StatCard icon={Wheat} ink="blue" label={tr.macros.carb} value={tr.macros.grams(program.carbG)} />
        <StatCard icon={Droplet} ink="yellow" label={tr.macros.fat} value={tr.macros.grams(program.fatG)} />
      </section>

      <p role="note" className="font-type flex items-start gap-2.5 border-y-2 border-dashed border-riso-ink/40 py-3 text-xs">
        <Info className="size-4 shrink-0 text-riso-blue" aria-hidden />
        {t.supplementNote}
      </p>

      {program.dietExplanation && (
        <Panel title={tr.program.why} id="diet-why" ink="pink">
          <p className="max-w-3xl text-base leading-relaxed whitespace-pre-line">{program.dietExplanation}</p>
        </Panel>
      )}

      <div>
        <div className="mb-6">
          <SectionHeading ink="blue">{t.menusTitle}</SectionHeading>
        </div>
        {menus.length === 0 ? (
          <Panel>
            <p className="text-sm text-muted-foreground">{m.none}</p>
          </Panel>
        ) : (
          <section className="space-y-8">
            {menus.map((menu, i) => (
              <article key={menu.id} className="grid gap-6 border bg-card p-5 lg:grid-cols-[17rem_minmax(0,1fr)] lg:p-6">
                <div className="flex flex-col gap-5">
                  <div className="flex items-end justify-between gap-2 border-b-2 border-riso-ink pb-3">
                    <div>
                      <Misprint
                        as="h3"
                        base={(["blue", "pink", "yellow"] as const)[i % 3]}
                        over={(["pink", "blue", "blue"] as const)[i % 3]}
                        className="text-6xl leading-none font-extrabold tracking-tighter"
                      >
                        {String(menu.index).padStart(2, "0")}
                      </Misprint>
                      <p className="font-type mt-1 text-xs uppercase">{m.menu(menu.index)}</p>
                    </div>
                    <span className="font-type text-right text-xs text-muted-foreground">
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
                      <div className="flex flex-wrap items-center gap-6 border-2 border-riso-ink bg-riso-paper p-4">
                        <KcalRing value={menu.total.kcal} label={t.kcalPerDay} size={88} />
                        <div className="min-w-60 flex-1">
                          <MacroBar proteinG={menu.total.proteinG} carbG={menu.total.carbG} fatG={menu.total.fatG} />
                        </div>
                      </div>
                      <p className="font-type mt-4 text-xs text-muted-foreground">{t.editHint}</p>
                      <div className="mt-4 grid gap-4 md:grid-cols-2">
                        {menu.meals.map((g) => (
                          <EditableMeal key={g.slot} group={g} />
                        ))}
                      </div>
                    </DetailDialog>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                  {menu.meals.map((g) => (
                    <MealColumn key={g.slot} group={g} />
                  ))}
                </div>
              </article>
            ))}
          </section>
        )}
        <p className="font-type mt-6 text-xs text-muted-foreground">{m.note}</p>
      </div>
    </main>
  );
}
