export const VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec4 aT;
layout(location=2) in vec3 bP; layout(location=3) in vec4 bT;
uniform float uK, uIntro, uAspect, uTime;
uniform vec4 uA, uB;          // nesnenin yeri (x, y), boyu, dönüşü
uniform vec4 uRipple[5];      // x, y, yaş, güç
uniform vec3 uMouse;          // x, y, güç
out vec3 vW; out vec2 vU; out float vTone; out float vPart; out float vWave;

float hash(float n){ return fract(sin(n*91.345+7.13)*47453.5453); }

vec3 place(vec3 p, float part, vec4 o){
  if (part > 1.5) { p.x *= clamp(uAspect/1.6, .42, 1.7); float a = o.w; p.xy = mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy; return p; }
  if (part < .5) return p;
  float a = o.w, t = .22;
  p.xz = mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
  p.yz = mat2(cos(t),sin(t),-sin(t),cos(t))*p.yz;
  return p*o.z + vec3(o.xy, .75);
}

void main(){
  float id = float(gl_VertexID/3), r = hash(id), q = hash(id+77.);
  float k = smoothstep(0., 1., clamp(uK*1.7 - r*.7, 0., 1.));
  vec3 p = mix(place(aP, aT.w, uA), place(bP, bT.w, uB), k);
  vec4 t = mix(aT, bT, step(.5, k));
  // Uçarken etrafa açılır; açılışta nesnenin parçaları toplanır
  float fly = sin(k*3.14159);
  float born = 1. - smoothstep(0., 1., clamp(uIntro*1.8 - r*.8, 0., 1.));
  vec3 away = vec3(q-.5, hash(id+31.)-.5, hash(id+53.));
  p += away*(fly*vec3(2.2,1.8,1.6) + born*step(.5, t.w)*vec3(7.,5.,5.));
  // Dokunulan metal, ayna gibi halka halka dalgalanır
  float wave = 0.;
  float flat_ = 1. - step(.5, t.w);
  for (int i=0;i<5;i++) {
    vec4 w = uRipple[i];
    float d = distance(p.xy, w.xy);
    wave += w.w*sin(d*8. - w.z*11.)*exp(-abs(d - w.z*2.1)*2.3)*exp(-w.z*1.2);
  }
  float d = distance(p.xy, uMouse.xy);
  p.z += flat_*(wave*.55 - uMouse.z*.5*exp(-d*d*1.6));
  vWave = flat_*wave;
  vW = p; vU = t.xy; vTone = t.z; vPart = t.w;
  float z = 6. - p.z;
  gl_Position = vec4(p.x*2.75/uAspect, p.y*2.75, (z*1.004 - .1), z);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vW; in vec2 vU; in float vTone; in float vPart; in float vWave;
uniform float uTime, uCode, uDim, uChrome;
uniform vec2 uLight;
uniform vec3 uBack;
uniform vec3 uShade;          // nesnenin duvara düşen gölgesi: x, y, güç
uniform sampler2D uGlyphs;
out vec4 color;

float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }

// Gönderilen görseldeki kızıllar: koyu kıvrımdan parlayan yüzeye
vec3 metal(float t){
  vec3 c = mix(vec3(.24,.045,.015), vec3(.62,.14,.045), smoothstep(0., .3, t));
  c = mix(c, vec3(.753,.188,.075), smoothstep(.3, .46, t));
  c = mix(c, vec3(.804,.204,.090), smoothstep(.46, .56, t));
  c = mix(c, vec3(.878,.267,.145), smoothstep(.56, .78, t));
  return mix(c, vec3(1.,.55,.38), smoothstep(.82, 1.25, t));
}

// Aynanın gördüğü oda: parlak tavan, keskin ufuk, koyu zemin ve iki uzun ışık
float room(vec3 r){
  float h = r.y + .07*sin(r.x*5. + uTime*.22) + .03*sin(r.x*13. - uTime*.3);
  float sky = mix(.98, .3, smoothstep(.0, .85, h));
  float ground = mix(.03, .34, smoothstep(-.05, -.95, h));
  float v = mix(ground, sky, smoothstep(-.03, .03, h));
  float x = r.x + uLight.x*.35;
  v += .75*smoothstep(.07, .02, abs(x - .42 - r.y*.25)) + .4*smoothstep(.16, .05, abs(x + .5 + r.y*.3));
  return v;
}

