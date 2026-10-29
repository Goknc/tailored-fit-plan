import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { foodSeedSchema } from "../src/domain/nutrition/foods";
import { tr } from "../src/i18n/tr";

// Kullanım: npm run foods:review
// prisma/seed-data/foods.json'dan elle kontrol için Türkçe bir tablo (foods-review.md) üretir.

const e = tr.enums;
const foods = foodSeedSchema
  .array()
  .parse(JSON.parse(readFileSync(join(process.cwd(), "prisma", "seed-data", "foods.json"), "utf-8")));

const lines = [
  "# Besin listesi gözden geçirme (taslak, tahmini değerler)",
  "",
  "Kaynak: `prisma/seed-data/foods.json`. Değerler **1 porsiyon** içindir. Düzeltmeleri JSON'da yap;",
  "`npm run test:run` tutarlılığı kontrol eder, `npx prisma db seed` veritabanına yükler.",
];
let category: string | null = null;
for (const f of foods) {
  if (f.category !== category) {
    category = f.category;
    lines.push(
      "",
      `## ${e.foodCategory[f.category]}`,
      "",
      "| Besin | Porsiyon | kcal | Protein | Karb. | Yağ | Etiketler |",
      "| --- | --- | ---: | ---: | ---: | ---: | --- |",
    );
  }
  const tags = f.tags.map((t) => e.foodTag[t]).join(", ");
  lines.push(
    `| ${f.name} | 1 ${e.servingUnit[f.unit]} (${f.grams} g) | ${f.kcal} | ${f.protein} | ${f.carb} | ${f.fat} | ${tags} |`,
  );
}

writeFileSync(join(process.cwd(), "foods-review.md"), lines.join("\n") + "\n");
console.log(`✓ foods-review.md yazıldı (${foods.length} besin)`);
