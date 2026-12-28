/**
 * SUPERHOT'un kuralı: zaman yalnızca sen hareket edince akar.
 * Fare, kaydırma, dokunma ve klavye "enerji" verir; durunca zaman yavaşlayıp tamamen donar.
 */
let energy = 0;
let last = 0;
const wake = new Set<() => void>();

export const FROZEN = 0.012;

export function addTime(amount: number) {
  energy = Math.min(1.25, energy + amount);
  for (const f of wake) f();
}

/** Şu anki zaman hızı, 0–1. Aynı kare içinde birden çok sahne sorsa da enerji bir kez azalır. */
export function timeSpeed(now: number): number {
  if (now !== last) {
    energy *= Math.exp(-Math.min(0.1, (now - last) / 1000) * 2.1);
    last = now;
  }
  return Math.min(1, energy);
}

let x = 0;
let y = 0;
const onMove = (e: PointerEvent) => {
  addTime(Math.min(0.12, Math.hypot(e.clientX - x, e.clientY - y) / 500));
  x = e.clientX;
  y = e.clientY;
};
const onOther = () => addTime(0.1);

export function subscribeTime(onWake: () => void): () => void {
  if (!wake.size) {
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onOther, { passive: true });
    window.addEventListener("keydown", onOther);
  }
  wake.add(onWake);
  return () => {
    wake.delete(onWake);
    if (wake.size) return;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("scroll", onOther);
    window.removeEventListener("keydown", onOther);
  };
}
