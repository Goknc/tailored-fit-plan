import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { REVIEW, writeReview } from "./food-image-review";

// Kullanım: npm run foods:candidates
// Her besin için Openverse'ten (API anahtarı gerekmez) ticari kullanıma açık 6 aday fotoğraf toplar,
// sonra food-image-review.html sayfasını üretir. Sayfayı tarayıcıda açıp her besin için en iyi
// fotoğrafı seçersin; "Seçimleri indir" ile food-image-picks.json dosyasını alırsın.
// Openverse anonim kullanımda günlük istek sınırı koyar; sınıra takılırsa durur, tekrar çalıştırınca kaldığı yerden devam eder.

type Candidate = { id: string; url: string; thumb: string; width: number; height: number; license: string; licenseVersion: string; creator: string; page: string; title: string };

const SEED = join(__dirname, "seed-data");
const QUERIES: Record<string, string> = JSON.parse(readFileSync(join(SEED, "food-image-queries.json"), "utf8"));
const FOODS: { key: string; name: string }[] = JSON.parse(readFileSync(join(SEED, "foods.json"), "utf8"));
const OUT = join(SEED, "food-image-candidates.json");

/** Türev serbestliği olan lisanslar (ND hariç); fotoğraf kırpılarak gösterildiği için */
const LICENSES = "cc0,pdm,by,by-sa";
const PER_FOOD = 6;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Önce "fotoğraf" kategorisiyle arar; kategori bilgisi çoğu görselde eksik olduğundan az sonuç çıkarsa filtresiz tekrar arar */
async function search(query: string): Promise<Candidate[] | "limited"> {
  const strict = await searchOnce(query, true);
  if (strict === "limited" || strict.length >= 3) return strict;
  await sleep(3500);
  const loose = await searchOnce(query, false);
  if (loose === "limited") return strict;
  const seen = new Set(strict.map((c) => c.id));
  return [...strict, ...loose.filter((c) => !seen.has(c.id))].slice(0, PER_FOOD);
}

async function searchOnce(query: string, photosOnly: boolean): Promise<Candidate[] | "limited"> {
  const url = new URL("https://api.openverse.org/v1/images/");
  url.search = new URLSearchParams({ q: query, license: LICENSES, ...(photosOnly ? { category: "photograph" } : {}), page_size: "20", mature: "false" }).toString();
  const res = await fetch(url, { headers: { "User-Agent": "tailored-fit-plan-dev/0.1 (food image curation)" } });
  if (res.status === 429) return "limited";
  if (!res.ok) throw new Error(`Openverse ${res.status} (${query})`);
  const body = (await res.json()) as { results: Record<string, unknown>[] };
  return body.results
    .filter((r) => Number(r.width) >= 640 && Number(r.height) >= 480)
    .slice(0, PER_FOOD)
    .map((r) => ({
      id: String(r.id),
      url: String(r.url),
      thumb: String(r.thumbnail ?? r.url),
      width: Number(r.width),
      height: Number(r.height),
      license: String(r.license),
      licenseVersion: String(r.license_version ?? ""),
      creator: String(r.creator ?? ""),
      page: String(r.foreign_landing_url ?? r.url),
      title: String(r.title ?? ""),
    }));
}

async function main() {
  const candidates: Record<string, Candidate[]> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
  let fetched = 0;
  for (const food of FOODS) {
    // Boş kalanlar (önceki çalıştırmada aday çıkmayan) tekrar aranır
    if (candidates[food.key]?.length) continue;
    const query = QUERIES[food.key] ?? food.name;
    const result = await search(query);
    if (result === "limited") {
      console.warn("! Openverse istek sınırına ulaşıldı; daha sonra tekrar çalıştırınca kaldığı yerden devam eder.");
      break;
    }
    candidates[food.key] = result;
    fetched++;
    writeFileSync(OUT, JSON.stringify(candidates, null, 1));
    // Anonim kullanımda dakikalık sınırın altında kalmak için
    await sleep(3500);
  }
  writeReview();
  const done = FOODS.filter((f) => candidates[f.key]).length;
  console.log(`✓ ${fetched} besin arandı; toplam ${done}/${FOODS.length} besinin adayları hazır`);
  console.log(`✓ İnceleme sayfası: ${REVIEW}`);
}

void main();
