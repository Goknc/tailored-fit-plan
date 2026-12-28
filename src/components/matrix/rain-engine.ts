/**
 * Akan kod çizicisi. Harfler hücrelerinde sabit durur, üzerlerinden ışık geçer (filmdeki gibi).
 * Yalnızca parlaklığı ya da harfi değişen hücre yeniden çizilir; böylece tam ekranda bile işlemciyi yormaz.
 * Maske verilirse fotoğrafın açık yerleri kodu parlatır ve figür kodun içinden belirir.
 */
const KATAKANA = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ";
const CODE = `${KATAKANA}0123456789:=*+<>`;
const LETTERS = "ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ0123456789";
/** Kodun arasından düşeyde beliren kelimeler */
const WORDS = ["SQUAT", "PROTEİN", "MERCİMEK", "DEADLIFT", "BULGUR", "BARFİKS", "KALORİ", "YOĞURT", "LUNGE", "UYKU", "NOHUT", "BENCH", "SU İÇ", "TEKRAR"];

const COLORS = ["#06230f", "#0a3a1a", "#0e5426", "#127335", "#179847", "#1fc45c", "#5cf592", "#e2ffec"];
const LEVELS = COLORS.length;

export type RainOptions = {
  /** Figür maskesinin adresi; yoksa yalnızca yağmur */
  mask?: string;
  /** Hücre yüksekliği (px) */
  cell: number;
  /** Yağmurun en yüksek parlaklığı, 0–1 */
  rain: number;
  words?: boolean;
  /** Tek kare çizip durur (hareket azaltma tercihi ya da kullanıcı durdurduğunda) */
  still: boolean;
};

