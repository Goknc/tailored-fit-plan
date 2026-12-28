import { isChrome } from "@/lib/design";
import { FRAGMENT, VERTEX } from "./shaders";
import { buildShape, STRIDE, TRIANGLES, type ShapeName } from "./shapes";

type RGB = [number, number, number];
/** Biçimin yeri. Geniş ekranda ve telefonda [x, y, boy]; x ve y ekranın yarısına göre (-1…1) */
type Look = { back: RGB; code: number; dim: number; shadow: number; wide: [number, number, number]; narrow: [number, number, number]; /** Geniş ekranda da bölümüyle birlikte yukarı kayar; telefonda hepsi kayar */ leaves?: boolean };

const DARK: RGB = isChrome ? [0.031, 0.035, 0.039] : [0.075, 0.016, 0.008];
const FIELD: RGB = isChrome ? [0.19, 0.207, 0.224] : [0.71, 0.176, 0.067];
const LOOK: Record<ShapeName, Look> = {
  hero: { back: DARK, code: 0.95, dim: 0, shadow: 1, leaves: true, wide: [0.44, -0.16, 1.0], narrow: [0.1, 0.4, 0.5] },
  wall: { back: DARK, code: 0.9, dim: 0, shadow: 0, wide: [0, 0, 1], narrow: [0, 0, 1] },
  tunnel: { back: DARK, code: 1, dim: isChrome ? 0.5 : 0.12, shadow: 0, wide: [0, 0, 1], narrow: [0, 0, 1] },
  apple: { back: FIELD, code: 0.8, dim: 0, shadow: 0, wide: [-0.46, -0.06, 1.02], narrow: [0, 0.42, 0.56] },
  dumbbell: { back: DARK, code: 0.9, dim: 0, shadow: 0, leaves: true, wide: [0.42, 0.22, 0.85], narrow: [0, 0.58, 0.4] },
  bars: { back: FIELD, code: 0.8, dim: 0, shadow: 0, wide: [-0.46, -0.12, 0.84], narrow: [0, 0.42, 0.45] },
};

