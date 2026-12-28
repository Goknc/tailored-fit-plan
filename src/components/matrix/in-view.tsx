"use client";

import { useEffect, useRef } from "react";

/** İçeriği ekrana girince data-run="yes" olur; animasyonu CSS oynatır. JavaScript yoksa içerik hep görünür. */
export function InView({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.dataset.run = "wait";
    const sight = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.run = "yes";
        sight.disconnect();
      },
      { threshold: 0.25 },
    );
    sight.observe(el);
    return () => sight.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
