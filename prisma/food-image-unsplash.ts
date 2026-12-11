import "dotenv/config";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { REVIEW, writeReview } from "./food-image-review";

// Kullanım: npm run foods:unsplash
// Her besin için Unsplash'ten 6 aday fotoğraf toplar (UNSPLASH_ACCESS_KEY gerekir) ve inceleme sayfasını yeniler.
// Demo anahtarında saatte 50 istek hakkı var: hak bitince bir sonraki saati bekleyip kendiliğinden devam eder.
// Unsplash kuralları: fotoğraf indirilmez, Unsplash adresinden gösterilir; fotoğrafçı ve Unsplash belirtilir.

export type UnsplashCandidate = {
  id: string;
  /** Boyut parametresi eklenerek kullanılan ham adres (ixid korunur) */
  raw: string;
  thumb: string;
  width: number;
  height: number;
  creator: string;
  creatorUrl: string;
  page: string;
  downloadLocation: string;
  alt: string;
};

type ApiPhoto = {
  id: string;
  width: number;
  height: number;
  alt_description?: string | null;
  urls: { raw: string; small: string };
  user?: { name?: string; links?: { html?: string } };
  links?: { html?: string; download_location?: string };
};

const SEED = join(__dirname, "seed-data");
const OUT = join(SEED, "food-image-unsplash.json");
const QUERIES: Record<string, string> = JSON.parse(readFileSync(join(SEED, "food-image-queries.json"), "utf8"));
const FOODS: { key: string; name: string }[] = JSON.parse(readFileSync(join(SEED, "foods.json"), "utf8"));
const KEY = process.env.UNSPLASH_ACCESS_KEY;
const UTM = "utm_source=gokofit&utm_medium=referral";
const HOUR_WAIT = 61 * 60_000;
const RETRY_EMPTY = process.argv.includes("--retry-empty");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function search(query: string): Promise<{ results: UnsplashCandidate[]; remaining: number } | "limited"> {
  const url = new URL("https://api.unsplash.com/search/photos");
  // Yeniden denemede yatay fotoğraf şartı kaldırılır (az sonuçlu yemeklerde aday sayısı artsın)
  const params: Record<string, string> = { query, per_page: "6", content_filter: "high" };
  if (!RETRY_EMPTY) params.orientation = "landscape";
  url.search = new URLSearchParams(params).toString();
  const res = await fetch(url, { headers: { Authorization: `Client-ID ${KEY}`, "Accept-Version": "v1" } });
  if (res.status === 403 || res.status === 429) return "limited";
  if (!res.ok) throw new Error(`Unsplash ${res.status} (${query})`);
  const remaining = Number(res.headers.get("x-ratelimit-remaining") ?? "1");
  const body = (await res.json()) as { results: ApiPhoto[] };
  return {
    remaining,
    results: body.results.map((r) => ({
      id: r.id,
      raw: r.urls.raw,
      thumb: r.urls.small,
      width: r.width,
      height: r.height,
      creator: r.user?.name ?? "",
      creatorUrl: `${r.user?.links?.html ?? "https://unsplash.com"}?${UTM}`,
      page: `${r.links?.html ?? "https://unsplash.com"}?${UTM}`,
      downloadLocation: r.links?.download_location ?? "",
      alt: r.alt_description ?? "",
    })),
  };
}

async function waitHour(fetched: number) {
  console.log(`… saatlik hak bitti (${fetched} besin arandı); 61 dakika bekleniyor`);
  writeReview();
  await sleep(HOUR_WAIT);
}

async function main() {
  if (!KEY) throw new Error("UNSPLASH_ACCESS_KEY tanımlı değil (.env)");
  const candidates: Record<string, UnsplashCandidate[]> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
  let fetched = 0;
  for (const food of FOODS) {
    // --retry-empty: sonuç çıkmamış besinleri (güncellenmiş sorgularla) yeniden ara
    if (candidates[food.key] && !(RETRY_EMPTY && candidates[food.key].length === 0)) continue;
    const query = QUERIES[food.key] ?? food.name;
    let result = await search(query);
    if (result === "limited") {
      await waitHour(fetched);
      result = await search(query);
      if (result === "limited") throw new Error("Unsplash hâlâ sınırda; daha sonra tekrar çalıştır");
    }
    candidates[food.key] = result.results;
    fetched++;
    writeFileSync(OUT, JSON.stringify(candidates, null, 1));
    if (result.remaining <= 0) await waitHour(fetched);
    else await sleep(1000);
  }
  // --only-redo: inceleme sayfası yalnızca food-image-redo.json'daki besinlerle üretilir
  writeReview(process.argv.includes("--only-redo") ? JSON.parse(readFileSync(join(SEED, "food-image-redo.json"), "utf8")) : undefined);
  console.log(`✓ ${fetched} besin Unsplash'te arandı; ${Object.keys(candidates).length}/${FOODS.length} hazır`);
  console.log(`✓ İnceleme sayfası: ${REVIEW}`);
}

void main();
