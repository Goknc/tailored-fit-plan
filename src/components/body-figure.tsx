"use client";

import Model, { type IExerciseData, type Muscle } from "react-body-highlighter";

/** free-exercise-db kas adlarının figürdeki karşılıkları */
const MUSCLE_PARTS: Record<string, Muscle[]> = {
  abdominals: ["abs", "obliques"],
  abductors: ["abductors"],
  adductors: ["adductor"],
  biceps: ["biceps"],
  calves: ["calves", "left-soleus", "right-soleus"],
  chest: ["chest"],
  forearms: ["forearm"],
  glutes: ["gluteal"],
  hamstrings: ["hamstring"],
  lats: ["upper-back"],
  "lower back": ["lower-back"],
  "middle back": ["upper-back"],
  neck: ["neck"],
  quadriceps: ["quadriceps"],
  shoulders: ["front-deltoids", "back-deltoids"],
  traps: ["trapezius"],
  triceps: ["triceps"],
};

const parts = (muscles: string[]) => [...new Set(muscles.flatMap((m) => MUSCLE_PARTS[m] ?? []))];

/**
 * Spor salonu aletlerindeki gibi anatomik figür (react-body-highlighter, MIT).
 * Renk, kasın kaç kez geçtiğine göre seçilir: yardımcı kaslar 1 kez (açık kırmızı), ana kaslar 2 kez (koyu kırmızı).
 */
export function BodyFigure({ view, primary, secondary, height }: { view: "front" | "back"; primary: string[]; secondary: string[]; height: number }) {
  const p = parts(primary);
  const s = parts(secondary).filter((m) => !p.includes(m));
  const data: IExerciseData[] = [
    { name: "primary-a", muscles: p },
    { name: "primary-b", muscles: p },
    { name: "secondary", muscles: s },
  ].filter((d) => d.muscles.length > 0);
  return (
    <Model
      type={view === "front" ? "anterior" : "posterior"}
      data={data}
      bodyColor="#3a3d3c"
      highlightedColors={["var(--figure-side, #fca5a5)", "var(--figure-main, #dc2626)"]}
      style={{ height, width: "auto", aspectRatio: "1 / 2" }}
      svgStyle={{ height: "100%", width: "100%" }}
    />
  );
}
