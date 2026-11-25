import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Besin fotoğrafı inceleme sayfası: Unsplash ve Openverse adaylarını yan yana gösterir.
// Hem foods:candidates hem foods:unsplash çalışınca yeniden üretilir.
// `only` verilirse (foods:commons) yalnızca o besinler ve yalnızca Wikimedia Commons adayları gösterilir.

const SEED = join(__dirname, "seed-data");
export const REVIEW = join(__dirname, "..", "food-image-review.html");

type Option = { value: string; thumb: string; label: string };

function readJson<T>(file: string, fallback: T): T {
  const path = join(SEED, file);
  return existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as T) : fallback;
}

function escape(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}

export function writeReview(only?: string[]) {
  const foods = readJson<{ key: string; name: string }[]>("foods.json", []);
  const current = readJson<Record<string, { source?: string; url?: string }>>("food-images.json", {});
  const openverse = readJson<Record<string, { id: string; thumb: string; license: string; creator: string }[]>>("food-image-candidates.json", {});
  const unsplash = readJson<Record<string, { id: string; thumb: string; creator: string }[]>>("food-image-unsplash.json", {});
  const commons = readJson<Record<string, { id: string; thumb: string; license: string; creator: string }[]>>("food-image-commons.json", {});

  const rows = foods
    .filter((f) => !only || only.includes(f.key))
    .map((f) => {
      const options: Option[] = only
        ? (commons[f.key] ?? []).map((c) => ({ value: c.id, thumb: c.thumb, label: `Commons · ${c.license} · ${c.creator}` }))
        : [
            ...(unsplash[f.key] ?? []).map((c) => ({ value: `u:${c.id}`, thumb: c.thumb, label: `Unsplash · ${c.creator}` })),
            ...(openverse[f.key] ?? []).map((c) => ({ value: c.id, thumb: c.thumb, label: `${c.license.toUpperCase()} · ${c.creator}` })),
          ];
      const info = current[f.key];
      if (!options.length && !info) return "";
      const currentSrc = info?.source === "Unsplash" && info.url ? `${info.url}&w=360&auto=format` : `public/foods/${f.key}.jpg`;
      const currentOpt = info
        ? `<label class="opt"><input type="radio" name="${f.key}" value="__current" checked><img src="${escape(currentSrc)}" loading="lazy"><span>Mevcut</span></label>`
        : "";
      // Mevcut fotoğraf yoksa ilk aday (önce Unsplash) seçili gelir
      const opts = options
        .map(
          (o, i) =>
            `<label class="opt"><input type="radio" name="${f.key}" value="${escape(o.value)}" ${i === 0 && !info && !only ? "checked" : ""}><img src="${escape(o.thumb)}" loading="lazy"><span>${escape(o.label.slice(0, 48))}</span></label>`,
        )
        .join("");
      return `<section><h2>${escape(f.name)} <small>${f.key}</small></h2><div class="row">${currentOpt}${opts}<label class="opt none"><input type="radio" name="${f.key}" value="__none"><span>Hiçbiri (fotoğrafsız)</span></label></div></section>`;
    })
    .join("\n");

  const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Besin fotoğrafı seçimi</title>
<style>body{font-family:system-ui,sans-serif;background:#f6f1e7;color:#1f1d1a;margin:0;padding:24px 24px 96px}h1{margin:0 0 4px}section{background:#fffcf6;border:1px solid #e4dccb;border-radius:12px;padding:16px;margin:16px 0}h2{font-size:16px;margin:0 0 10px}small{color:#6f685c;font-weight:400}.row{display:flex;flex-wrap:wrap;gap:10px}.opt{display:flex;flex-direction:column;gap:4px;cursor:pointer;font-size:11px;color:#6f685c;width:180px}.opt img{width:180px;height:130px;object-fit:cover;border-radius:8px;border:3px solid transparent}.opt input{display:none}.opt input:checked+img{border-color:#27272a}.opt.none{justify-content:center;align-items:center;height:130px;border:2px dashed #d8cfbd;border-radius:8px}.opt.none:has(input:checked){border-color:#27272a;color:#1f1d1a}.bar{position:fixed;left:0;right:0;bottom:0;background:#27272a;color:#fff;padding:14px 24px;display:flex;justify-content:space-between;align-items:center}button{background:#fffcf6;color:#27272a;border:0;border-radius:8px;padding:10px 18px;font-weight:600;cursor:pointer}</style></head>
<body><h1>Besin fotoğrafı seçimi</h1><p>Her besin için en uygun fotoğrafa tıkla. Fotoğrafı olan besinlerde "Mevcut", olmayanlarda ilk aday seçili gelir (önce Unsplash, sonra Openverse adayları). Adaylar otomatik bulunduğu için içinde insan olan ya da yemeği net göstermeyenleri seçme. Bitince alttaki düğmeyle seçimleri indir ve dosyayı proje klasörüne koy.</p>
${rows}
<div class="bar"><span>Unsplash Lisansı · Openverse (CC0, PDM, CC BY, CC BY-SA)</span><button id="dl">Seçimleri indir</button></div>
<script>document.getElementById("dl").onclick=()=>{const picks={};document.querySelectorAll("input[type=radio]:checked").forEach(i=>picks[i.name]=i.value);const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(picks,null,1)],{type:"application/json"}));a.download="food-image-picks.json";a.click();};</script>
</body></html>`;
  writeFileSync(REVIEW, html);
}
