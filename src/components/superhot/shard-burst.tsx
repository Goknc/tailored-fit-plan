"use client";

import { useEffect } from "react";

const TARGET = ".sh-red, [data-slot='button'].bg-primary";
const COLORS = ["#ff5a43", "#e5210f", "#b3130a", "#ff8a76"];

/** Kırmızı düğmeye basınca etrafa kristal parçaları saçılır */
export function ShardBurst() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const button = (e.target as Element | null)?.closest?.(TARGET);
      if (!button || (button as HTMLButtonElement).disabled || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const box = button.getBoundingClientRect();
      // Açık bir pencere varsa parçalar onun üstünde kalsın
      const host = button.closest("dialog") ?? document.body;
      for (let i = 0; i < 18; i++) {
        const shard = document.createElement("i");
        const size = 7 + Math.random() * 17;
        const corner = () => `${Math.random() * 100}% ${Math.random() * 100}%`;
        // Klavyeyle basılınca imleç konumu 0 gelir; parçalar düğmenin içinden çıkar
        const x = e.detail ? e.clientX : box.left + Math.random() * box.width;
        const y = e.detail ? e.clientY : box.top + Math.random() * box.height;
        Object.assign(shard.style, {
          position: "fixed",
          left: `${x - size / 2}px`,
          top: `${y - size / 2}px`,
          width: `${size}px`,
          height: `${size}px`,
          background: COLORS[i % COLORS.length],
          clipPath: `polygon(${corner()}, ${100 * (i % 2)}% 0%, ${corner()})`,
          pointerEvents: "none",
          zIndex: "70",
        });
        shard.setAttribute("aria-hidden", "true");
        host.append(shard);
        const angle = Math.random() * Math.PI * 2;
        const far = 40 + Math.random() * 110;
        const dx = Math.cos(angle) * far;
        const dy = Math.sin(angle) * far;
        const spin = (Math.random() - 0.5) * 540;
        // Önce hızla saçılır, havada yavaşlar, sonra düşer
        shard
          .animate(
            [
              { transform: "none", opacity: 1, easing: "cubic-bezier(0.05, 0.9, 0.2, 1)" },
              { transform: `translate(${dx}px, ${dy}px) rotate(${spin}deg)`, opacity: 1, offset: 0.65, easing: "ease-in" },
              { transform: `translate(${dx * 1.05}px, ${dy + 90}px) rotate(${spin * 1.3}deg)`, opacity: 0 },
            ],
            { duration: 750 + Math.random() * 350 },
          )
          .finished.catch(() => {})
          .finally(() => shard.remove());
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
