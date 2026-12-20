import "dotenv/config";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Kullanım: npm run foods:apply
// food-image-review.html sayfasından indirilen food-image-picks.json dosyasını (proje klasöründe) okur ve
// food-images.json'ı günceller (Hakkında sayfası kaynakları buradan listeler):
// - Openverse seçimi: fotoğraf public/foods/<anahtar>.jpg olarak indirilir.
// - Unsplash seçimi ("u:" ile başlar): kurallar gereği indirilmez, Unsplash adresi kaydedilir ve
//   Unsplash'a indirme bildirimi gönderilir (download_location).
// - "Mevcut" seçilenler değişmez, "Hiçbiri" seçilenlerin fotoğrafı kaldırılır.

type OpenverseCandidate = { id: string; url: string; license: string; licenseVersion: string; creator: string; page: string };
type UnsplashCandidate = { id: string; raw: string; creator: string; creatorUrl: string; page: string; downloadLocation: string };
type CommonsCandidate = { id: string; url: string; license: string; creator: string; page: string };
type ImageInfo = { file: string; page: string; license: string; artist: string; title?: string; source?: string; url?: string; artistUrl?: string };

const ROOT = join(__dirname, "..");
const SEED = join(__dirname, "seed-data");
const PICKS = join(ROOT, "food-image-picks.json");
const IMAGES = join(SEED, "food-images.json");
const USER_AGENT = "tailored-fit-plan-dev/0.1 (food image curation)";

function readJson<T>(file: string, fallback: T): T {
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as T) : fallback;
}

function licenseLabel(c: OpenverseCandidate): string {
  if (c.license === "cc0") return "CC0 1.0";
  if (c.license === "pdm") return "Public Domain Mark";
  return `CC ${c.license.toUpperCase()} ${c.licenseVersion}`.trim();
}

async function main() {
  if (!existsSync(PICKS)) throw new Error("food-image-picks.json bulunamadı; önce inceleme sayfasından seçimleri indir.");
  const picks = readJson<Record<string, string>>(PICKS, {});
  const openverse = readJson<Record<string, OpenverseCandidate[]>>(join(SEED, "food-image-candidates.json"), {});
  const unsplash = readJson<Record<string, UnsplashCandidate[]>>(join(SEED, "food-image-unsplash.json"), {});
  const commons = readJson<Record<string, CommonsCandidate[]>>(join(SEED, "food-image-commons.json"), {});
  const names = Object.fromEntries(readJson<{ key: string; name: string }[]>(join(SEED, "foods.json"), []).map((f) => [f.key, f.name]));
  const images = readJson<Record<string, ImageInfo>>(IMAGES, {});
  const key = process.env.UNSPLASH_ACCESS_KEY;

  const count = { openverse: 0, unsplash: 0, commons: 0, removed: 0, skipped: 0 };
  for (const [food, pick] of Object.entries(picks)) {
    const local = join(ROOT, "public", "foods", `${food}.jpg`);
    if (pick === "__current") continue;

    if (pick === "__none") {
      if (images[food]) count.removed++;
      delete images[food];
      rmSync(local, { force: true });
      continue;
    }

    if (pick.startsWith("u:")) {
      const c = unsplash[food]?.find((x) => x.id === pick.slice(2));
      if (!c || !key) {
        console.warn(`! ${food}: Unsplash adayı bulunamadı ya da anahtar yok, atlandı`);
        count.skipped++;
        continue;
      }
      // Unsplash kuralı: fotoğraf kullanılmaya başlanınca indirme bildirimi gönderilir
      await fetch(c.downloadLocation, { headers: { Authorization: `Client-ID ${key}`, "Accept-Version": "v1" } }).catch(() => null);
      images[food] = { file: c.raw, url: c.raw, page: c.page, license: "Unsplash License", artist: c.creator || "—", artistUrl: c.creatorUrl, title: names[food], source: "Unsplash" };
      rmSync(local, { force: true });
      count.unsplash++;
      continue;
    }

    // Wikimedia Commons seçimi ("c:" ile başlar): fotoğraf indirilir, lisans ve sahibi kaydedilir
    if (pick.startsWith("c:")) {
      const c = commons[food]?.find((x) => x.id === pick);
      const res = c ? await fetch(c.url, { headers: { "User-Agent": USER_AGENT } }).catch(() => null) : null;
      if (!c || !res?.ok) {
        console.warn(`! ${food}: Commons fotoğrafı indirilemedi, atlandı`);
        count.skipped++;
        continue;
      }
      writeFileSync(local, Buffer.from(await res.arrayBuffer()));
      images[food] = { file: c.url, page: c.page, license: c.license, artist: c.creator || "—", title: names[food], source: "Wikimedia Commons" };
      count.commons++;
      continue;
    }

    const c = openverse[food]?.find((x) => x.id === pick);
    if (!c) {
      console.warn(`! ${food}: seçilen aday bulunamadı, atlandı`);
      count.skipped++;
      continue;
    }
    const res = await fetch(c.url, { headers: { "User-Agent": USER_AGENT } }).catch(() => null);
    if (!res?.ok) {
      console.warn(`! ${food}: indirilemedi (${res?.status ?? "ağ hatası"}), atlandı`);
      count.skipped++;
      continue;
    }
    writeFileSync(local, Buffer.from(await res.arrayBuffer()));
    images[food] = { file: c.url, page: c.page, license: licenseLabel(c), artist: c.creator || "—", title: names[food], source: "Openverse" };
    count.openverse++;
  }

  const sorted = Object.fromEntries(Object.entries(images).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(IMAGES, JSON.stringify(sorted, null, 1) + "\n");
  console.log(
    `✓ Unsplash ${count.unsplash}, Openverse ${count.openverse}, Commons ${count.commons} fotoğraf eklendi; ${count.removed} kaldırıldı, ${count.skipped} atlandı. food-images.json güncellendi`,
  );
}

void main();
