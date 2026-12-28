"use client";

import { useEffect, useRef } from "react";
import { useMotion } from "@/components/matrix/motion-preference";
import { cn } from "@/lib/utils";
import type { ShapeName } from "./shapes";

/**
 * Üstünden Matrix kodu akan canlı kızıl metal. Fareyle dokununca dalgalanır.
 * `follow` verilirse sayfadaki `data-metal` bölümlerine göre biçim değiştirir.
 */
export function Metal({ shape = "wall", follow = false, code = 1, idleFps = 30, wideOnly = false, className }: { shape?: ShapeName; follow?: boolean; code?: number; idleFps?: number; /** Telefonda çalışmaz, sabit desen kalır */ wideOnly?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const motion = useMotion();
  const moving = useRef(motion);

  useEffect(() => {
    moving.current = motion;
    // Durdurulunca son kare kalır, başlatılınca döngü yeniden uyanır
    window.dispatchEvent(new Event("scroll"));
  }, [motion]);

  useEffect(() => {
    if (wideOnly && !window.matchMedia("(min-width: 64rem)").matches) return;
    let stop = () => {};
    let cancelled = false;
    const start = async () => {
      const { startField } = await import("./field");
      if (!cancelled && ref.current) stop = startField(ref.current, { follow, shape, code, idleFps, moving: () => moving.current });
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
  }, [follow, shape, code, idleFps, wideOnly]);

  return <canvas ref={ref} aria-hidden className={cn("rp-metal size-full", className)} />;
}
