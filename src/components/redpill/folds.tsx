import { isChrome } from "@/lib/design";

const COLS = 7;
const ROWS = 5;
const SHADES = {
  bright: ["#c03013", "#cd3417", "#db3d1d", "#e04425", "#c93316", "#b92d12"],
  deep: ["#a3280f", "#b02c11", "#b92f13", "#aa2a10", "#9a250d", "#b42e12"],
};
/** Krom yüzeyler: her kırıkta açıktan koyuya kayan yansıma [başlangıç, orta, bitiş] */
const CHROME = {
  bright: [["#e9eef2", "#8b959e", "#3a4046"], ["#59616a", "#cfd6dc", "#7c868f"], ["#2a2f34", "#6d7780", "#dfe5ea"], ["#9aa4ad", "#3d444b", "#1c2024"], ["#b9c2ca", "#eef2f5", "#69737c"]],
  deep: [["#626b74", "#3f464d", "#23272b"], ["#2d3237", "#575f67", "#3a4046"], ["#1c2023", "#343a40", "#5d656e"], ["#484f56", "#262a2f", "#15181b"], ["#4f575f", "#666f78", "#343a40"]],
};
const noise = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Katlanmış kızıl levhanın sabit hâli (sunucuda çizilir): canlı metal inene kadar ve WebGL yoksa bu görünür */
export function Folds({ tone = "bright", className }: { tone?: keyof typeof SHADES; className?: string }) {
  const point = (c: number, r: number) => {
    const k = r * 31 + c;
    return [Math.round((c + (noise(k) - 0.5) * 0.85) * 100), Math.round((r + (noise(k + 400) - 0.5) * 0.85) * 100)];
  };
  const triangles: { points: string; fill: string }[] = [];
  for (let r = -1; r <= ROWS; r++)
    for (let c = -1; c <= COLS; c++) {
      const [a, b, d, e] = [point(c, r), point(c + 1, r), point(c, r + 1), point(c + 1, r + 1)];
      const pairs = noise(r * 40 + c * 3 + 50) > 0.5 ? [[a, b, d], [b, e, d]] : [[a, b, e], [a, e, d]];
      pairs.forEach((p, i) => {
        const list = SHADES[tone];
        triangles.push({ points: p.flat().join(" "), fill: list[Math.floor(noise(r * 40 + c * 3 + i + 7) * list.length)] });
      });
    }
  const id = `krom-${tone}`;
  return (
    <svg aria-hidden viewBox={`0 0 ${COLS * 100} ${ROWS * 100}`} preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" className={className}>
      {isChrome && (
        <defs>
          {CHROME[tone].map((stops, i) => (
            <linearGradient key={i} id={`${id}-${i}`} x1={i % 2} y1="0" x2={1 - (i % 2)} y2="1">
              {stops.map((color, s) => (
                <stop key={s} offset={s / 2} stopColor={color} />
              ))}
            </linearGradient>
          ))}
        </defs>
      )}
      {triangles.map((t, i) => (
        <polygon key={i} points={t.points} fill={isChrome ? `url(#${id}-${(i * 7 + Math.floor(i / 3)) % CHROME[tone].length})` : t.fill} />
      ))}
    </svg>
  );
}
