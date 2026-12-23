import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { REVIEW, writeReview } from "./food-image-review";

// Kullanım: npm run foods:commons
// food-image-redo.json'daki besinler için Wikimedia Commons'ta (anahtar gerekmez) Türkçe adla ve İngilizce sorguyla arar,
// adayları food-image-commons.json'a yazar ve inceleme sayfasını yalnızca bu besinlerle yeniden üretir.
// Commons dosyaları özgür lisanslı (CC0, CC BY, CC BY-SA, kamu malı); seçilen fotoğraf indirilir, sahibi ve lisansı Hakkında'da listelenir.

export type CommonsCandidate = {
  id: string;
  /** İndirilecek büyük boy (1200 px) */
  url: string;
  thumb: string;
  license: string;
  creator: string;
  page: string;
  title: string;
};

type ApiPage = {
  pageid: number;
  title: string;
  imageinfo?: {
    thumburl?: string;
    descriptionurl: string;
    mime: string;
    width: number;
    extmetadata?: Record<string, { value: string } | undefined>;
  }[];
};

const SEED = join(__dirname, "seed-data");
const OUT = join(SEED, "food-image-commons.json");
const REDO: string[] = JSON.parse(readFileSync(join(SEED, "food-image-redo.json"), "utf8"));
const QUERIES: Record<string, string> = JSON.parse(readFileSync(join(SEED, "food-image-queries.json"), "utf8"));
const FOODS: { key: string; name: string }[] = JSON.parse(readFileSync(join(SEED, "foods.json"), "utf8"));
const USER_AGENT = "tailored-fit-plan-dev/0.1 (food image curation)";
const PER_FOOD = 12;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const stripHtml = (s: string) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

async function search(query: string): Promise<CommonsCandidate[]> {
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  url.search = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    gsrsearch: `${query} filetype:bitmap`,
    gsrnamespace: "6",
    gsrlimit: "15",
    prop: "imageinfo",
    iiprop: "url|mime|size|extmetadata",
    iiurlwidth: "1200",
  }).toString();
  type Body = { error?: { code: string }; query?: { pages?: Record<string, ApiPage & { index: number }> } };
  let body: Body = {};
  // Çok istek (429) ya da arama yoğun (200 yanıtın içinde "error"): artan sürelerle bekleyip yeniden dene
  for (let wait = 30_000; ; wait *= 2) {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (!res.ok && res.status !== 429) throw new Error(`Commons ${res.status} (${query})`);
    if (res.ok) body = (await res.json()) as Body;
    if (res.ok && !body.error) break;
    const reason = res.ok ? body.error!.code : "429";
    if (wait > 240_000) throw new Error(`Commons ${reason} (${query})`);
    console.log(`… Commons: ${reason}, ${wait / 1000} sn bekleniyor`);
    await sleep(wait);
  }
  return Object.values(body.query?.pages ?? {})
    .sort((a, b) => a.index - b.index)
    .flatMap((p) => {
      const info = p.imageinfo?.[0];
      const meta = info?.extmetadata ?? {};
      const license = meta.LicenseShortName?.value ?? "";
      // Yalnızca yeterince büyük fotoğraflar ve özgür lisanslar (adil kullanım vb. dışarıda)
      if (!info?.thumburl || !/jpeg|png/.test(info.mime) || info.width < 800 || !license || /fair|non-free/i.test(license)) return [];
      return [
        {
          id: `c:${p.pageid}`,
          url: info.thumburl,
          // Commons yalnızca standart küçük boyutları verir (330 px bunlardan biri)
          thumb: info.thumburl.replace(/\/\d+px-/, "/330px-"),
          license: stripHtml(license),
          creator: stripHtml(meta.Artist?.value ?? "").slice(0, 80),
          page: info.descriptionurl,
          title: stripHtml(meta.ObjectName?.value ?? p.title.replace(/^File:/, "")),
        },
      ];
    });
}

async function main() {
  const candidates: Record<string, CommonsCandidate[]> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
  for (const key of REDO) {
    const food = FOODS.find((f) => f.key === key);
    if (!food || candidates[key]?.length) continue;
    const found = new Map<string, CommonsCandidate>();
    for (const q of [food.name, QUERIES[key]].filter(Boolean)) {
      for (const c of await search(q)) if (found.size < PER_FOOD) found.set(c.id, c);
      await sleep(1200);
    }
    candidates[key] = [...found.values()];
    console.log(`${key}: ${candidates[key].length}`);
    writeFileSync(OUT, JSON.stringify(candidates, null, 1));
  }
  writeReview(REDO);
  console.log(`✓ İnceleme sayfası (yalnızca ${REDO.length} besin): ${REVIEW}`);
}

void main();