export type FieldOptions = {
  /** Sayfadaki `data-metal` bölümlerini izle; verilmezse hep `shape` görünür */
  follow: boolean;
  shape: ShapeName;
  /** Kod parlaklığı çarpanı */
  code: number;
  /** Boştayken saniyedeki kare */
  idleFps: number;
  moving: () => boolean;
};

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Harfler bir kez küçük bir resme çizilir; Matrix'teki gibi ters yazılır */
function glyphs(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#000";
  c.fillRect(0, 0, 512, 512);
  c.fillStyle = "#fff";
  c.font = "700 50px ui-monospace, Consolas, Menlo, monospace";
  c.textAlign = "center";
  c.textBaseline = "middle";
  const set = "0123456789ABCDEFGHJKLMNPRSTUVYZ:<>=+*#%&$?!/|{}[]^~ĞŞÇÖÜİ0123456789";
  for (let i = 0; i < 64; i++) {
    c.save();
    c.translate((i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 34);
    c.scale(-1.15, 1);
    c.fillText(set[i % set.length], 0, 0);
    c.restore();
  }
  return canvas;
}

/** Metali çizer; durdurma işlevini döndürür. WebGL 2 yoksa alttaki sabit desen kalır. */
export function startField(canvas: HTMLCanvasElement, options: FieldOptions): () => void {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "low-power" });
  if (!gl) return () => {};
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);

  const places = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    return places.get(name)!;
  };
  const buffers = new Map<ShapeName, WebGLBuffer>();
  const buffer = (name: ShapeName) => {
    let b = buffers.get(name);
    if (!b) {
      b = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, buildShape(name), gl.STATIC_DRAW);
      buffers.set(name, b);
    }
    return b;
  };
  let bound = "";
  const bind = (a: ShapeName, b: ShapeName) => {
    if (bound === a + b) return;
    bound = a + b;
    [a, b].forEach((name, i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer(name));
      for (const [slot, size, offset] of [[i * 2, 3, 0], [i * 2 + 1, 4, 12]] as const) {
        gl.enableVertexAttribArray(slot);
        gl.vertexAttribPointer(slot, size, gl.FLOAT, false, STRIDE * 4, offset);
      }
    });
  };

  const sections = options.follow ? [...document.querySelectorAll<HTMLElement>("[data-metal]")] : [];
  let from: ShapeName = options.shape;
  let to: ShapeName = options.shape;
  let morph = 0;
  /** İki bölümün üst kenarının ekrandan ne kadar yukarı çıktığı (ekran boyu = 1) */
  let gone = [0, 0];
  let ready = false;
  let visible = true;
  let frame = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last = 0;
  let time = 20;
  let intro = options.moving() ? 0 : 1;
  let turn = 0;
  let active = 0;
  let scale = 1;
  let slow = 0;
  let rippleAt = 0;
  const pointer = { x: 0, y: 0, power: 0, lx: 0, ly: 0, sx: 0, sy: 0 };
  const ripples = Array.from({ length: 5 }, () => ({ x: 0, y: 0, age: 9, power: 0 }));

  /** Hangi iki biçimin arasındayız: bir sonraki bölüm ekrana girdikçe parçalar ona doğru uçar */
  function follow() {
    if (!sections.length) return;
    const h = window.innerHeight;
    let index = 0;
    morph = 1;
    sections.forEach((el, i) => {
      const k = Math.min(1, Math.max(0, (h * 0.7 - el.getBoundingClientRect().top) / (h * 0.62)));
      if (i && k > 0) {
        index = i;
        morph = k;
      }
    });
    to = sections[index].dataset.metal as ShapeName;
    const before = sections[Math.max(0, index - 1)];
    from = before.dataset.metal as ShapeName;
    gone = [before, sections[index]].map((el) => Math.max(0, -el.getBoundingClientRect().top / h));
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75) * scale;
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
  }

  function draw() {
    if (!gl || !ready) return;
    follow();
    bind(from, to);
    const [a, b] = [LOOK[from], LOOK[to]];
    const aspect = canvas.width / canvas.height;
    const wide = aspect > 1;
    const half = 6 / 2.75;
    const spot = (l: Look, name: ShapeName, past: number) => {
      const [x, y, s] = wide ? l.wide : l.narrow;
      const angle = name === "hero" ? 0.25 + Math.sin(turn * 0.7) * 0.6 : name === "tunnel" ? turn * 0.12 : name === "bars" ? 0.5 + Math.sin(turn * 0.5) * 0.22 : name === "dumbbell" ? 0.5 + Math.sin(turn * 0.6) * 0.5 : turn;
      return [x * half * aspect * 0.88, y * half * 0.88 + (wide && !l.leaves ? 0 : past * 2 * half), s, angle] as const;
    };
    const k = morph * morph * (3 - 2 * morph);
    const mixed = (key: "code" | "dim") => lerp(a[key], b[key], k);
    const back = a.back.map((v, i) => lerp(v, b.back[i], k)) as RGB;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(...back, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const [pa, pb] = [spot(a, from, gone[0]), spot(b, to, gone[1])];
    gl.uniform1f(at("uK"), morph);
    gl.uniform1f(at("uIntro"), intro);
    gl.uniform1f(at("uAspect"), aspect);
    gl.uniform1f(at("uTime"), time);
    gl.uniform4f(at("uA"), ...pa);
    gl.uniform4f(at("uB"), ...pb);
    gl.uniform4fv(at("uRipple"), ripples.flatMap((r) => [r.x, r.y, r.age, r.power]));
    gl.uniform3f(at("uMouse"), pointer.sx, pointer.sy, pointer.power);
    gl.uniform2f(at("uLight"), pointer.lx, pointer.ly);
    gl.uniform3f(at("uBack"), ...back);
    gl.uniform3f(at("uShade"), pb[0] + 0.25, pb[1] - 0.35, b.shadow * k + (from === to ? b.shadow * (1 - k) : 0));
    gl.uniform1f(at("uCode"), mixed("code") * options.code);
    gl.uniform1f(at("uChrome"), isChrome ? 1 : 0);
    gl.uniform1f(at("uDim"), mixed("dim"));
    gl.drawArrays(gl.TRIANGLES, 0, TRIANGLES * 3);
  }

  function tick(now: number) {
    frame = 0;
    const real = (now - last) / 1000;
    const dt = Math.min(0.1, real);
    last = now;
    if (options.moving()) {
      time += dt;
      turn += dt * 0.38;
      intro = Math.min(1, intro + Math.min(0.25, real) / 1.5);
    } else intro = 1;
    pointer.sx = lerp(pointer.sx, pointer.x, Math.min(1, dt * 9));
    pointer.sy = lerp(pointer.sy, pointer.y, Math.min(1, dt * 9));
    pointer.power *= Math.exp(-dt * 0.9);
    pointer.lx = lerp(pointer.lx, pointer.x / 3, Math.min(1, dt * 3));
    pointer.ly = lerp(pointer.ly, pointer.y / 2, Math.min(1, dt * 3));
    for (const r of ripples) r.age += dt;
    const busy = intro < 1 || now - active < 1600;
    // Yavaş cihazda çözünürlük düşer; akıcılık keskinlikten önemli
    if (busy && real > 0.034) slow++;
    else if (busy) slow = Math.max(0, slow - 1);
    if (slow > 8 && scale > 0.45) {
      scale *= 0.72;
      slow = 0;
      resize();
    }
    draw();
    if (!options.moving() && !busy) return;
    schedule(busy);
  }

  function schedule(busy: boolean) {
    if (frame || !visible || document.hidden || !ready) return;
    clearTimeout(timer);
    if (busy) frame = requestAnimationFrame(tick);
    else timer = setTimeout(() => (frame = requestAnimationFrame(tick)), 1000 / options.idleFps);
  }

  /** Dokunma, kaydırma gibi hareketlerde tam hızda çiz */
  function wake() {
    active = performance.now();
    if (!frame) {
      if (active - last > 200) last = active;
      schedule(true);
    }
  }

  const toWorld = (e: PointerEvent): [number, number] => {
    const box = canvas.getBoundingClientRect();
    const half = 6 / 2.75;
    return [((e.clientX - box.left) / box.width - 0.5) * 2 * half * (box.width / box.height), -((e.clientY - box.top) / box.height - 0.5) * 2 * half];
  };
  const ripple = (x: number, y: number, power: number) => {
    const r = ripples.reduce((old, one) => (one.age > old.age ? one : old));
    Object.assign(r, { x, y, power, age: 0 });
  };
  const onMove = (e: PointerEvent) => {
    if (!options.moving()) return;
    const [x, y] = toWorld(e);
    const step = Math.hypot(x - pointer.x, y - pointer.y);
    pointer.x = x;
    pointer.y = y;
    pointer.power = Math.min(1, pointer.power + step * 0.5);
    const now = performance.now();
    if (step > 0.03 && now - rippleAt > 260) {
      rippleAt = now;
      ripple(x, y, 0.16);
    }
    wake();
  };
  const onDown = (e: PointerEvent) => {
    if (!options.moving()) return;
    ripple(...toWorld(e), 0.75);
    wake();
  };

  const size = new ResizeObserver(() => {
    resize();
    draw();
  });
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  });
  const onScroll = () => (options.moving() ? wake() : draw());

  // Derleme arka planda sürer; bitmeden sonucu sormak sayfayı dondurabilir
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  let poll: ReturnType<typeof setTimeout>;
  const begin = () => {
    if (gl.isContextLost()) return;
    if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
      poll = setTimeout(begin, 40);
      return;
    }
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("metal", gl.getProgramInfoLog(program));
      return;
    }
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, glyphs());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    ready = true;
    last = performance.now();
    resize();
    draw();
    canvas.dataset.ready = "";
    size.observe(canvas);
    sight.observe(canvas);
    wake();
  };
  poll = setTimeout(begin, 40);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", wake);

  return () => {
    clearTimeout(poll);
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    ready = false;
    size.disconnect();
    sight.disconnect();
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onDown);
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("visibilitychange", wake);
    gl.deleteProgram(program);
    for (const b of buffers.values()) gl.deleteBuffer(b);
  };
}
