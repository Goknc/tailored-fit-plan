import type { CSSProperties } from "react";

/** Sıvadaki çatlaklar: dambıldan dışarı doğru dallanan kırık çizgiler */
function crack(seed: number) {
  const noise = (k: number) => {
    const v = Math.sin(seed * 91.7 + k * 47.3) * 43758.5453;
    return v - Math.floor(v);
  };
  const paths: { d: string; delay: number }[] = [];
  let angle = (seed / 11) * Math.PI * 2 + noise(0) * 0.35;
  let x = Math.cos(angle) * 46;
  let y = Math.sin(angle) * 30;
  let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
  for (let i = 1; i < 13; i++) {
    angle += (noise(i) - 0.5) * 0.95;
    const step = 22 + noise(i + 40) * 46;
    x += Math.cos(angle) * step;
    y += Math.sin(angle) * step;
    d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
    if (i % 4 === 2) {
      let a = angle + (noise(i + 80) > 0.5 ? 0.8 : -0.8);
      let bx = x;
      let by = y;
      let b = `M${bx.toFixed(1)} ${by.toFixed(1)}`;
      for (let j = 0; j < 4; j++) {
        a += (noise(i * 9 + j) - 0.5) * 0.9;
        bx += Math.cos(a) * 26;
        by += Math.sin(a) * 26;
        b += `L${bx.toFixed(1)} ${by.toFixed(1)}`;
      }
      // Dal, ana çatlak o noktaya varınca büyümeye başlar
      paths.push({ d: b, delay: i / 13 });
    }
  }
  return [{ d, delay: 0 }, ...paths];
}
const CRACKS = Array.from({ length: 11 }, (_, i) => crack(i)).flat();

function Arm({ side, eager }: { side: "l" | "r"; eager: boolean }) {
  return (
    <picture>
      <source media="(max-width: 47.99rem)" srcSet={`/renaissance/arm-${side}-m.webp`} />
      <img src={`/renaissance/arm-${side}.webp`} alt="" width={1300} height={side === "l" ? 357 : 623} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} className={`rn-arm rn-arm-${side}`} />
    </picture>
  );
}

/** Michelangelo'nun "Âdem'in Yaratılışı" freskindeki iki kol (1512) ve aralarında altın bir dambıl */
export function Reach({ eager = false, className = "" }: { eager?: boolean; className?: string }) {
  return (
    <div aria-hidden className={`rn-reach ${className}`}>
      <div className="rn-rays" />
      <svg viewBox="-700 -450 1400 900" className="rn-cracks" fill="none">
        {CRACKS.map(({ d, delay }, i) => (
          <path key={i} d={d} pathLength={1} style={{ "--k": delay } as CSSProperties} />
        ))}
      </svg>
      <Arm side="l" eager={eager} />
      <Arm side="r" eager={eager} />
      <picture>
        <source media="(max-width: 47.99rem)" srcSet="/renaissance/dumbbell-m.webp" />
        <img src="/renaissance/dumbbell.webp" alt="" width={760} height={367} loading={eager ? "eager" : "lazy"} className="rn-dumbbell" />
      </picture>
    </div>
  );
}
