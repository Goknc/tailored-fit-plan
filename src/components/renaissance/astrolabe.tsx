const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const point = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
};
const ticks = (count: number, from: number, to: (i: number) => number) => Array.from({ length: count }, (_, i) => `M${point(from, (i * 360) / count)}L${point(to(i), (i * 360) / count)}`).join("");

/** Altın gök saati: dış halka on iki ay, orta halka elli iki hafta, kol bugünü gösterir */
export function Astrolabe({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="-500 -500 1000 1000" className={`rn-astro ${className}`} fill="none" stroke="currentColor">
      <g className="rn-astro-a">
        <circle r="488" strokeWidth="5" />
        <circle r="396" strokeWidth="2.5" />
        <path d={ticks(12, 396, () => 488)} strokeWidth="2.5" />
        <path d={ticks(360, 488, (i) => (i % 5 ? 478 : 468))} strokeWidth="1.2" />
        {ROMAN.map((n, i) => (
          <text key={n} transform={`rotate(${i * 30 + 15}) translate(0 -424)`} textAnchor="middle" fontSize="42" fill="currentColor" stroke="none" className="font-hero">
            {n}
          </text>
        ))}
      </g>
      <g className="rn-astro-b">
        <circle r="378" strokeWidth="2.5" />
        <circle r="318" strokeWidth="2.5" />
        <path d={ticks(52, 318, (i) => (i % 4 ? 340 : 378))} strokeWidth="2" />
        <circle cx="62" cy="-34" r="212" strokeWidth="9" />
        <circle cx="62" cy="-34" r="192" strokeWidth="1.5" />
        <path d="M-318 0H318M0-318V318" strokeWidth="1.2" />
      </g>
      <g className="rn-astro-c">
        <circle r="138" strokeWidth="1.5" />
        <path d={Array.from({ length: 16 }, (_, i) => `M${point(66, i * 22.5 - 7)}L${point(i % 2 ? 108 : 132, i * 22.5)}L${point(66, i * 22.5 + 7)}`).join("")} fill="currentColor" stroke="none" />
        <circle r="58" fill="currentColor" stroke="none" />
      </g>
      <g className="rn-astro-hand">
        <path d="M-9 60L-13-300L0-392L13-300L9 60Z" fill="currentColor" stroke="none" />
        <circle r="22" className="rn-astro-pin" strokeWidth="5" />
      </g>
    </svg>
  );
}
