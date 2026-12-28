/**
 * Kızıl metalin alabildiği biçimler. Hepsi aynı sayıda üçgenden oluşur; böylece biri diğerine parça parça dönüşebilir.
 * Büyük yüzeyler aynı düzlemde küçük üçgenlere bölünür: bütünken geniş kırıklar, dağılırken ince parçalar görünür.
 */
type V3 = [number, number, number];
export type ShapeName = "hero" | "wall" | "tunnel" | "apple" | "dumbbell" | "bars";

export const TRIANGLES = 1500;
/** Köşe başına: konum 3, yüzey içindeki yer 2, ton 1, tür 1 (0 duvar, 1 dönen nesne, 2 tünel) */
export const STRIDE = 7;

type Corner = { p: V3; u: number; v: number };
type Tri = { c: [Corner, Corner, Corner]; tone: number; part: number };

/** Her çağrıda aynı sonucu veren sözde rastgele sayı, 0–1 */
const noise = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const mid = (a: Corner, b: Corner): Corner => ({
  p: [(a.p[0] + b.p[0]) / 2, (a.p[1] + b.p[1]) / 2, (a.p[2] + b.p[2]) / 2],
  u: (a.u + b.u) / 2,
  v: (a.v + b.v) / 2,
});
const gap = (a: Corner, b: Corner) => Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]);

function tri(a: V3, b: V3, c: V3, tone: number, part: number): Tri {
  return { c: [{ p: a, u: 0, v: 0 }, { p: b, u: 1, v: 0 }, { p: c, u: 0, v: 1 }], tone, part };
}

/** En uzun kenarı ikiye bölerek tam `count` üçgene çıkarır; yüzeylerin biçimi değişmez */
function fill(list: Tri[], count: number): Tri[] {
  const size = (t: Tri) => Math.max(gap(t.c[0], t.c[1]), gap(t.c[1], t.c[2]), gap(t.c[2], t.c[0]));
  let queue = list.map((t) => ({ t, size: size(t) }));
  while (queue.length < count) {
    // Her turda en büyüklerin yarısı bölünür; tek tek aramaktan çok daha hızlı
    queue.sort((a, b) => b.size - a.size);
    const take = Math.min(count - queue.length, Math.ceil(queue.length / 2));
    const next = queue.slice(take);
    for (const { t } of queue.slice(0, take)) {
      const [a, b, c] = t.c;
      const [ab, bc, ca] = [gap(a, b), gap(b, c), gap(c, a)];
      const [x, y, z] = ab >= bc && ab >= ca ? [a, b, c] : bc >= ca ? [b, c, a] : [c, a, b];
      const m = mid(x, y);
      for (const half of [[x, m, z], [m, y, z]] as Tri["c"][]) {
        const s: Tri = { c: half, tone: t.tone, part: t.part };
        next.push({ t: s, size: size(s) });
      }
    }
    queue = next;
  }
  return queue.map((q) => q.t);
}

/** Ekranı kaplayan, gelişigüzel katlanmış levha */
function wall(): Tri[] {
  const [cols, rows] = [13, 7];
  const at = (c: number, r: number): V3 => {
    const k = r * 31 + c;
    return [(c + (noise(k) - 0.5) * 0.85 - cols / 2) * 1.12, (r + (noise(k + 400) - 0.5) * 0.85 - rows / 2) * 1.05, (noise(k + 900) - 0.5) * 0.95 - 0.5];
  };
  const out: Tri[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const k = r * 40 + c * 3;
      const [a, b, d, e] = [at(c, r), at(c + 1, r), at(c, r + 1), at(c + 1, r + 1)];
      const pairs: [V3, V3, V3][] = noise(k + 50) > 0.5 ? [[a, b, d], [b, e, d]] : [[a, b, e], [a, e, d]];
      pairs.forEach((p, i) => out.push(tri(...p, noise(k + i), 0)));
    }
  return out;
}

/** Halkaları birbirine bağlar; `closed` ise halkalar kapalı bir çevredir */
function skin(rings: V3[][], part: number, seed: number, closed = true): Tri[] {
  const out: Tri[] = [];
  for (let r = 0; r < rings.length - 1; r++) {
    const n = rings[r].length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n;
      const [a, b, c, d] = [rings[r][i], rings[r][j], rings[r + 1][i], rings[r + 1][j]];
      const k = seed + r * 17 + i * 3;
      if (r % 2) out.push(tri(a, b, c, noise(k), part), tri(b, d, c, noise(k + 1), part));
      else out.push(tri(a, b, d, noise(k), part), tri(a, d, c, noise(k + 1), part));
    }
  }
  return out;
}

/** Yandan görünüşü [yarıçap, yükseklik] noktalarıyla verilen, kendi çevresinde dönen gövde */
function lathe(profile: [number, number][], sides: number, jitter: number, seed: number, dent?: (angle: number, y: number) => number): Tri[] {
  return skin(
    profile.map(([radius, y], r) =>
      Array.from({ length: sides }, (_, i): V3 => {
        const angle = ((i + (r % 2) * 0.5) / sides) * Math.PI * 2;
        const k = radius * (1 + (noise(seed + r * 11 + i) - 0.5) * jitter) * (dent?.(angle, y) ?? 1);
        return [Math.cos(angle) * k, y, Math.sin(angle) * k];
      }),
    ),
    1,
    seed,
  );
}