export function startRain(canvas: HTMLCanvasElement, options: RainOptions): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const cellH = options.cell;
  const cellW = Math.round(cellH * 0.72);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const glyphs = CODE + LETTERS;
  const atlas = buildAtlas(glyphs, cellW * dpr, cellH * dpr);

  let cols = 0;
  let rows = 0;
  let glyph = new Uint8Array(0);
  let drawn = new Int32Array(0);
  let figure = new Float32Array(0);
  let boost = new Float32Array(0);
  let drops: { offset: number; speed: number; length: number; period: number }[] = [];
  let image: HTMLImageElement | null = null;
  let time = options.still ? 40 : 0;
  let frame = 0;
  let last = 0;
  /** Bir karenin ortalama çizim süresi (ms) */
  let cost = 0;
  let visible = true;
  let stopped = false;
  let nextWord = 2;
  let pointer: { x: number; y: number } | null = null;

  const randomCode = () => Math.floor(Math.random() * CODE.length);

  function layout() {
    const { width, height } = canvas.getBoundingClientRect();
    cols = Math.ceil(width / cellW);
    rows = Math.ceil(height / cellH);
    canvas.width = cols * cellW * dpr;
    canvas.height = rows * cellH * dpr;
    const n = cols * rows;
    glyph = Uint8Array.from({ length: n }, randomCode);
    drawn = new Int32Array(n).fill(-1);
    boost = new Float32Array(n);
    figure = readFigure(width, height);
    drops = Array.from({ length: cols }, () => {
      const length = 8 + Math.random() * rows * 0.5;
      const period = rows + length + Math.random() * rows * 0.6;
      return { offset: Math.random() * period, speed: 7 + Math.random() * 11, length, period };
    });
  }

  /** Maskeyi hücre ızgarasına indirger: geniş ekranda sağda, dar ekranda üstte ortada durur */
  function readFigure(width: number, height: number) {
    const out = new Float32Array(cols * rows);
    if (!image || !out.length) return out;
    const ratio = image.width / image.height;
    const wide = width >= 900;
    const h = wide ? height * 1.02 : Math.min(height * 0.62, (width * 1.05) / ratio);
    const w = h * ratio;
    const x = wide ? width - w - width * 0.03 : (width - w) / 2;
    const y = wide ? height - h : 0;
    const small = document.createElement("canvas");
    small.width = cols;
    small.height = rows;
    const s = small.getContext("2d", { willReadFrequently: true });
    if (!s) return out;
    s.imageSmoothingQuality = "high";
    s.drawImage(image, x / cellW, y / cellH, w / cellW, h / cellH);
    const px = s.getImageData(0, 0, cols, rows).data;
    for (let i = 0; i < out.length; i++) out[i] = (px[i * 4] / 255) * (px[i * 4 + 3] / 255);
    return out;
  }

  function placeWord() {
    const word = WORDS[Math.floor(Math.random() * WORDS.length)];
    const c = Math.floor(Math.random() * cols);
    const r = Math.floor(Math.random() * Math.max(1, rows - word.length));
    for (let i = 0; i < word.length && r + i < rows; i++) {
      const at = LETTERS.indexOf(word[i]);
      const cell = (r + i) * cols + c;
      if (at < 0) continue;
      glyph[cell] = CODE.length + at;
      boost[cell] = 1.6 + i * 0.08;
    }
  }

  function draw(dt: number) {
    if (!ctx || !cols) return;
    // Harflerin küçük bir kısmı her karede değişir
    for (let k = cols * rows * 0.012; k > 0; k--) {
      const i = Math.floor(Math.random() * glyph.length);
      if (boost[i] <= 0) glyph[i] = randomCode();
    }
    const reveal = Math.min(1, time / 2.6);
    for (let c = 0; c < cols; c++) {
      const d = drops[c];
      const head = (d.offset + time * d.speed) % d.period;
      for (let r = 0; r < rows; r++) {
        const i = r * cols + c;
        const behind = head - r;
        const light = behind >= 0 && behind < d.length ? 1 - behind / d.length : 0;
        const f = figure[i] * reveal;
        let b = light * options.rain * (1 - f * 0.6) + f * (0.92 + light * 0.25);
        if (behind >= 0 && behind < 1) b = Math.max(b, options.rain * 1.15 + f * 0.4);
        if (boost[i] > 0) {
          b = Math.max(b, Math.min(1, boost[i]) * 0.95);
          boost[i] -= dt * 0.45;
        }
        if (pointer) {
          const dx = (c * cellW - pointer.x) / 90;
          const dy = (r * cellH - pointer.y) / 90;
          const near = 1 - (dx * dx + dy * dy);
          if (near > 0) {
            b += near * 0.4;
            if (Math.random() < near * 0.1) glyph[i] = randomCode();
          }
        }
        const level = b < 0.05 ? -1 : Math.min(LEVELS - 1, Math.floor(b * LEVELS));
        const key = level < 0 && f <= 0.06 ? -2 : (level + 1) * 256 + glyph[i] + (reveal < 1 ? Math.floor(reveal * 12) * 4096 : 0);
        if (key === drawn[i]) continue;
        drawn[i] = key;
        const x = c * cellW * dpr;
        const y = r * cellH * dpr;
        const w = cellW * dpr;
        const h = cellH * dpr;
        ctx.clearRect(x, y, w, h);
        // Harflerin arkasına hafif ton: figürün yüzü ve hatları yalnızca harflerle seçilmiyor
        if (f > 0.06) {
          ctx.fillStyle = `rgb(28 170 84 / ${(f * 0.42).toFixed(2)})`;
          ctx.fillRect(x, y, w, h);
        }
        if (level >= 0) ctx.drawImage(atlas, glyph[i] * w, level * h, w, h, x, y, w, h);
      }
    }
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const dt = (now - last) / 1000;
    // Saniyede yaklaşık 24 kare yeter; film de böyle. Zayıf cihazda çizim uzun sürüyorsa yarıya iner
    if (dt < (cost > 9 ? 1 / 12 : 1 / 25)) return;
    last = now;
    const step = Math.min(dt, 0.1);
    time += step;
    if (options.words && time > nextWord) {
      placeWord();
      nextWord = time + 0.7;
    }
    const before = performance.now();
    draw(step);
    cost = cost * 0.9 + (performance.now() - before) * 0.1;
  }

  function run() {
    cancelAnimationFrame(frame);
    if (options.still) {
      drawn.fill(-1);
      draw(0);
    } else if (visible && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  const resize = new ResizeObserver(() => {
    layout();
    run();
  });
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  });
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const box = canvas.getBoundingClientRect();
    pointer = { x: e.clientX - box.left, y: e.clientY - box.top };
  };

  // Maske varsa önce o iner; ızgara iki kez kurulmasın
  if (!options.mask) resize.observe(canvas);
  sight.observe(canvas);
  document.addEventListener("visibilitychange", run);
  if (!options.still && options.mask) window.addEventListener("pointermove", move, { passive: true });
  if (options.mask) {
    const img = new Image();
    img.onload = () => {
      image = img;
      if (!stopped) resize.observe(canvas);
    };
    img.onerror = () => {
      if (!stopped) resize.observe(canvas);
    };
    img.src = options.mask;
  }

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    resize.disconnect();
    sight.disconnect();
    document.removeEventListener("visibilitychange", run);
    window.removeEventListener("pointermove", move);
  };
}

/** Her harfin her parlaklıkta hazır resmi; katakana filmdeki gibi aynalanır */
function buildAtlas(glyphs: string, w: number, h: number) {
  const atlas = document.createElement("canvas");
  atlas.width = w * glyphs.length;
  atlas.height = h * LEVELS;
  const a = atlas.getContext("2d");
  if (!a) return atlas;
  a.font = `600 ${h * 0.86}px "MS Gothic", "Hiragino Kaku Gothic ProN", "Noto Sans Mono CJK JP", "Noto Sans JP", monospace`;
  a.textAlign = "center";
  a.textBaseline = "middle";
  for (let level = 0; level < LEVELS; level++) {
    a.fillStyle = COLORS[level];
    for (let g = 0; g < glyphs.length; g++) {
      a.save();
      a.beginPath();
      a.rect(g * w, level * h, w, h);
      a.clip();
      a.translate(g * w + w / 2, level * h + h / 2);
      if (g < KATAKANA.length) a.scale(-1, 1);
      a.fillText(glyphs[g], 0, 0, w);
      a.restore();
    }
  }
  return atlas;
}
