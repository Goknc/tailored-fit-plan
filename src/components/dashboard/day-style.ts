/** Antrenman günü anahtarına göre kart başlığı rengi (ikon yerine gün numarası/adı gösterilir) */
const GRADIENTS: Record<string, string> = {
  push: "from-emerald-600 to-emerald-900",
  pull: "from-sky-600 to-sky-900",
  legs: "from-amber-600 to-orange-900",
  upper: "from-teal-600 to-teal-900",
  lower: "from-orange-600 to-red-900",
  full_body_a: "from-green-600 to-emerald-950",
  full_body_b: "from-lime-600 to-green-900",
  chest: "from-emerald-600 to-emerald-900",
  back: "from-sky-600 to-sky-900",
  shoulders: "from-teal-600 to-cyan-900",
  arms: "from-lime-600 to-green-900",
  core: "from-cyan-600 to-slate-900",
};

const FALLBACK = "from-emerald-700 to-neutral-900";

export function dayGradient(key: string): string {
  return GRADIENTS[key] ?? FALLBACK;
}
