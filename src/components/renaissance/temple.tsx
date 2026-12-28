"use client";

import { useEffect, useState, type CSSProperties } from "react";

/** Bakış noktası: Platon ile Aristoteles'in arası. Kutular buna göre, freskin kendi biriminde. */
const EYE = { x: 658, y: 690 };
type Box = readonly [left: number, top: number, right: number, bottom: number];

/** Raffaello'nun "Atina Okulu" freski (1511), arkadan öne altı katman. depth: kameraya uzaklık */
const LAYERS: { name: string; depth: number; box: Box; narrow?: Box }[] = [
  { name: "far", depth: 4.6, box: [218, 200, 1098, 1000], narrow: [398, 200, 918, 1000] },
  { name: "plato", depth: 3.9, box: [560, 630, 670, 895] },
  { name: "aristotle", depth: 3.9, box: [645, 630, 760, 895] },
  { name: "mid", depth: 3.2, box: [38, 0, 1278, 1200], narrow: [398, 0, 918, 1200] },
  { name: "near", depth: 2, box: [-267, 0, 1583, 1190], narrow: [398, 0, 918, 1190] },
  { name: "front", depth: 1.15, box: [-267, 0, 1583, 1190], narrow: [398, 0, 918, 1190] },
];

const vars = ([l, t, r, b]: Box, prefix: string) => ({
  [`--${prefix}x`]: l - EYE.x,
  [`--${prefix}y`]: t - EYE.y,
  [`--${prefix}w`]: r - l,
  [`--${prefix}h`]: b - t,
});

/** Katmanlar ilk ekran bittikten sonra iner; açılıştaki kollarla ve yazıyla yarışmaz */
export function Temple() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const show = () => setReady(true);
    const later = () => (timer = setTimeout(show, 700));
    if (document.readyState === "complete") later();
    else window.addEventListener("load", later, { once: true });
    window.addEventListener("scroll", show, { once: true, passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("load", later);
      window.removeEventListener("scroll", show);
    };
  }, []);

  return (
    <div aria-hidden className="rn-temple">
      {LAYERS.map((layer) => (
        <div key={layer.name} data-depth={layer.depth} className="rn-layer">
          {ready && <picture>
            {layer.narrow && <source media="(max-aspect-ratio: 1/1)" srcSet={`/renaissance/ath-m-${layer.name}.webp`} />}
            <img src={`/renaissance/ath-${layer.name}.webp`} alt="" decoding="async" style={{ ...vars(layer.box, ""), ...vars(layer.narrow ?? layer.box, "m") } as CSSProperties} />
          </picture>}
        </div>
      ))}
    </div>
  );
}
