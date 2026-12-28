"use client";

import { useLayoutEffect, useRef } from "react";

const NOISE = "01<>=*+#%&$ABCDEFGHKLMNPRSTVXYZ23456789";
const DURATION_MS = 750;

/**
 * Yazı ekrana girince şifre çözülür gibi soldan sağa yerine oturur.
 * Ekran okuyucu yalnızca gerçek metni okur; hareket azaltma tercihinde yazı olduğu gibi durur.
 */
export function Decrypt({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const play = () => {
      const start = performance.now();
      let shown = -1;
      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / DURATION_MS);
        const tick = Math.floor((now - start) / 45);
        if (tick !== shown) {
          shown = tick;
          const fixed = Math.floor(progress * text.length);
          el.textContent = [...text].map((ch, i) => (i < fixed || ch === " " ? ch : NOISE[Math.floor(Math.random() * NOISE.length)])).join("");
        }
        if (progress < 1) frame = requestAnimationFrame(step);
        else el.textContent = text;
      };
      step(start);
    };
    const sight = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      sight.disconnect();
      play();
    });
    sight.observe(el);
    return () => {
      sight.disconnect();
      cancelAnimationFrame(frame);
      el.textContent = text;
    };
  }, [text]);

  return (
    <>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden>
        {text}
      </span>
    </>
  );
}
