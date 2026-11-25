import type { MEALS } from "@/domain/nutrition/meal-log";
import type { Tone } from "@/components/kit/kit";

type Meal = (typeof MEALS)[number];

/** Öğün tonları: kahvaltı turuncu, öğle yeşil, akşam mavi, ara öğün turuncu */
export const MEAL_TONES: Record<Meal, Tone> = {
  BREAKFAST: "amber",
  LUNCH: "green",
  DINNER: "blue",
  SNACK: "amber",
};

/** Fotoğrafı olmayan besinlerde kategoriye göre sembol */
export const FOOD_CATEGORY_EMOJI: Record<string, string> = {
  BREAKFAST: "🍳",
  BREAD: "🍞",
  SOUP: "🍲",
  MEAT: "🍗",
  FISH: "🐟",
  VEGETABLE: "🥦",
  SALAD: "🥗",
  LEGUME: "🫘",
  GRAIN: "🍚",
  PASTRY: "🥐",
  DESSERT: "🍰",
  DRINK: "🥤",
  DAIRY: "🥛",
  SNACK: "🥜",
  FRUIT: "🍎",
};
