import { add, cross, dot, len, mix, mul, norm, sub, type Mesh, type V3 } from "./poly";

export type SceneName = "hero" | "push" | "pull" | "legs" | "breakfast";

export type Camera = { eye: V3; target: V3; fov: number };

/** İki kemikli uzuv: kök ve hedef belli, dirsek ya da diz `pole` yönüne kırılır */
function bend(root: V3, target: V3, l1: number, l2: number, pole: V3): [V3, V3] {
  const to = sub(target, root);
  const dir = norm(to);
  const d = Math.min(len(to), l1 + l2 - 0.002);
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const out = norm(sub(pole, mul(dir, dot(pole, dir))));
  return [add(root, add(mul(dir, x), mul(out, y))), add(root, mul(dir, d))];
}

type Pose = { pelvis: V3; chest: V3; hands: [V3, V3]; feet: [V3, V3]; elbow: (s: number) => V3; knee: (s: number) => V3; toe: V3; face?: V3 };

/** Kırmızı kristal sporcu */
function athlete(m: Mesh, p: Pose) {
  const x: V3 = [1, 0, 0];
  const up = norm(sub(p.chest, p.pelvis));
  const front = cross(x, up);
  const red = { side: x, jitter: 0.24 };
  m.tube(p.pelvis, p.chest, [[-0.16, 0.1, 0.09], [0, 0.17, 0.125], [0.3, 0.138, 0.1], [0.62, 0.185, 0.135], [0.9, 0.205, 0.125], [1.08, 0.1, 0.075]], "red", { ...red, sides: 8, seed: 2 });
  const look = norm(add(up, mul(front, 0.12)));
  const neck = add(p.chest, mul(up, 0.02));
  m.tube(neck, add(neck, mul(look, 0.15)), [[0, 0.07], [1, 0.055]], "red", { ...red, seed: 4 });
  const chin = add(neck, mul(look, 0.1));
  m.tube(chin, add(chin, mul(look, 0.27)), [[0, 0.045, 0.06], [0.25, 0.076, 0.098], [0.62, 0.088, 0.112], [0.9, 0.06, 0.078], [1, 0.03, 0.04]], "red", { ...red, sides: 7, seed: 5, jitter: 0.12 });
  for (const s of [-1, 1]) {
    const i = s < 0 ? 0 : 1;
    const shoulder = add(p.chest, add(mul(x, s * 0.205), mul(up, -0.03)));
    const [elbow, wrist] = bend(shoulder, p.hands[i], 0.31, 0.28, p.elbow(s));
    m.tube(shoulder, elbow, [[-0.16, 0.05], [0.05, 0.085], [0.4, 0.07], [0.75, 0.052], [1.04, 0.046]], "red", { jitter: 0.26, seed: 7 + s });
    m.tube(elbow, wrist, [[-0.05, 0.044], [0.28, 0.058], [0.85, 0.036], [1, 0.05], [1.16, 0.034]], "red", { jitter: 0.26, seed: 11 + s });
    const hip = add(p.pelvis, mul(x, s * 0.095));
    const [knee, ankle] = bend(hip, p.feet[i], 0.45, 0.44, p.knee(s));
    m.tube(hip, knee, [[-0.05, 0.09], [0.25, 0.108], [0.7, 0.078], [1.04, 0.062]], "red", { jitter: 0.22, seed: 15 + s });
    m.tube(knee, ankle, [[-0.03, 0.06], [0.3, 0.074], [0.8, 0.044], [1.05, 0.045]], "red", { jitter: 0.22, seed: 19 + s });
    const heel = add(ankle, mul(p.toe, -0.08));
    m.tube(heel, add(heel, mul(p.toe, 0.27)), [[0, 0.036, 0.04], [0.45, 0.046, 0.046], [1, 0.034, 0.02]], "red", { side: x, jitter: 0.15, seed: 23 + s });
  }
}

function barbell(m: Mesh, c: V3, half = 0.98) {
  const end = (k: number): V3 => add(c, [k, 0, 0]);
  m.tube(end(-half), end(half), [[0, 0.015], [1, 0.015]], "black");
  for (const s of [-1, 1]) {
    for (const [at, r] of [[0.7, 0.225], [0.765, 0.225], [0.83, 0.15]]) {
      m.tube(end(s * at), end(s * (at + 0.05)), [[0, r * 0.86], [0.2, r], [0.8, r], [1, r * 0.86]], "black", { sides: 12, side: [0, 1, 0] });
    }
  }
}

const ease = (k: number) => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};
/** a–b arasında 0'dan 1'e, c–d arasında geri 0'a */
const pulse = (p: number, a: number, b: number, c: number, d: number) => ease((p - a) / (b - a)) * (1 - ease((p - c) / (d - c)));

const standKnee = (s: number): V3 => [s * 0.45, 0, 1];
const feet: [V3, V3] = [[-0.21, 0.075, 0], [0.21, 0.075, 0]];

function squatBody(depth: number) {
  const pelvis: V3 = [0, 0.94 - 0.44 * depth, -0.26 * depth];
  const chest = add(pelvis, mul(norm([0, 1, 0.5 * depth]), 0.5));
  return { pelvis, chest };
}