void main(){
  vec3 V = normalize(vec3(0.,0.,6.) - vW);
  vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));
  if (dot(N,V) < 0.) N = -N;
  vec3 L = normalize(vec3(uLight.x*.9 - .35, uLight.y*.6 + .75, .95));
  float t = .5 + (dot(N,L) - .74)*.95 + (vTone - .5)*.2;

  // Kod her yüzeyde o yüzeyin eğimine göre akar; kat yerlerinde yön değiştirir
  vec3 fall = abs(N.z) < .4 && vPart > 1.5 ? vec3(0.,0.,1.) : vec3(0.,-1.,0.);
  vec3 D = normalize(fall - N*dot(fall,N) + 1e-4);
  vec3 S = cross(N, D);
  vec2 uv = vec2(dot(vW,S), dot(vW,D));

  // Fırçalanmış metal: ince çizgiler, kayan yansıma kuşağı ve parlama
  float brush = sin(uv.y*210. + sin(uv.x*3.)*2.)*.5 + sin(uv.y*97.+vTone*40.)*.5;
  vec3 R = reflect(-V, N);
  float band = smoothstep(.55, 1., sin(R.x*3.6 + R.y*5.2 + uLight.x*2.2 + uTime*.16 + vTone*2.));
  float spec = pow(max(dot(N, normalize(L+V)), 0.), 36.);
  t += brush*.02 + band*.17 + spec*.3 + vWave*.55;

  // Kat çizgileri
  float e = min(min(vU.x, vU.y), 1.-vU.x-vU.y);
  float line = 1. - smoothstep(0., fwidth(e)*1.3, e);
  t += line*(vPart > .5 ? .2 : .1);
  vec3 c = metal(t);
  if (uChrome > .5) {
    // Her kırık hafifçe bombeli: yansıma yüzey boyunca kayar, ayna hissi buradan gelir
    vec2 bend = vU - .333;
    vec3 M = normalize(N + (S*bend.x + D*bend.y)*.62 + vec3(vTone-.5, fract(vTone*7.)-.5, 0.)*.24 + vWave*.5);
    float v = room(reflect(-V, M));
    float edge = pow(1. - max(dot(M, V), 0.), 3.);
    v = v*(.62 + .5*clamp(dot(M, L), 0., 1.)) + edge*.35 + spec*.5 + line*.22 + brush*.012;
    // Duvarın önündeki nesneler karanlıkta kaybolmasın
    if (vPart > .5 && vPart < 1.5) v = v*.84 + .17;
    v = clamp(v, 0., 1.15);
    c = mix(vec3(.020,.024,.030), vec3(.93,.955,.98), smoothstep(0., 1.1, v)) + max(v - .95, 0.)*.5;
    t = v;
  }

  if (vPart < .5) {
    vec2 s = (vW.xy - uShade.xy)*vec2(1., .85);
    c *= 1. - uShade.z*.62*exp(-dot(s,s)*.75);
  }

  // Matrix kodu: baştaki harf akkor, arkası sönerek akar
  vec2 cell = uv/vec2(.088,.125);
  vec2 id = floor(cell);
  float speed = 3.5 + hash(vec2(id.x, 3.))*6.5;
  float phase = hash(vec2(id.x, 11.))*60.;
  float span = 20. + hash(vec2(id.x, 5.))*22.;
  float y = mod(uTime*speed + phase - id.y, span);
  float trail = exp(-y*.1)*step(hash(vec2(id.x,8.)), .82);
  float g = floor(hash(id + floor(uTime*(1.+hash(id)*2.)))*64.);
  vec2 f = fract(cell);
  float ink = texture(uGlyphs, (vec2(mod(g,8.), floor(g/8.)) + clamp(f,.02,.98))/8.).r;
  float code = ink*trail*uCode;
  vec3 glow = mix(vec3(1.,.47,.28), vec3(1.,.93,.86), exp(-y*.7));
  if (uChrome > .5) {
    // Parlak yüzeyde beyaz harf kaybolur; orada koyu kazınmış görünür
    glow = mix(vec3(.93,.97,1.), vec3(.02,.025,.03), smoothstep(.4, .56, dot(c, vec3(.333))));
    t = .7;
  }
  c = mix(c, glow, code*(.55 + .45*smoothstep(.2,.7,t)));
  // Sönük harfler metale kazınmış gibi kalır
  c *= 1. - ink*(1.-trail)*.055*step(.01, uCode);

  // Derinlik sisi (tünel) ve açılış
  float fog = smoothstep(-1.2, -13., vW.z);
  c = mix(c, uBack, fog*.96);
  c = mix(c, uBack, uDim);
  color = vec4(c, 1.);
}`;
