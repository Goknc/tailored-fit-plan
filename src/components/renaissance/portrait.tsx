"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import sheet from "./pieces.json";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Her seferinde aynı dağılım */
const noise = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Arcimboldo'nun meyve ve sebzelerden oluşan portresi (Vertumnus, 1591). Kaydırdıkça parçalar
 * havadan gelip yüzü kurar; fareyle yaklaşınca yerinden oynar.
 */
export function Portrait({ label, className }: { label: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const image = new Image();
    const pieces = sheet.p.map(([sx, sy, w, h, x, y], i) => {
      const angle = noise(i, 1) * Math.PI * 2;
      return {
        sx, sy, w, h,
        x: x + w / 2 - sheet.w / 2,
        y: y + h / 2 - sheet.h / 2,
        fromX: Math.cos(angle) * (500 + noise(i, 2) * 700),
        fromY: Math.sin(angle) * (420 + noise(i, 3) * 700) - 160,
        spin: (noise(i, 4) - 0.5) * 7,
        size: 0.6 + noise(i, 5) * 1.3,
        // Göğüsten başa doğru kurulur
        delay: (1 - y / sheet.h) * 0.42 + noise(i, 6) * 0.16,
        dx: 0,
        dy: 0,
      };
    });
    let frame = 0;
    let ready = false;
    let onScreen = false;
    let scale = 1;
    let progress = -1;
    let px = 1e6;
    let py = 1e6;

    const goal = () => {
      const box = canvas.getBoundingClientRect();
      const host = canvas.closest("section")?.getBoundingClientRect() ?? box;
      return clamp((innerHeight * 0.92 - host.top) / (innerHeight * 1.3));
    };
    const tick = () => {
      frame = 0;
      if (!ready || !onScreen) return;
      const target = still ? 1 : goal();
      progress = progress < 0 ? target : progress + (target - progress) * 0.12;
      let moving = Math.abs(target - progress) > 0.0006;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      for (const p of pieces) {
        const t = clamp((progress - p.delay) / 0.42);
        const left = Math.pow(1 - t, 3);
        const gapX = p.x - px;
        const gapY = p.y - py;
        const gap = Math.hypot(gapX, gapY) || 1;
        const push = t === 1 ? Math.max(0, 1 - gap / 170) * 46 : 0;
        p.dx += ((gapX / gap) * push - p.dx) * 0.13;
        p.dy += ((gapY / gap) * push - p.dy) * 0.13;
        if (Math.abs((gapX / gap) * push - p.dx) + Math.abs((gapY / gap) * push - p.dy) > 0.06) moving = true;
        const s = scale * (1 + (p.size - 1) * left);
        const r = p.spin * left + p.dx * 0.004;
        const cos = Math.cos(r) * s;
        const sin = Math.sin(r) * s;
        ctx.setTransform(cos, sin, -sin, cos, cx + (p.x + p.fromX * left + p.dx) * scale, cy + (p.y + p.fromY * left + p.dy) * scale);
        ctx.globalAlpha = clamp(t * 5);
        ctx.drawImage(image, p.sx, p.sy, p.w, p.h, -p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.globalAlpha = 1;
      if (moving) wake();
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const resize = () => {
      const dpr = Math.min(2, devicePixelRatio);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      scale = Math.min(canvas.width / sheet.w / 1.04, canvas.height / sheet.h / 1.06);
      wake();
    };
    const move = (e: PointerEvent) => {
      if (still || e.pointerType !== "mouse") return;
      const box = canvas.getBoundingClientRect();
      const k = canvas.width / box.width / scale;
      px = (e.clientX - box.left - box.width / 2) * k;
      py = (e.clientY - box.top - box.height / 2) * k;
      wake();
    };
    // Görsel, bölüme yaklaşılınca iner
    const observer = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        if (onScreen && !image.src) {
          image.src = "/renaissance/pieces.webp";
          image.decode().then(() => {
            ready = true;
            wake();
          }, () => {});
        }
        wake();
      },
      { rootMargin: "60% 0px" },
    );
    observer.observe(canvas);
    const sizer = new ResizeObserver(resize);
    sizer.observe(canvas);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      sizer.disconnect();
      window.removeEventListener("scroll", wake);
      window.removeEventListener("pointermove", move);
    };
  }, []);

  return <canvas ref={ref} role="img" aria-label={label} className={cn("block", className)} />;
}