/** Verilen yolu izleyen çok yüzlü boru */
function pipe(path: V3[], thick: number, sides: number, seed: number): Tri[] {
  return skin(
    path.map((p, r) => {
      const [q, o] = [path[Math.min(path.length - 1, r + 1)], path[Math.max(0, r - 1)]];
      const l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1;
      const [nx, ny] = [-(q[1] - o[1]) / l, (q[0] - o[0]) / l];
      return Array.from({ length: sides }, (_, i): V3 => {
        const a = ((i + (r % 2) * 0.5) / sides) * Math.PI * 2;
        return [p[0] + nx * Math.cos(a) * thick, p[1] + ny * Math.cos(a) * thick, p[2] + Math.sin(a) * thick];
      });
    }),
    1,
    seed,
  );
}

function kettlebell(): Tri[] {
  const handle = Array.from({ length: 10 }, (_, i): V3 => {
    const a = Math.PI * (1.2 - (i / 9) * 1.4);
    return [Math.cos(a) * 0.74, 0.98 + Math.sin(a) * 0.74, 0];
  });
  return [
    ...lathe([[0, -1.12], [0.6, -1.12], [0.95, -0.74], [1.08, -0.2], [0.94, 0.34], [0.6, 0.66], [0, 0.78]], 11, 0.06, 3),
    ...pipe(handle, 0.16, 6, 60),
  ];
}

function apple(): Tri[] {
  const leaf: V3[] = [[0.03, 1.22, 0], [0.42, 1.5, 0.16], [0.95, 1.46, 0.02], [0.5, 1.2, -0.14]];
  return [
    ...lathe([[0, -0.86], [0.34, -1.02], [0.76, -0.78], [1.08, -0.16], [1.16, 0.34], [0.94, 0.78], [0.5, 0.9], [0, 0.6]], 10, 0.06, 7, (a, y) => (y < -0.7 ? 1 + 0.14 * Math.cos(a * 5) : 1)),
    ...pipe([[0, 0.55, 0], [0.02, 0.95, 0], [0.12, 1.34, 0]], 0.055, 5, 90),
    tri(leaf[0], leaf[1], leaf[2], 0.9, 1),
    tri(leaf[0], leaf[2], leaf[3], 0.3, 1),
  ];
}

function dumbbell(): Tri[] {
  const turned = (list: Tri[]) => {
    for (const t of list) for (const c of t.c) c.p = [c.p[1], c.p[0], -c.p[2]];
    return list;
  };
  const head = (s: number) => turned(lathe([[0, s * 0.66], [0.5, s * 0.66], [0.78, s * 0.82], [0.84, s * 1.2], [0.7, s * 1.5], [0.42, s * 1.56], [0, s * 1.56]], 6, 0.03, 20 + s));
  return [...head(1), ...head(-1), ...turned(lathe([[0.15, -0.72], [0.19, -0.25], [0.19, 0.25], [0.15, 0.72]], 6, 0, 44))];
}

/** Haftadan haftaya yükselen sütunlar */
function bars(): Tri[] {
  const out: Tri[] = [];
  [0.7, 1.05, 0.95, 1.5, 1.95, 2.7].forEach((h, i) => {
    const [x, w] = [(i - 2.5) * 0.62, 0.23];
    const [lo, hi] = [-1.3, -1.3 + h];
    const ring = (y: number, slope: number): V3[] => [[x - w, y, w], [x + w, y + slope, w], [x + w, y + slope, -w], [x - w, y, -w]];
    out.push(...skin([ring(lo, 0), ring(lo + h * 0.55, 0.1), ring(hi, 0.16)], 1, 100 + i * 9));
    const top = ring(hi, 0.16);
    out.push(tri(top[0], top[1], top[2], 0.95, 1), tri(top[0], top[2], top[3], 0.8, 1));
  });
  return out;
}

/** İçinden bakılan, kırık yüzeyli koridor */
function tunnel(): Tri[] {
  const rings = Array.from({ length: 9 }, (_, r) =>
    Array.from({ length: 8 }, (_, i): V3 => {
      const a = ((i + (r % 2) * 0.5) / 8) * Math.PI * 2;
      const k = 1 + (noise(r * 13 + i + 70) - 0.5) * 0.34;
      return [Math.cos(a) * 3.7 * k, Math.sin(a) * 2.45 * k, 3.4 - r * 2.5];
    }),
  );
  return skin(rings, 2, 200);
}

const BUILD: Record<ShapeName, () => Tri[]> = {
  // Duvarın önünde duran kettlebell; üçgenlerin üçte biri onun
  hero: () => [...fill(wall(), 960), ...fill(kettlebell(), TRIANGLES - 960)],
  wall: () => fill(wall(), TRIANGLES),
  tunnel: () => fill(tunnel(), TRIANGLES),
  apple: () => fill(apple(), TRIANGLES),
  dumbbell: () => fill(dumbbell(), TRIANGLES),
  bars: () => fill(bars(), TRIANGLES),
};

export function buildShape(name: ShapeName): Float32Array {
  // Soldan sağa sıralanınca dönüşüm rastgele değil, dalga gibi ilerler
  const list = BUILD[name]()
    .map((t) => ({ t, key: t.c[0].p[0] + t.c[0].p[1] * 0.35 }))
    .sort((a, b) => a.key - b.key);
  const out = new Float32Array(TRIANGLES * 3 * STRIDE);
  let i = 0;
  for (const { t } of list)
    for (const { p, u, v } of t.c) {
      out.set([p[0], p[1], p[2], u, v, t.tone, t.part], i);
      i += STRIDE;
    }
  return out;
}
