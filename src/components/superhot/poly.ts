/** SUPERHOT sahnelerinin küçük 3B araçları: vektörler, tüp/kutu/çark modelleri ve düz yüzeyli gölgelendirme */
export type V3 = [number, number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => mul(a, 1 / (len(a) || 1));
export const mix = (a: V3, b: V3, k: number): V3 => add(a, mul(sub(b, a), k));

/** Her çağrıda aynı sonucu veren sözde rastgele sayı, 0–1 */
export const noise = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export type Material = "red" | "black" | "white";

/** Koyu, orta, parlak: yüzey ışığa döndükçe soldan sağa kayar */
const RAMP: Record<Material, [V3, V3, V3]> = {
  red: [[0.42, 0.01, 0.0], [0.9, 0.08, 0.03], [1.0, 0.5, 0.38]],
  black: [[0.02, 0.02, 0.025], [0.09, 0.09, 0.1], [0.36, 0.37, 0.39]],
  white: [[0.66, 0.69, 0.71], [0.86, 0.875, 0.885], [1, 1, 1]],
};
export const LIGHT = norm([-0.5, 1, 0.55]);
const SHADOW: V3 = [0.765, 0.782, 0.795];

/** Köşe verisi her karede aynı belleğe yazılır; çöp toplama takılması olmaz */
let shared = new Float32Array(1 << 16);

/** Bir karenin üçgenleri. Kırmızı figürün üçgenleri parçalanabilsin diye ayrı işaretlenir. */
export class Mesh {
  size = 0;
  private faces = 0;
  /** 0: bütün, büyüdükçe kırmızı parçalar etrafa saçılır */
  burst = 0;
  impact: V3 = [0, 1, 0];
  eye: V3 = [0, 1, 5];
  floor = true;

  /** `inside` yüzeyin içinde kalan bir nokta: normalin dışarı bakmasını sağlar */
  tri(a: V3, b: V3, c: V3, inside: V3, material: Material) {
    const id = this.faces++;
    let center = mul(add(add(a, b), c), 1 / 3);
    let n = norm(cross(sub(b, a), sub(c, a)));
    if (dot(n, sub(center, inside)) < 0) n = mul(n, -1);

    if (material === "red" && this.burst > 0) {
      const t = this.burst;
      const away = norm(add(sub(center, this.impact), [noise(id) - 0.5, noise(id + 9) - 0.3, noise(id + 5) - 0.5]));
      const speed = 0.35 + noise(id + 3) * 1.5;
      const move = add(mul(away, speed * t), [0, 0.25 * t - 0.5 * t * t, 0]);
      const axis = norm([noise(id + 1) - 0.5, noise(id + 2) - 0.5, noise(id + 4) - 0.5]);
      const angle = t * (2 + noise(id + 6) * 6);
      const turn = (p: V3): V3 => {
        const r = sub(p, center);
        const cos = Math.cos(angle);
        const v = add(add(mul(r, cos), mul(cross(axis, r), Math.sin(angle))), mul(axis, dot(axis, r) * (1 - cos)));
        const q = add(add(center, v), move);
        return [q[0], Math.max(0.01, q[1]), q[2]];
      };
      [a, b, c] = [turn(a), turn(b), turn(c)];
      center = mul(add(add(a, b), c), 1 / 3);
      n = norm(cross(sub(b, a), sub(c, a)));
      if (dot(n, sub(this.eye, center)) < 0) n = mul(n, -1);
    }

    const view = norm(sub(this.eye, center));
    const rim = Math.pow(1 - Math.abs(dot(n, view)), 2.5);
    let k = 0.42 + dot(n, LIGHT) * 0.46 + (noise(id * 1.7) - 0.5) * (material === "red" ? 0.26 : 0.05);
    if (material !== "white") k += rim * 0.35;
    k = Math.min(1, Math.max(0, k));
    const [dark, base, hot] = RAMP[material];
    const color = k < 0.5 ? mix(dark, base, k * 2) : mix(base, hot, k * 2 - 1);
    this.push(a, b, c, color);
    if (this.floor) this.push(this.drop(a), this.drop(b), this.drop(c), SHADOW);
  }

  get data() {
    return shared.subarray(0, this.size);
  }

  private drop(p: V3): V3 {
    const k = Math.max(0, p[1]) / LIGHT[1];
    return [p[0] - LIGHT[0] * k, 0.002, p[2] - LIGHT[2] * k];
  }

  private push(a: V3, b: V3, c: V3, color: V3) {
    if (this.size + 18 > shared.length) {
      const bigger = new Float32Array(shared.length * 2);
      bigger.set(shared);
      shared = bigger;
    }
    for (const p of [a, b, c]) {
      shared[this.size++] = p[0];
      shared[this.size++] = p[1];
      shared[this.size++] = p[2];
      shared[this.size++] = color[0];
      shared[this.size++] = color[1];
      shared[this.size++] = color[2];
    }
  }

  /**
   * a'dan b'ye uzanan çok yüzlü tüp. Halkalar: [konum 0–1, yan yarıçap, ön yarıçap].
   * `jitter` köşeleri hafifçe kaydırır; kristal görünüm buradan gelir.
   */
  tube(a: V3, b: V3, rings: [number, number, number?][], material: Material, { sides = 6, side = [1, 0, 0] as V3, jitter = 0, seed = 1 } = {}) {
    const axis = sub(b, a);
    const dir = norm(axis);
    let u = sub(side, mul(dir, dot(side, dir)));
    if (len(u) < 0.05) u = cross(dir, [0, 0, 1]);
    u = norm(u);
    const w = norm(cross(dir, u));
    const points = rings.map(([t, rx, rz = rx], r) => {
      const c = add(a, mul(axis, t));
      return {
        c,
        ring: Array.from({ length: sides }, (_, i): V3 => {
          const angle = ((i + (r % 2) * 0.5) / sides) * Math.PI * 2;
          const k = 1 + (noise(seed * 31 + r * 7 + i) - 0.5) * jitter;
          return add(c, add(mul(u, Math.cos(angle) * rx * k), mul(w, Math.sin(angle) * rz * k)));
        }),
      };
    });
    for (let r = 0; r < points.length - 1; r++) {
      const p = points[r];
      const q = points[r + 1];
      const inside = mix(p.c, q.c, 0.5);
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        if (r % 2 === 0) {
          this.tri(p.ring[i], p.ring[j], q.ring[i], inside, material);
          this.tri(p.ring[j], q.ring[j], q.ring[i], inside, material);
        } else {
          this.tri(p.ring[i], p.ring[j], q.ring[j], inside, material);
          this.tri(p.ring[i], q.ring[j], q.ring[i], inside, material);
        }
      }
    }
    for (const [end, near] of [[points[0], points[1]], [points[points.length - 1], points[points.length - 2]]]) {
      for (let i = 0; i < sides; i++) this.tri(end.ring[i], end.ring[(i + 1) % sides], end.c, near.c, material);
    }
  }

  box(min: V3, max: V3, material: Material) {
    const c = mix(min, max, 0.5);
    const p = (x: number, y: number, z: number): V3 => [x ? max[0] : min[0], y ? max[1] : min[1], z ? max[2] : min[2]];
    const quad = (a: V3, b: V3, d: V3, e: V3) => {
      this.tri(a, b, d, c, material);
      this.tri(a, d, e, c, material);
    };
    quad(p(0, 0, 0), p(1, 0, 0), p(1, 1, 0), p(0, 1, 0));
    quad(p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1));
    quad(p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0));
    quad(p(1, 0, 0), p(1, 0, 1), p(1, 1, 1), p(1, 1, 0));
    quad(p(0, 1, 0), p(1, 1, 0), p(1, 1, 1), p(0, 1, 1));
  }

  /** Yatay halka (simit) */
  torus(center: V3, radius: number, thick: number, material: Material, segments = 12, sides = 6) {
    const at = (i: number, j: number): V3 => {
      const a = (i / segments) * Math.PI * 2;
      const b = (j / sides) * Math.PI * 2;
      const k = thick * (1 + (noise((i % segments) * 5 + (j % sides)) - 0.5) * 0.35);
      const r = radius + Math.cos(b) * k;
      return add(center, [Math.cos(a) * r, Math.sin(b) * k, Math.sin(a) * r]);
    };
    for (let i = 0; i < segments; i++) {
      const mid = ((i + 0.5) / segments) * Math.PI * 2;
      const inside = add(center, [Math.cos(mid) * radius, 0, Math.sin(mid) * radius]);
      for (let j = 0; j < sides; j++) {
        this.tri(at(i, j), at(i + 1, j), at(i, j + 1), inside, material);
        this.tri(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), inside, material);
      }
    }
  }

  /** Köşeli küre (elma, domates, zeytin, yumurta) */
  ball(center: V3, r: number, material: Material, stretch = 1, jitter = 0.18, seed = 3) {
    const h = r * stretch;
    this.tube(add(center, [0, -h, 0]), add(center, [0, h, 0]), [[0, r * 0.3], [0.16, r * 0.76], [0.45, r], [0.76, r * 0.82], [0.95, r * 0.4]], material, { sides: 7, jitter, seed });
  }
}
