"use client";

import { useEffect } from "react";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** v, a ile b arasında ilerlerken 0'dan 1'e yumuşak geçiş */
const ramp = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Kameranın freskin içinde yürüyebildiği en uzak nokta; en arkadaki katman 4.6'da */
const CAMERA_END = 4.45;
/** Katmanlar büyütülünce bulanmasın diye büyük dizilip küçültülür; renaissance.css içindeki --o ile aynı */
const OVERSAMPLE = 1.5;

/**
 * Ana sayfanın kaydırmayla ilerleyen sahneleri. Hiçbir şey çizmez; sayfadaki data-rn öğelerini
 * bulup konumlarını kaydırmaya göre ayarlar. Hareket azaltma açıkken hiç çalışmaz, sayfa düz akar.
 */
export function RenaissanceMotion() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const find = (name: string) => document.querySelector<HTMLElement>(`[data-rn="${name}"]`);
    const hero = find("hero");
    const heroStage = find("hero-stage");
    const walk = find("walk");
    const stage = find("walk-stage");
    const ring = find("ring");
    const road = find("road");
    const anatomy = find("anatomy");
    const astro = find("astro");
    if (!hero || !heroStage || !walk || !stage || !ring || !road || !anatomy || !astro) return;
    const layers = [...stage.querySelectorAll<HTMLElement>("[data-depth]")].map((el) => ({ el, depth: Number(el.dataset.depth) }));

    let vh = 0;
    let vw = 0;
    let tops = { hero: 0, walk: 0, anatomy: 0, astro: 0 };
    let sizes = { hero: 1, walk: 1, road: 1, anatomy: 1, astro: 1 };
    const measure = () => {
      vh = stage.offsetHeight;
      vw = document.documentElement.clientWidth;
      const top = (el: HTMLElement) => el.getBoundingClientRect().top + window.scrollY;
      tops = { hero: top(hero), walk: top(walk), anatomy: top(anatomy), astro: top(astro) };
      sizes = { hero: hero.offsetHeight, walk: walk.offsetHeight, road: road.offsetHeight, anatomy: anatomy.offsetHeight, astro: astro.offsetHeight };
    };

    let y = window.scrollY;
    let mx = 0;
    let my = 0;
    let targetX = 0;
    let targetY = 0;
    let frame = 0;

    const draw = () => {
      // 1. Eller altın dambıla uzanır, değdiği anda sıvadaki çatlaklar altınla dolar
      const h = (y - tops.hero) / vh;
      if (h < 2.1) {
        const set = (k: string, v: number) => heroStage.style.setProperty(k, v.toFixed(4));
        set("--reach", ramp(h, 0, 0.8));
        set("--crack", ramp(h, 0.68, 1.35));
        set("--away", ramp(h, 0.3, 0.95));
        set("--mx", mx);
        set("--my", my);
      }
      // 2. Dambılın olduğu yerden tapınağın kapısı açılır
      const w = (y - tops.walk) / vh;
      const open = clamp((w - 0.08) / 0.72);
      const radius = open * open * (3 - 2 * open) * Math.hypot(vw, vh * 1.2) * 0.62;
      stage.style.clipPath = open >= 1 ? "none" : `circle(${radius.toFixed(1)}px at 50% var(--rn-y))`;
      stage.style.visibility = open > 0 && y < tops.walk + sizes.walk ? "visible" : "hidden";
      ring.style.visibility = open > 0 && open < 1 ? "visible" : "hidden";
      ring.style.width = ring.style.height = `${(radius * 2).toFixed(1)}px`;
      heroStage.style.visibility = open >= 1 ? "hidden" : "visible";

      // 3. Kamera freskin içinde yürür: her katman kendi uzaklığına göre büyür
      const travel = clamp((w - 0.6) / (sizes.road / vh - 0.62));
      const cam = CAMERA_END * (1 - Math.pow(1 - travel, 1.22));
      for (const { el, depth } of layers) {
        const left = depth - cam;
        const visible = left > 0.12;
        el.style.visibility = visible ? "inherit" : "hidden";
        if (!visible) continue;
        el.style.opacity = clamp((left - 0.12) / 0.25).toFixed(3);
        const near = depth / left;
        el.style.transform = `translate3d(${(-mx * near * 5).toFixed(2)}px, ${(-my * near * 3).toFixed(2)}px, 0) scale(${(near / OVERSAMPLE).toFixed(4)})`;
      }

      // 4. Kas çizimleri sırayla açılır
      const a = clamp((y - tops.anatomy) / (sizes.anatomy - vh));
      const phase = String(Math.min(2, Math.floor(a * 3)));
      if (anatomy.dataset.phase !== phase) anatomy.dataset.phase = phase;
      anatomy.style.setProperty("--t", ((a * 3) % 1).toFixed(3));

      // 5. Gök saatinin halkaları döner
      astro.style.setProperty("--turn", clamp((y - tops.astro + vh) / (sizes.astro + vh)).toFixed(4));
    };

    const tick = () => {
      const goal = window.scrollY;
      // Uzak bağlantıya atlayınca yetişmeye çalışmaz
      y = Math.abs(goal - y) > vh * 3 ? goal : y + (goal - y) * 0.16;
      mx += (targetX - mx) * 0.07;
      my += (targetY - my) * 0.07;
      const settled = Math.abs(goal - y) < 0.3 && Math.abs(targetX - mx) + Math.abs(targetY - my) < 0.004;
      if (settled) y = goal;
      draw();
      frame = settled ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const resize = () => {
      measure();
      wake();
    };
    const pointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      targetX = (e.clientX / vw) * 2 - 1;
      targetY = (e.clientY / vh) * 2 - 1;
      wake();
    };
    measure();
    wake();
    const observer = new ResizeObserver(resize);
    observer.observe(document.body);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("pointermove", pointer, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", wake);
      window.removeEventListener("pointermove", pointer);
    };
  }, []);

  return null;
}
