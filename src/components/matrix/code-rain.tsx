"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { useMotion } from "./motion-preference";

/** Süs amaçlı akan kod. Çizici, sayfa açıldıktan sonra boş anda iner; ilk açılışı bekletmez. */
export function CodeRain({
  mask,
  cell = 14,
  rain = 0.55,
  words = false,
  className,
}: {
  mask?: string;
  cell?: number;
  rain?: number;
  words?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const motion = useMotion();

  useEffect(() => {
    let stop = () => {};
    let cancelled = false;
    const start = async () => {
      const { startRain } = await import("./rain-engine");
      if (!cancelled && ref.current) stop = startRain(ref.current, { mask, cell, rain, words, still: !motion });
    };
    // Safari'de requestIdleCallback yok
    const idle = "requestIdleCallback" in window ? window.requestIdleCallback(start, { timeout: 600 }) : null;
    const timer = idle === null ? setTimeout(start, 150) : null;
    return () => {
      cancelled = true;
      if (idle !== null) window.cancelIdleCallback(idle);
      if (timer !== null) clearTimeout(timer);
      stop();
    };
  }, [mask, cell, rain, words, motion]);

  return <canvas ref={ref} aria-hidden className={cn("pointer-events-none absolute inset-0 size-full", className)} />;
}
