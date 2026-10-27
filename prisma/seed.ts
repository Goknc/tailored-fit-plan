import "dotenv/config";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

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
    // yani sonradan elle girdiğimiz çeviriler ve videolar seed tekrar çalışınca silinmez.
    await prisma.exercise.upsert({
      where: { externalId: ex.id },
      create: { externalId: ex.id, ...data },
      update: data,
    });
  }

  console.log(`✓ ${exercises.length} hareket yüklendi`);
}

seedExercises()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());