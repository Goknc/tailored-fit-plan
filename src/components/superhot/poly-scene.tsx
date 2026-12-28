"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { SceneOptions } from "./renderer";

const CENTER = { shift: [0, 0] as [number, number], zoom: 1 };

/** Süs amaçlı 3B sahne. Çizici, sayfa açıldıktan sonra ayrıca iner. Tıklayınca kırmızılar parçalanıp geri birleşir. */
export function PolyScene({
  scene,
  wide = CENTER,
  narrow = CENTER,
  timeBar,
  className,
}: Pick<SceneOptions, "scene"> & Partial<Pick<SceneOptions, "wide" | "narrow">> & { /** Zaman hızını gösterecek öğenin id'si */ timeBar?: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  // Nesneler her çizimde yeniden oluşur; sahne yalnızca değerler değişince baştan kurulsun
  const layout = JSON.stringify([wide, narrow]);

  useEffect(() => {
    let stop = () => {};
    let cancelled = false;
    const start = async () => {
      const { startScene } = await import("./renderer");
      if (cancelled || !ref.current) return;
      const [w, n] = JSON.parse(layout) as [SceneOptions["wide"], SceneOptions["narrow"]];
      const bar = timeBar ? document.getElementById(timeBar) : null;
      stop = startScene(ref.current, {
        scene,
        wide: w,
        narrow: n,
        still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        onSpeed: bar ? (speed) => (bar.style.transform = `scaleX(${speed.toFixed(3)})`) : undefined,
      });
    };
    let idle: number | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    // Her sahne ayrı bir WebGL bağlamı açar; aşağıdakiler ancak ekrana yaklaşınca kurulur
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        // Safari'de requestIdleCallback yok
        if ("requestIdleCallback" in window) idle = window.requestIdleCallback(start, { timeout: 500 });
        else timer = setTimeout(start, 120);
      },
      { rootMargin: "60% 0px" },
    );
    if (ref.current) near.observe(ref.current);
    return () => {
      cancelled = true;
      near.disconnect();
      if (idle !== null) window.cancelIdleCallback(idle);
      if (timer !== null) clearTimeout(timer);
      stop();
    };
  }, [scene, layout, timeBar]);

  return <canvas ref={ref} aria-hidden className={cn("size-full", className)} />;
}
