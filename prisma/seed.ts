import "dotenv/config";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { isValidVideoId } from "../src/domain/training/exercise-media";
import { foodSeedSchema } from "../src/domain/nutrition/foods";
import { foldForSearch } from "../src/domain/nutrition/meal-log";

type RawExercise = {
  id: string;
  name: string;
  force: string | null;
  level: string;
  mechanic: string | null;
  equipment: string | null;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  instructions: string[];
  category: string;
  images: string[];
};

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

async function seedExercises() {
  const file = join(process.cwd(), "prisma", "seed-data", "exercises.json");
  const exercises: RawExercise[] = JSON.parse(readFileSync(file, "utf-8"));

  for (const ex of exercises) {
    const data = {
      nameEn: ex.name,
      category: ex.category,
      level: ex.level,
      force: ex.force,
      mechanic: ex.mechanic,
      equipment: ex.equipment,
      primaryMuscles: ex.primaryMuscles,
      secondaryMuscles: ex.secondaryMuscles,
      instructionsEn: ex.instructions,
      images: ex.images,
    };

    // upsert: varsa günceller, yoksa ekler. nameTr ve youtubeVideoId'ye dokunmaz,
    // yani sonradan girilen çeviriler ve API'nin bulduğu videolar seed tekrar çalışınca silinmez.
    await prisma.exercise.upsert({
      where: { externalId: ex.id },
      create: { externalId: ex.id, ...data },
      update: data,
    });
  }

  console.log(`✓ ${exercises.length} hareket yüklendi`);
}

/**
 * Elle seçilen videolar: { "<free-exercise-db id>": "<YouTube video id>" }.
 * API'nin otomatik bulduğu videonun üzerine yazar; yanlış videoyu düzeltmenin yolu budur.
 */
async function applyVideoOverrides() {
  const file = join(process.cwd(), "prisma", "seed-data", "video-overrides.json");
  const overrides: Record<string, string> = JSON.parse(readFileSync(file, "utf-8"));

  for (const [externalId, videoId] of Object.entries(overrides)) {
    if (!isValidVideoId(videoId)) throw new Error(`Geçersiz video id: ${externalId} → ${videoId}`);
    await prisma.exercise.update({
      where: { externalId },
      data: { youtubeVideoId: videoId, youtubeSearchedAt: new Date() },
    });
  }

  console.log(`✓ ${Object.keys(overrides).length} video override uygulandı`);
}

/**
 * Besin listesi (porsiyon başına değerler). key ile eşleşir; dosyada değişen
 * değerler güncellenir. Dosyadan silinen besin, kayıtlar ona bağlıysa DB'de kalır.
 */
async function seedFoods() {
  const file = join(process.cwd(), "prisma", "seed-data", "foods.json");
  const foods = foodSeedSchema.array().parse(JSON.parse(readFileSync(file, "utf-8")));

  for (const f of foods) {
    const data = {
      nameTr: f.name,
      searchName: foldForSearch(f.name),
      category: f.category,
      servingUnit: f.unit,
      servingGrams: f.grams,
      kcal: f.kcal,
      proteinG: f.protein,
      carbG: f.carb,
      fatG: f.fat,
      tags: f.tags,
    };
    await prisma.food.upsert({ where: { key: f.key }, create: { key: f.key, ...data }, update: data });
  }

  // Dosyadan çıkarılan besin örnek menülerden de çıkar (menü bir öneridir); kullanıcının
  // yemek günlüğünde kaydı yoksa besin silinir, varsa kayıt bozulmasın diye kalır
  const keys = foods.map((f) => f.key);
  await prisma.menuItem.deleteMany({ where: { food: { key: { notIn: keys } } } });
  const removed = await prisma.food.deleteMany({
    where: { key: { notIn: keys }, mealEntries: { none: {} } },
  });
  if (removed.count > 0) console.log(`✓ ${removed.count} kullanılmayan besin silindi`);

  console.log(`✓ ${foods.length} besin yüklendi`);
}

seedExercises()
  .then(applyVideoOverrides)
  .then(seedFoods)
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());