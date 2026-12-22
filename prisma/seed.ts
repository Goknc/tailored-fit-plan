import "dotenv/config";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { isValidVideoId, youtubeThumbnailUrl } from "../src/domain/training/exercise-media";
import { SOFT_EXERCISES } from "../src/domain/training/soft-exercises";
import { softExerciseUpsert } from "./soft-exercise-row";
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

function readSeed<T>(name: string): T {
  return JSON.parse(readFileSync(join(process.cwd(), "prisma", "seed-data", name), "utf-8")) as T;
}

async function seedExercises() {
  // free-exercise-db + listede olmayan popüler hareketler (Custom_ ile başlar, görselsiz)
  const exercises = [...readSeed<RawExercise[]>("exercises.json"), ...readSeed<RawExercise[]>("exercises-extra.json")];
  // free-exercise-db'de açıklaması boş olan hareketler için elle yazılan adımlar
  const patches = readSeed<Record<string, string[]>>("exercise-instruction-patches.json");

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
      instructionsEn: ex.instructions.length ? ex.instructions : (patches[ex.id] ?? []),
      // Görseli olmayan harekete sonradan video küçük resmi atanır; seed onu silmesin
      ...(ex.images.length ? { images: ex.images } : {}),
    };

    // upsert: varsa günceller, yoksa ekler. nameTr ve youtubeVideoId'ye dokunmaz,
    // yani sonradan girilen çeviriler ve API'nin bulduğu videolar seed tekrar çalışınca silinmez.
    await prisma.exercise.upsert({
      where: { externalId: ex.id },
      create: { externalId: ex.id, images: [], ...data },
      update: data,
    });
  }

  console.log(`✓ ${exercises.length} hareket yüklendi`);
}

/** Hafif ev programının hareketleri (sandalye, duvar, yer); adları ve adımları Türkçe */
async function seedSoftExercises() {
  for (const ex of SOFT_EXERCISES) await prisma.exercise.upsert(softExerciseUpsert(ex));
  console.log(`✓ ${SOFT_EXERCISES.length} hafif ev hareketi yüklendi`);
}

/**
 * Elle seçilen videolar: { "<free-exercise-db id>": "<YouTube video id>" }.
 * API'nin otomatik bulduğu videonun üzerine yazar; yanlış videoyu düzeltmenin yolu budur.
 */
async function applyVideoOverrides() {
  // videos.json: YouTube API'nin bulduğu videolar (npm run videos:fetch yazar),
  // video-overrides.json: elle düzeltilenler; ikincisi önceliklidir
  const overrides: Record<string, string> = {
    ...readSeed<Record<string, string>>("videos.json"),
    ...readSeed<Record<string, string>>("video-overrides.json"),
  };

  for (const [externalId, videoId] of Object.entries(overrides)) {
    if (!isValidVideoId(videoId)) throw new Error(`Geçersiz video id: ${externalId} → ${videoId}`);
    await prisma.exercise.update({
      where: { externalId },
      data: { youtubeVideoId: videoId, youtubeSearchedAt: new Date() },
    });
  }

  console.log(`✓ ${Object.keys(overrides).length} video uygulandı`);

  // Görseli olmayan ama videosu olan hareketlerde video küçük resmi görsel olarak kullanılır
  const noImage = await prisma.exercise.findMany({
    where: { images: { isEmpty: true }, youtubeVideoId: { not: null } },
    select: { id: true, youtubeVideoId: true },
  });
  for (const e of noImage) {
    await prisma.exercise.update({ where: { id: e.id }, data: { images: [youtubeThumbnailUrl(e.youtubeVideoId!)] } });
  }
  if (noImage.length) console.log(`✓ ${noImage.length} görselsiz harekete video küçük resmi atandı`);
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
  .then(seedSoftExercises)
  .then(applyVideoOverrides)
  .then(seedFoods)
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());