import { cross, dot, Mesh, norm, sub, type V3 } from "./poly";
import scenes, { type Camera, type SceneName } from "./scenes";
import { addTime, FROZEN, subscribeTime, timeSpeed } from "./time";

const VERTEX = "attribute vec3 p;attribute vec3 c;uniform mat4 m;varying vec3 v;void main(){v=c;gl_Position=m*vec4(p,1.);}";
const FRAGMENT = "precision mediump float;varying vec3 v;void main(){gl_FragColor=vec4(v,1.);}";

/** Kamera matrisi; `shift` sahneyi ekranda yana ve dikeye kaydırır (yazıya yer açmak için) */
function matrix({ eye, target, fov }: Camera, aspect: number, shift: [number, number]): Float32Array {
  const f = 1 / Math.tan((fov * Math.PI) / 360);
  const z = norm(sub(eye, target));
  const x = norm(cross([0, 1, 0], z));
  const y = cross(z, x);
  const near = 0.1;
  const far = 40;
  const a = (far + near) / (near - far);
  const b = (2 * far * near) / (near - far);
  const row = (v: V3) => -dot(v, eye);
  const out = new Float32Array(16);
  for (let i = 0; i < 3; i++) {
    out[i * 4] = (x[i] * f) / aspect - shift[0] * z[i];
    out[i * 4 + 1] = y[i] * f - shift[1] * z[i];
    out[i * 4 + 2] = z[i] * a;
    out[i * 4 + 3] = -z[i];
  }
  out[12] = (row(x) * f) / aspect - shift[0] * row(z);
  out[13] = row(y) * f - shift[1] * row(z);
  out[14] = row(z) * a + b;
  out[15] = -row(z);
  return out;
}

export type SceneOptions = {
  scene: SceneName;
  still: boolean;
  /** Geniş ve dar ekranda sahnenin kayması (ekranın yarısı = 1) ve uzaklık çarpanı */
  wide: { shift: [number, number]; zoom: number };
  narrow: { shift: [number, number]; zoom: number };
  onSpeed?: (speed: number) => void;
};

export function startScene(canvas: HTMLCanvasElement, options: SceneOptions): () => void {
  const gl = canvas.getContext("webgl", { antialias: true, alpha: true, powerPreference: "low-power" });
  if (!gl) return () => {};
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  let uniform: WebGLUniformLocation | null = null;

  const { camera, draw, impact } = scenes[options.scene];
  let time = 0;
  // Sahne parçalanmış başlar ve ilk saniyelerde birleşir
  let burst = options.still ? 0 : 1.5;
  let direction = -1;
  let frame = 0;
  let last = 0;
  let visible = false;
  let started = false;
  let yaw = 0;
  let targetYaw = 0;

  function render() {
    if (!gl || !uniform || !canvas.width) return;
    const mesh = new Mesh();
    const aspect = canvas.width / canvas.height;
    const view = canvas.clientWidth >= 900 ? options.wide : options.narrow;
    const off = sub(camera.eye, camera.target);
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const eye: V3 = [
      camera.target[0] + (off[0] * cos + off[2] * sin) * view.zoom,
      camera.target[1] + off[1] * view.zoom,
      camera.target[2] + (off[2] * cos - off[0] * sin) * view.zoom,
    ];
    mesh.burst = Math.max(0, burst);
    mesh.impact = impact;
    mesh.eye = eye;
    draw(mesh, time);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uniform, false, matrix({ ...camera, eye }, aspect, view.shift));
    gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.size / 6);
  }

  function tick(now: number) {
    const real = (now - last) / 1000;
    const dt = Math.min(0.05, real);
    last = now;
    const speed = timeSpeed(now);
    time += dt * speed;
    if (burst > 0) {
      // Parçalar zaman donsa da ağır çekimde birleşir; yavaş cihazda da aynı sürede biter
      burst += Math.min(0.25, real) * Math.max(0.45, speed) * direction * (direction > 0 ? 1.3 : 1.05);
      if (burst > 1.25 && direction > 0) direction = -1;
      if (burst <= 0) burst = 0;
    }
    yaw += (targetYaw - yaw) * Math.min(1, dt * 5);
    render();
    options.onSpeed?.(speed);
    // Zaman donunca çizim de durur: pil ve işlemci harcanmaz
    frame = visible && !document.hidden && (speed > FROZEN || burst > 0) ? requestAnimationFrame(tick) : 0;
    if (!frame) options.onSpeed?.(0);
  }

  function wake() {
    if (options.still || frame || !visible || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  const resize = new ResizeObserver(() => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    render();
  });
  const sight = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !started) {
        started = true;
        // Açılışta kısa bir hareket: figür birleşir, sonra zaman donar
        addTime(1.25);
        let pushes = 0;
        const intro = setInterval(() => {
          addTime(0.45);
          if (++pushes > 6) clearInterval(intro);
        }, 180);
      } else if (visible) wake();
    },
    { threshold: 0.15 },
  );
  const onPointer = (e: PointerEvent) => {
    targetYaw = (e.clientX / window.innerWidth - 0.5) * -0.5;
  };
  const onHit = () => {
    if (options.still) return;
    burst = Math.max(burst, 0.02);
    direction = 1;
    addTime(1.25);
  };

  // Derleme arka planda sürer; bitmeden sonucu sormak sayfayı yarım saniyeye kadar dondurabilir
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  let poll: ReturnType<typeof setTimeout>;
  const begin = () => {
    if (parallel && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
      poll = setTimeout(begin, 40);
      return;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    for (const [name, offset] of [["p", 0], ["c", 12]] as const) {
      const at = gl.getAttribLocation(program, name);
      if (at < 0) return;
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 24, offset);
    }
    uniform = gl.getUniformLocation(program, "m");
    gl.enable(gl.DEPTH_TEST);
    resize.observe(canvas);
    sight.observe(canvas);
  };
  const unsubscribe = subscribeTime(wake);
  poll = setTimeout(begin, 40);
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("pointermove", onPointer, { passive: true });
  canvas.addEventListener("click", onHit);

  return () => {
    clearTimeout(poll);
    cancelAnimationFrame(frame);
    unsubscribe();
    resize.disconnect();
    sight.disconnect();
    document.removeEventListener("visibilitychange", wake);
    window.removeEventListener("pointermove", onPointer);
    canvas.removeEventListener("click", onHit);
    gl.deleteProgram(program);
  };
}
