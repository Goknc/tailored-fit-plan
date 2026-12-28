import { noise } from "./poly";

const COLS = 9;
const ROWS = 5;
const SHADES = ["#d81b0b", "#e5210f", "#ee2f1b", "#cf1709", "#e92816", "#dd1e0d"];

/** Kırmızı kristal zemin: her seferinde aynı çıkan üçgen ağ (sunucuda çizilir, tarayıcıya kod inmez) */
export function Facets({ className }: { className?: string }) {
  const point = (c: number, r: number) => {
    const edge = c === 0 || r === 0 || c === COLS || r === ROWS;
    const k = r * 20 + c;
    return [
      Math.round((c + (edge ? 0 : (noise(k) - 0.5) * 0.8)) * 100),
      Math.round((r + (edge ? 0 : (noise(k + 400) - 0.5) * 0.8)) * 100),
    ];
  };
  const triangles: { points: string; fill: string }[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const [a, b, d, e] = [point(c, r), point(c + 1, r), point(c, r + 1), point(c + 1, r + 1)];
      const pairs = noise(r * 9 + c + 50) > 0.5 ? [[a, b, d], [b, e, d]] : [[a, b, e], [a, e, d]];
      pairs.forEach((p, i) => triangles.push({ points: p.flat().join(" "), fill: SHADES[Math.floor(noise(r * 40 + c * 3 + i) * SHADES.length)] }));
    }
  }
  return (
    <svg aria-hidden viewBox={`0 0 ${COLS * 100} ${ROWS * 100}`} preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" className={className}>
      {triangles.map((t, i) => (
        <polygon key={i} points={t.points} fill={t.fill} />
      ))}
    </svg>
  );
}
