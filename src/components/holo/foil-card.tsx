"use client";

import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Holografik folyo kart: imleç üzerinde gezdikçe parlama noktası ve gökkuşağı açısı değişir,
 * kart hafifçe 3D eğilir. Hareket azaltma tercihinde eğilme yapılmaz.
 */
export function FoilCard({ children, className, tilt = 8 }: { children: ReactNode; className?: string; tilt?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  function move(e: React.PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
    el.style.setProperty("--angle", `${Math.round(x * 360)}deg`);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * tilt}deg) rotateY(${(x - 0.5) * tilt}deg)`;
    }
  }

  function leave() {
    const el = ref.current;
    if (!el) return;
    el.style.transform = "";
    el.style.removeProperty("--mx");
    el.style.removeProperty("--my");
  }

  return (
    <div
      ref={ref}
      onPointerMove={move}
      onPointerLeave={leave}
      className={cn(
        "foil relative overflow-hidden rounded-[1.5rem] border border-white/90 shadow-[0_24px_50px_-28px_rgb(80_60_140/0.6)] transition-transform duration-200 ease-out will-change-transform",
        className,
      )}
    >
      {/* İnce gökkuşağı çizgileri (folyo dokusu) */}
      <span aria-hidden className="pointer-events-none absolute inset-0 opacity-40 mix-blend-overlay [background:repeating-linear-gradient(115deg,transparent_0_6px,rgb(255_255_255/0.6)_6px_7px)]" />
      <div className="relative">{children}</div>
    </div>
  );
}