/** Havada donmuş siyah eşya ve arkasındaki kırmızı iz */
function flying(m: Mesh, from: V3, dir: V3, travel: number, draw: (at: V3) => void) {
  const at = add(from, mul(dir, travel));
  draw(at);
  const tail = Math.min(1.3, travel);
  if (tail > 0.05) m.tube(add(at, mul(dir, -tail)), add(at, mul(dir, -0.1)), [[0, 0.002], [1, 0.02]], "red", { sides: 4 });
}

function dumbbell(m: Mesh, at: V3, tilt: number) {
  const d: V3 = norm([Math.cos(tilt), Math.sin(tilt), 0.3]);
  const p = (k: number) => add(at, mul(d, k));
  m.tube(p(-0.1), p(0.1), [[0, 0.016], [1, 0.016]], "black");
  m.tube(p(-0.19), p(-0.08), [[0, 0.055], [0.2, 0.07], [0.8, 0.07], [1, 0.055]], "black");
  m.tube(p(0.08), p(0.19), [[0, 0.055], [0.2, 0.07], [0.8, 0.07], [1, 0.055]], "black");
}

function apple(m: Mesh, at: V3) {
  m.ball(at, 0.085, "black", 0.9);
  m.tube(add(at, [0, 0.07, 0]), add(at, [0.02, 0.13, 0]), [[0, 0.007], [1, 0.005]], "black", { sides: 4 });
}

