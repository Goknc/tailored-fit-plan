import "dotenv/config";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { videoFetchOrder, youtubeThumbnailUrl } from "../src/domain/training/exercise-media";
import { searchExerciseVideo, YoutubeUnavailableError } from "../src/server/youtube";

// Kullanım: npm run videos:fetch [-- --limit 50]
// Henüz aranmamış hareketler için YouTube'da video arar ve kaydeder.
// Günlük kota dolunca durur; ertesi gün tekrar çalıştırınca kaldığı yerden devam eder.
// Sonunda gözden geçirme listesi (video-review.md) üretir.

/** 10.000 birimlik günlük kotanın altında kalır (arama başına 100 birim) */
const DEFAULT_LIMIT = 95;

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

function parseLimit(): number {
  const i = process.argv.indexOf("--limit");
  const value = i >= 0 ? Number(process.argv[i + 1]) : DEFAULT_LIMIT;
  if (!Number.isInteger(value) || value < 0) throw new Error("--limit pozitif bir tam sayı olmalı");
  return value;
}

async function fetchVideos(limit: number) {
  const pending = await prisma.exercise.findMany({
    // Kuvvet hareketleri + elle eklenen (Custom_) hareketler
    where: {
      OR: [{ category: "strength" }, { externalId: { startsWith: "Custom_" } }],
      youtubeVideoId: null,
      youtubeSearchedAt: null,
    },
    select: {
      id: true,
      images: true,
      nameEn: true,
      level: true,
      mechanic: true,
      _count: { select: { workoutExercises: true } },
    },
  });
  const queue = videoFetchOrder(
    pending.map((e) => ({ ...e, inProgram: e._count.workoutExercises > 0 })),
  ).slice(0, limit);

  let found = 0;
  let empty = 0;
  for (const exercise of queue) {
    try {
      const videoId = await searchExerciseVideo(exercise.nameEn);
      await prisma.exercise.update({
        where: { id: exercise.id },
        data: {
          youtubeVideoId: videoId,
          youtubeSearchedAt: new Date(),
          // Görseli olmayan harekete videonun küçük resmi
          ...(videoId && exercise.images.length === 0 ? { images: [youtubeThumbnailUrl(videoId)] } : {}),
        },
      });
      if (videoId) found++;
      else empty++;
    } catch (error) {
      if (error instanceof YoutubeUnavailableError) {
        console.warn(`! ${error.message}. Kota dolmuş olabilir; yarın tekrar çalıştır.`);
        break;
      }
      throw error;
    }
  }

  const remaining = pending.length - found - empty;
  console.log(`✓ ${found} video bulundu, ${empty} harekette sonuç yok, ${remaining} hareket bekliyor`);
}

/** Bulunan tüm videoları elle gözden geçirmek için bir liste yazar. */
async function writeReviewList() {
  const withVideo = await prisma.exercise.findMany({
    where: { youtubeVideoId: { not: null } },
    orderBy: { nameEn: "asc" },
    select: { externalId: true, nameEn: true, nameTr: true, youtubeVideoId: true },
  });
  const lines = [
    "# Video gözden geçirme listesi",
    "",
    "Beğenmediğin videonun doğrusunu `prisma/seed-data/video-overrides.json` dosyasına",
    '`"<externalId>": "<video id>"` olarak yaz ve `npx prisma db seed` çalıştır.',
    "",
    "| Hareket | Video | externalId |",
    "| --- | --- | --- |",
    ...withVideo.map(
      (e) =>
        `| ${e.nameTr ?? e.nameEn} | https://www.youtube.com/watch?v=${e.youtubeVideoId} | \`${e.externalId}\` |`,
    ),
  ];
  writeFileSync(join(process.cwd(), "video-review.md"), lines.join("\n") + "\n");
  console.log(`✓ video-review.md yazıldı (${withVideo.length} video)`);

  // Bulunan videolar repoya da yazılır; yeni bir veritabanı seed edilince videolar kaybolmasın
  const videos = Object.fromEntries(
    [...withVideo].sort((a, b) => a.externalId.localeCompare(b.externalId)).map((e) => [e.externalId, e.youtubeVideoId]),
  );
  writeFileSync(join(process.cwd(), "prisma", "seed-data", "videos.json"), JSON.stringify(videos, null, 2) + "\n");
  console.log(`✓ prisma/seed-data/videos.json yazıldı`);
}

if (!process.env.YOUTUBE_API_KEY) {
  console.error(".env dosyasında YOUTUBE_API_KEY yok");
  process.exit(1);
}

fetchVideos(parseLimit())
  .then(writeReviewList)
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