const scenes: Record<SceneName, { camera: Camera; impact: V3; draw: (m: Mesh, t: number) => void }> = {
  // Çömel, kalk, barı baş üstüne it
  hero: {
    camera: { eye: [1.9, 1.05, 4.9], target: [0, 1.1, 0], fov: 30 },
    impact: [0, 1.15, 0.2],
    draw(m, t) {
      const p = (t / 5.2 + 0.5) % 1;
      const { pelvis, chest } = squatBody(pulse(p, 0.02, 0.26, 0.3, 0.48));
      const press = pulse(p, 0.42, 0.6, 0.8, 0.97);
      const bar = mix(add(chest, [0, 0.03, 0.17]), add(chest, [0, 0.6, 0.0]), press);
      athlete(m, {
        pelvis,
        chest,
        feet,
        hands: [add(bar, [-0.31, 0, 0]), add(bar, [0.31, 0, 0])],
        elbow: (s) => mix([s * 0.35, -1, 0.75], [s, -0.35, 0.3], press),
        knee: standKnee,
        toe: [0, 0, 1],
      });
      barbell(m, bar);
      m.box([-2.5, 0, -2.3], [-1.55, 0.62, -1.5], "white");
      m.box([-2.3, 0.62, -2.2], [-1.75, 1.0, -1.65], "white");
      m.box([1.35, 0, -2.6], [1.47, 2.5, -2.48], "white");
      m.box([2.55, 0, -2.6], [2.67, 2.5, -2.48], "white");
      m.box([1.35, 2.38, -2.6], [2.67, 2.5, -2.48], "white");
      const loop = (speed: number, offset: number, span: number) => (t * speed + offset) % span;
      flying(m, [-3.2, 2.2, 1.0], norm([1, 0.02, -0.3]), loop(0.5, 1.6, 6.4), (at) => apple(m, at));
      flying(m, [2.9, 0.75, 1.5], norm([-1, 0.1, -0.35]), loop(0.42, 0.9, 6), (at) => dumbbell(m, at, 0.7));
      flying(m, [2.2, 2.25, -1.4], norm([-1, -0.12, 0.25]), loop(0.36, 1.7, 5), (at) => m.ball(at, 0.07, "black", 1.3));
    },
  },
  // Bench press
  push: {
    camera: { eye: [2.3, 1.75, 2.5], target: [0, 0.62, -0.05], fov: 34 },
    impact: [0, 0.6, -0.1],
    draw(m, t) {
      const lift = 0.5 - 0.5 * Math.cos(t * 1.5 + 0.9);
      const bar: V3 = [0, 0.7 + 0.36 * lift, -0.16 - 0.06 * lift];
      athlete(m, {
        pelvis: [0, 0.53, 0.3],
        chest: [0, 0.55, -0.2],
        feet: [[-0.32, 0.075, 0.72], [0.32, 0.075, 0.72]],
        hands: [add(bar, [-0.36, 0, 0]), add(bar, [0.36, 0, 0])],
        elbow: (s) => [s, -0.7, 0.25],
        knee: (s) => [s * 0.25, 1, 0.3],
        toe: [0, 0, 1],
      });
      barbell(m, bar);
      m.box([-0.15, 0.32, -0.72], [0.15, 0.42, 0.5], "white");
      m.box([-0.06, 0, -0.6], [0.06, 0.32, -0.48], "white");
      m.box([-0.06, 0, 0.25], [0.06, 0.32, 0.37], "white");
      for (const s of [-1, 1]) m.box([s * 0.52 - 0.035, 0, -0.62], [s * 0.52 + 0.035, 1.0, -0.55], "white");
    },
  },
  // Barfiks
  pull: {
    camera: { eye: [-1.9, 1.35, 3.6], target: [0, 1.42, 0], fov: 38 },
    impact: [0, 1.7, 0],
    draw(m, t) {
      const lift = 0.5 - 0.5 * Math.cos(t * 1.35 + 2.4);
      const chest: V3 = [0, 1.68 + 0.36 * lift, -0.05 - 0.05 * lift];
      const pelvis = add(chest, [0, -0.5, 0.03 + 0.06 * lift]);
      athlete(m, {
        pelvis,
        chest,
        feet: [add(pelvis, [-0.09, -0.7, -0.34]), add(pelvis, [0.09, -0.7, -0.34])],
        hands: [[-0.38, 2.24, 0], [0.38, 2.24, 0]],
        elbow: (s) => [s, -0.8, 0.1],
        knee: (s) => [s * 0.1, 0, 1],
        toe: norm([0, -0.8, 0.5]),
      });
      m.tube([-0.86, 2.24, 0], [0.86, 2.24, 0], [[0, 0.018], [1, 0.018]], "black");
      for (const s of [-1, 1]) {
        m.box([s * 0.9 - 0.045, 0, -0.045], [s * 0.9 + 0.045, 2.36, 0.045], "white");
        m.box([s * 0.9 - 0.045, 0, -0.5], [s * 0.9 + 0.045, 0.07, 0.5], "white");
      }
      m.box([-0.945, 2.3, -0.045], [0.945, 2.38, 0.045], "white");
    },
  },
  // Back squat
  legs: {
    camera: { eye: [2.7, 1.0, 3.0], target: [0, 0.82, -0.05], fov: 36 },
    impact: [0, 0.8, 0],
    draw(m, t) {
      const { pelvis, chest } = squatBody(0.5 - 0.5 * Math.cos(t * 1.25 + 2.6));
      const bar = add(chest, [0, 0.045, -0.11]);
      athlete(m, {
        pelvis,
        chest,
        feet,
        hands: [add(bar, [-0.42, 0, 0]), add(bar, [0.42, 0, 0])],
        elbow: (s) => [s * 0.3, -1, -0.5],
        knee: standKnee,
        toe: [0, 0, 1],
      });
      barbell(m, bar);
      for (const s of [-1, 1]) {
        m.box([s * 0.62 - 0.05, 0, -1.25], [s * 0.62 + 0.05, 2.15, -1.15], "white");
      }
      m.box([-0.67, 2.05, -1.25], [0.67, 2.15, -1.15], "white");
    },
  },
  // Türk kahvaltısı: ince belli bardakta çay, simit, yumurta, zeytin, domates, peynir
  breakfast: {
    camera: { eye: [0.4, 2.7, 4.3], target: [0.02, 0.34, 0.02], fov: 32 },
    impact: [0, 0.4, 0],
    draw(m, t) {
      const spin = 0.35 + Math.sin(t * 0.3) * 0.35;
      const at = (r: number, a: number, y = 0): V3 => [Math.cos(a + spin) * r, y, Math.sin(a + spin) * r];
      m.tube([0, 0, 0], [0, 0.07, 0], [[0, 1.12], [0.6, 1.42], [1, 1.46]], "white", { sides: 18 });
      const glass = at(0.62, 2.6);
      const g = (y: number): V3 => [glass[0], y, glass[2]];
      m.tube(g(0.07), g(0.12), [[0, 0.26], [1, 0.36]], "white", { sides: 12 });
      m.tube(g(0.12), g(0.72), [[0, 0.17], [0.22, 0.21], [0.55, 0.135], [0.8, 0.155], [1, 0.18]], "red", { sides: 10 });
      m.tube(g(0.72), g(0.82), [[0, 0.182], [1, 0.2]], "white", { sides: 10 });
      const spoon = add(glass, [0.3, 0.14, 0.02]);
      m.tube(spoon, add(spoon, [0.05, 0.02, 0.34]), [[0, 0.03, 0.012], [0.2, 0.04, 0.012], [0.35, 0.013], [1, 0.012]], "black", { sides: 5 });
      m.torus(add(at(0.62, 0.35), [0, 0.18, 0]), 0.36, 0.115, "black", 14, 6);
      m.ball(add(at(0.72, 4.5), [0, 0.25, 0]), 0.16, "white", 1.25, 0.05, 6);
      m.ball(add(at(0.62, 1.55), [0, 0.23, 0]), 0.2, "red", 0.82, 0.16, 8);
      m.ball(add(at(1.02, 1.85), [0, 0.2, 0]), 0.16, "red", 0.85, 0.16, 12);
      for (let i = 0; i < 5; i++) m.ball(add(at(0.98 + (i % 2) * 0.14, 3.42 + i * 0.16), [0, 0.13, 0]), 0.062, "black", 1.25, 0.1, 20 + i);
      const c = at(0.2, 5.2);
      m.box([c[0] - 0.17, 0.07, c[2] - 0.13], [c[0] + 0.17, 0.25, c[2] + 0.13], "white");
    },
  },
};

export default scenes;
