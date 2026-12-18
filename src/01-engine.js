// ───────── ink & watercolour renderer ─────────
const T = THREE;
T.ColorManagement.enabled = false;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t,
  rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)),
  pick = (a) => a[(Math.random() * a.length) | 0];
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const INK = 0x1d1b26;
const U = {
  // uniforms shared by every material
  uDark: { value: 0 },
  uPL: { value: [new T.Vector4(0, -99, 0, 1), new T.Vector4(0, -99, 0, 1), new T.Vector4(0, -99, 0, 1)] },
  uPLc: { value: [new T.Vector3(1, 1, 1), new T.Vector3(1, 1, 1), new T.Vector3(1, 1, 1)] },
  uHatch: { value: 1 },
  uNoise: { value: null },
};
const VERT = `
in vec3 position; in vec3 normal;
#ifdef TEX
in vec2 uv; uniform float uId; uniform vec3 uTint; out vec2 vUv;
#else
in vec3 aCol; in float aId;
#endif
#ifdef INST
in mat4 instanceMatrix; in vec3 instanceColor;
#endif
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
out vec3 vN, vW, vL, vC, vLN; out float vD; flat out float vId; invariant gl_Position;
void main(){
  mat4 m = modelMatrix;
#ifdef INST
  m = m * instanceMatrix;
#endif
  vec4 w = m * vec4(position,1.); vec4 v = viewMatrix * w;
  vW = w.xyz; vL = position; vLN = normal; vN = normalize(mat3(m) * normal); vD = -v.z;
#ifdef TEX
  vUv = uv; vC = uTint; vId = uId;
#else
  vC = aCol; vId = aId;
#endif
#ifdef INST
  vC *= instanceColor;
#endif
  gl_Position = projectionMatrix * v;
}`;
const FRAG = `
precision highp float;
layout(location=0) out vec4 oC; layout(location=1) out vec4 oN;
in vec3 vN, vW, vL, vC, vLN; in float vD; flat in float vId;
uniform sampler2D uNoise; uniform float uDark, uFlash, uHatch; uniform vec4 uPL[3]; uniform vec3 uPLc[3];
#ifdef TEX
in vec2 vUv; uniform sampler2D uMap;
#endif
float vn(vec2 p){ return textureLod(uNoise, p*.015625, 0.).r; }
float stroke(vec2 q, float wd, float fw){  // one family of pencil strokes running along q.x
  float n = vn(vec2(q.x*.11, floor(q.y)*7.3+.5)); float c = q.y + (n-.5)*.35;
  float d = abs(fract(c)-.5)*2.;
  float gap = smoothstep(.12,.3, vn(vec2(q.x*.19+31., floor(c)*3.7+.5)));
  return smoothstep(wd+fw, wd-fw, d) * gap * (1.-smoothstep(.5,1.1,fw));
}
float hatchAt(vec2 p, float l, float f, float fp){
  vec2 q = p*30.*f; float fw = max(fp*30.*f*1.4142, .02); vec2 a = vec2(q.x+q.y, q.x-q.y)*.7071;
  float k = stroke(a, .30, fw)*smoothstep(.60,.46,l);
  if (l<.42) k = max(k, stroke(a.yx+.3, .30, fw)*smoothstep(.42,.28,l));
  if (l<.25) k = max(k, stroke(vec2(q.x*.2+q.y, q.x-q.y*.2)*1.15, .34, fw)*smoothstep(.25,.1,l));
  return k;
}
void main(){
  vec3 n = normalize(gl_FrontFacing ? vN : -vN); vec3 alb = vC;
#ifdef TEX
  vec4 tx = texture(uMap, vUv); if (tx.a < .5) discard; alb *= tx.rgb;
#endif
  float l = .70 + .22*n.y*(n.y>0. ? 1. : .35) + .16*n.x + .11*n.z; l -= uDark;
  vec3 glow = vec3(0.);
  for (int i=0;i<3;i++){ if (uPL[i].y < -50.) continue; vec3 d = uPL[i].xyz - vW; float r = uPL[i].w; float a = clamp(1.-length(d)/r,0.,1.); a *= a*(.55+.45*clamp(dot(normalize(d),n),0.,1.)); l += a*1.1; glow += uPLc[i]*a; }
#ifdef UNLIT
  l = 1.;
#endif
  vec3 an = abs(vLN); vec2 p = an.y>.6 ? vL.xz : (an.x>an.z ? vL.zy : vL.xy);
  vec2 dp = fwidth(p); float fp = dp.x+dp.y, k = 0.;
  if (l<.60) { float lod = log2(max(vD,.35)*.55), f0 = exp2(-floor(lod)), b = smoothstep(.3,.7,fract(lod));
    if (b<1.) k = hatchAt(p,l,f0,fp)*(1.-b); if (b>0.) k += hatchAt(p,l,f0*.5,fp)*b; k *= uHatch; }
  float shade = l>.72 ? 1. : l>.5 ? .93 : l>.3 ? .80 : l>.12 ? .62 : .46;
  alb *= mix(vec3(shade), vec3(.9,.92,1.)*shade, step(shade,.9));
  alb = mix(alb, alb*(.6+glow*.9)+glow*.10, clamp(uDark*1.2,0.,1.)*step(.001,dot(glow,vec3(1.))));
  alb = mix(alb, vec3(1.,.95,.6), uFlash);
  oC = vec4(alb, 1.-k*(1.-uFlash)); oN = vec4(normalize(mat3(1.)*n)*.5+.5, vId);
}`;
function inkMat(o = {}) {
  const d = {};
  if (o.map) d.TEX = 1;
  if (o.inst) d.INST = 1;
  if (o.unlit) d.UNLIT = 1;
  return new T.RawShaderMaterial({
    glslVersion: T.GLSL3,
    vertexShader: VERT,
    fragmentShader: FRAG,
    defines: d,
    side: o.side ?? T.FrontSide,
    uniforms: {
      ...U,
      uFlash: { value: 0 },
      uMap: { value: o.map || null },
      uId: { value: o.id ?? nextId() },
      uTint: { value: new T.Color(o.tint ?? 0xffffff) },
    },
  });
}
let _id = 7;
const nextId = () => {
  _id = (_id * 73 + 41) % 251;
  return (_id + 2) / 255;
}; // id 0 = "draw no outline here"
// depth-only pre-pass: hidden surfaces never reach the expensive pencil shader
const DEPTH = new T.RawShaderMaterial({
  glslVersion: T.GLSL3,
  colorWrite: false,
  vertexShader: `in vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; invariant gl_Position; void main(){ mat4 m = modelMatrix; vec4 w = m * vec4(position,1.); vec4 v = viewMatrix * w; gl_Position = projectionMatrix * v; }`,
  fragmentShader: `precision mediump float; layout(location=0) out vec4 a; layout(location=1) out vec4 b; void main(){ a = b = vec4(1.); }`,
});
const MAT = inkMat();

// ───────── batch builder: many primitives → one mesh ─────────
const _m = new T.Matrix4(),
  _q = new T.Quaternion(),
  _e = new T.Euler(),
  _v = new T.Vector3(),
  _s = new T.Vector3(),
  _c = new T.Color(),
  _n3 = new T.Matrix3();
const GC = {};
const cg = (k, f) => GC[k] || (GC[k] = f());
class Batch {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.i = [];
    this.ids = [];
    this.st = [new T.Matrix4()];
  }
  get top() {
    return this.st[this.st.length - 1];
  }
  at(x, y, z, r, fn) {
    const [rx, ry, rz] = Array.isArray(r) ? r : [0, r || 0, 0];
    const m = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
      new T.Vector3(1, 1, 1),
    );
    this.st.push(this.top.clone().multiply(m));
    fn(this);
    this.st.pop();
    return this;
  }
  geo(g, x, y, z, col, o = {}) {
    _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0));
    _m.compose(_v.set(x, y, z), _q, _s.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1));
    _m.premultiply(this.top);
    _n3.getNormalMatrix(_m);
    const P = g.attributes.position,
      N = g.attributes.normal,
      base = this.p.length / 3,
      id = o.id ?? nextId();
    _c.set(col);
    for (let k = 0; k < P.count; k++) {
      _v.fromBufferAttribute(P, k).applyMatrix4(_m);
      this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, k).applyMatrix3(_n3).normalize();
      this.n.push(_v.x, _v.y, _v.z);
      this.c.push(_c.r, _c.g, _c.b);
      this.ids.push(id);
    }
    const I = g.index;
    if (I) for (let k = 0; k < I.count; k++) this.i.push(base + I.getX(k));
    else for (let k = 0; k < P.count; k++) this.i.push(base + k);
    return this;
  }
  box(x, y, z, w, h, d, col, o = {}) {
    return this.geo(
      cg('b', () => new T.BoxGeometry(1, 1, 1)),
      x,
      y,
      z,
      col,
      { ...o, sx: w, sy: h, sz: d },
    );
  }
  cyl(x, y, z, rt, rb, h, col, o = {}) {
    const s = o.seg || 14,
      k = rb ? rt / rb : 0;
    return this.geo(
      cg(`c${k.toFixed(3)},${s}`, () => new T.CylinderGeometry(k, 1, 1, s)),
      x,
      y,
      z,
      col,
      { ...o, sx: rb || 0.0001, sy: h, sz: rb || 0.0001 },
    );
  }
  cone(x, y, z, r, h, col, o = {}) {
    return this.cyl(x, y, z, 0, r, h, col, o);
  }
  sph(x, y, z, r, col, o = {}) {
    return this.geo(
      cg('s' + (o.seg || 14), () => new T.SphereGeometry(1, o.seg || 14, ((o.seg || 14) * 0.7) | 0)),
      x,
      y,
      z,
      col,
      { ...o, sx: r * (o.sx ?? 1), sy: r * (o.sy ?? 1), sz: r * (o.sz ?? 1) },
    );
  }
  cap(x, y, z, r, h, col, o = {}) {
    return this.geo(
      cg(`cp${(h / r).toFixed(2)}`, () => new T.CapsuleGeometry(1, h / r, 4, 10)),
      x,
      y,
      z,
      col,
      { ...o, sx: r, sy: r, sz: r },
    );
  }
  tor(x, y, z, r, t, col, o = {}) {
    return this.geo(
      cg(`t${(t / r).toFixed(2)},${o.arc || 0}`, () => new T.TorusGeometry(1, t / r, 6, 22, o.arc || Math.PI * 2)),
      x,
      y,
      z,
      col,
      { ...o, sx: r, sy: r, sz: r },
    );
  }
  rod(a, b, r, col, o = {}) {
    const A = new T.Vector3(...a),
      B = new T.Vector3(...b),
      L = A.distanceTo(B),
      q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()),
      e = new T.Euler().setFromQuaternion(q);
    A.add(B).multiplyScalar(0.5);
    return this.cyl(A.x, A.y, A.z, o.rt ?? r, r, L, col, { seg: 8, ...o, rx: e.x, ry: e.y, rz: e.z });
  }
  rbox(x, y, z, w, h, d, r, col, o = {}) {
    return this.geo(
      cg(`rb${w},${h},${d},${r}`, () => roundBox(w, h, d, r)),
      x,
      y,
      z,
      col,
      o,
    );
  }
  geom() {
    const g = new T.BufferGeometry(),
      f = (a, n) => new T.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.p, 3));
    g.setAttribute('normal', f(this.n, 3));
    g.setAttribute('aCol', f(this.c, 3));
    g.setAttribute('aId', f(this.ids, 1));
    g.setIndex(
      this.p.length / 3 > 65535
        ? new T.BufferAttribute(new Uint32Array(this.i), 1)
        : new T.BufferAttribute(new Uint16Array(this.i), 1),
    );
    g.computeBoundingSphere();
    return g;
  }
  mesh(mat = MAT) {
    const m = new T.Mesh(this.geom(), mat);
    m.layers.enable(1);
    return m;
  }
}
function roundBox(w, h, d, r) {
  // rounded rectangle in XY, extruded along Z with a small bevel
  const s = new T.Shape(),
    x = -w / 2,
    y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const b = Math.min(r * 0.5, d * 0.3),
    g = new T.ExtrudeGeometry(s, {
      depth: d - 2 * b,
      bevelEnabled: true,
      bevelSize: b,
      bevelOffset: -b,
      bevelThickness: b,
      bevelSegments: 2,
      curveSegments: 4,
    });
  g.translate(0, 0, -(d - 2 * b) / 2);
  return smoothNormals(g);
}
function smoothNormals(g) {
  // weld near-parallel facets so outlines only appear at real creases
  const P = g.attributes.position,
    N = g.attributes.normal,
    M = new Map(),
    k = (i) => `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`;
  for (let i = 0; i < P.count; i++) {
    const q = k(i);
    (M.get(q) || M.set(q, []).get(q)).push(i);
  }
  const out = new Float32Array(P.count * 3),
    a = new T.Vector3(),
    b = new T.Vector3(),
    s = new T.Vector3();
  for (const l of M.values())
    for (const i of l) {
      a.fromBufferAttribute(N, i);
      s.set(0, 0, 0);
      for (const j of l) {
        b.fromBufferAttribute(N, j);
        if (a.dot(b) > 0.5) s.add(b);
      }
      s.normalize();
      out.set([s.x, s.y, s.z], i * 3);
    }
  g.setAttribute('normal', new T.BufferAttribute(out, 3));
  return g;
}
const batch = (fn, mat) => {
  const b = new Batch();
  fn(b);
  return b.mesh(mat);
};

// ───────── canvas textures ─────────
const FONT = '"Patrick Hand", "Comic Sans MS", cursive',
  LOUD = 'Bangers, Impact, sans-serif';
function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.lineCap = g.lineJoin = 'round';
  draw(g, w, h);
  const t = new T.CanvasTexture(c);
  t.anisotropy = 4;
  t.generateMipmaps = !o.live;
  t.minFilter = o.live ? T.LinearFilter : T.LinearMipmapLinearFilter;
  if (o.repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
const QUAD = new T.PlaneGeometry(1, 1);
function panel(tex, w, h, o = {}) {
  const m = new T.Mesh(QUAD, inkMat({ map: tex, side: o.side ?? T.DoubleSide, unlit: o.unlit, id: o.id }));
  m.scale.set(w, h, 1);
  return m;
}
const wob = (g, pts, close) => {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x + rnd(-1, 1), y + rnd(-1, 1)) : g.moveTo(x, y)));
  if (close) g.closePath();
};
function textTex(txt, o = {}) {
  // hand-lettered label, returns {t, a: aspect}
  const size = o.size || 90,
    font = `${size}px ${o.font || FONT}`,
    c = document.createElement('canvas').getContext('2d');
  c.font = font;
  const lines = txt.split('\n'),
    pad = o.pad ?? 26,
    lh = size * 1.06;
  const w = Math.ceil(Math.max(...lines.map((l) => c.measureText(l).width)) + pad * 2),
    h = Math.ceil(lh * lines.length + pad * 1.5);
  const t = canvasTex(w, h, (g) => {
    if (o.bg) o.bg(g, w, h);
    g.font = font;
    g.textAlign = o.align || 'center';
    g.textBaseline = 'middle';
    const x = o.align === 'left' ? pad : w / 2;
    lines.forEach((l, i) => {
      const y = pad * 0.8 + lh * (i + 0.5);
      if (o.stroke) {
        g.lineWidth = o.sw || size * 0.22;
        g.strokeStyle = o.stroke;
        g.strokeText(l, x, y);
      }
      g.fillStyle = o.fill || '#1d1b26';
      g.fillText(l, x, y);
    });
  });
  return { t, a: w / h };
}

// ───────── renderer + post ─────────
// for automated tests: set window.__TEST before loading, then drive the game by hand with step(dt) and draw(t)
const canvas = document.getElementById('view');
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: !!window.__TEST,
});
renderer.outputColorSpace = T.LinearSRGBColorSpace;
renderer.autoClear = true;
renderer.info.autoReset = false;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(74, 1, 0.04, 110);
camera.rotation.order = 'YXZ';
scene.add(camera);
const rt = new T.WebGLMultipleRenderTargets(4, 4, 2, {
  minFilter: T.LinearFilter,
  magFilter: T.LinearFilter,
  type: T.UnsignedByteType,
});
rt.texture[1].minFilter = rt.texture[1].magFilter = T.NearestFilter;
rt.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
const noiseTex = (() => {
  // tileable value noise: r fine, g mid, b broad, a grain
  const S = 256,
    D = new Uint8Array(S * S * 4),
    lay = (f, seed) => {
      const G = [];
      for (let i = 0; i < f * f; i++) G.push((((Math.sin(i * 127.1 + seed * 311.7) * 43758.5453) % 1) + 1) % 1);
      return (x, y) => {
        const u = (x / S) * f,
          v = (y / S) * f,
          i = u | 0,
          j = v | 0,
          a = u - i,
          b = v - j,
          s = a * a * (3 - 2 * a),
          t = b * b * (3 - 2 * b),
          q = (m, n) => G[(n % f) * f + (m % f)];
        return lerp(lerp(q(i, j), q(i + 1, j), s), lerp(q(i, j + 1), q(i + 1, j + 1), s), t);
      };
    };
  const a = lay(64, 1),
    b = lay(24, 2),
    c = lay(6, 3),
    d = lay(12, 4),
    e = lay(128, 5);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      D[i] = a(x, y) * 255;
      D[i + 1] = b(x, y) * 255;
      D[i + 2] = (c(x, y) * 0.7 + d(x, y) * 0.3) * 255;
      D[i + 3] = (e(x, y) * 0.6 + Math.random() * 0.4) * 255;
    }
  const t = new T.DataTexture(D, S, S, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.minFilter = t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
})();
U.uNoise.value = noiseTex;
const post = new T.RawShaderMaterial({
  glslVersion: T.GLSL3,
  depthTest: false,
  depthWrite: false,
  uniforms: {
    tC: { value: rt.texture[0] },
    tN: { value: rt.texture[1] },
    tD: { value: rt.depthTexture },
    tNoise: { value: noiseTex },
    uRes: { value: new T.Vector2() },
    uT: { value: 0 },
    uLine: { value: 1 },
    uNoir: { value: 0 },
    uNana: { value: 0 },
    uHurt: { value: 0 },
    uSlow: { value: 0 },
    uNight: { value: 0 },
    uNF: { value: new T.Vector2(camera.near, camera.far) },
  },
  vertexShader: `in vec3 position; out vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }`,
  fragmentShader: `precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D tC,tN,tD,tNoise; uniform vec2 uRes,uNF; uniform float uT,uLine,uNoir,uNana,uHurt,uSlow,uNight;
float iz(vec2 u){ return 1./uNF.x - texture(tD,u).r*(1./uNF.x-1./uNF.y); }
float edge(vec2 u, float r){
  vec2 px = r/uRes; vec2 a=vec2(px.x,0.), b=vec2(0.,px.y);
  float c=iz(u), l=iz(u-a), ri=iz(u+a), d=iz(u-b), t=iz(u+b); float z=1./c;
  float e = max(abs(l+ri-2.*c), abs(d+t-2.*c))/c; float k = smoothstep(.02,.055,e);
  vec4 n=texture(tN,u), n1=texture(tN,u-a), n2=texture(tN,u+a), n3=texture(tN,u-b), n4=texture(tN,u+b);
  vec3 N=n.xyz*2.-1.; float m=min(min(dot(N,n1.xyz*2.-1.),dot(N,n2.xyz*2.-1.)),min(dot(N,n3.xyz*2.-1.),dot(N,n4.xyz*2.-1.)));
  float far = smoothstep(26.,7.,z);
  k = max(k, smoothstep(.72,.45,m)*mix(.35,1.,far));
  vec4 w = vec4(n1.a,n2.a,n3.a,n4.a); vec4 q = step(.003,abs(w-n.a))*step(.002,w)*step(.002,n.a);
  k = max(k, max(max(q.x,q.y),max(q.z,q.w))*mix(.25,.9,far));
  return k;
}
float edge2(vec2 u, float r){
  vec2 px = r/uRes; vec4 n=texture(tN,u), n1=texture(tN,u-vec2(px.x,0.)), n2=texture(tN,u+vec2(px.x,0.)), n3=texture(tN,u-vec2(0.,px.y)), n4=texture(tN,u+vec2(0.,px.y));
  vec3 N=n.xyz*2.-1.; float m=min(min(dot(N,n1.xyz*2.-1.),dot(N,n2.xyz*2.-1.)),min(dot(N,n3.xyz*2.-1.),dot(N,n4.xyz*2.-1.)));
  vec4 w = vec4(n1.a,n2.a,n3.a,n4.a), q = step(.003,abs(w-n.a))*step(.002,w)*step(.002,n.a); return max(smoothstep(.72,.45,m), max(max(q.x,q.y),max(q.z,q.w))*.9);
}
void main(){
  vec2 asp = vec2(uRes.x/uRes.y,1.); float s = uRes.y/900.; float boil = floor(uT*6.); vec2 j = fract(vec2(boil*.618,boil*.381));
  vec2 nu = vUv*asp; vec4 w1 = texture(tNoise, nu*1.1+j), w2 = texture(tNoise, nu*2.3-j.yx+.37);
  vec2 px = s/uRes; 
  vec2 o1 = (w1.gr-.5)*4.2*px, o2 = (w2.rg-.5)*8.5*px + vec2(1.3,-.9)*px;
  float e1 = edge(vUv+o1, max(1.,1.05*s*uLine)), e2 = edge2(vUv+o2, max(1.,.8*s*uLine));
  float press = .55+.6*w1.b; float ink = clamp(max(e1*min(1.,press+.25), e2*.42*smoothstep(.35,.6,w2.b+.12)),0.,1.);
  vec4 cn = texture(tNoise,nu*.8+.11); vec2 co = (cn.gr-.5)*9.*px + vec2(2.2,-1.6)*px;        // colour printed slightly off the lines
  vec4 c = texture(tC, vUv+co); float hk = 1.-texture(tC, vUv+o1).a;
  float grain = texture(tNoise, nu*4.1+.2).a*.9+.05; float blot = cn.b;
  vec3 paper = vec3(.972,.948,.888)*(.955+.06*grain); vec3 inkc = vec3(.115,.105,.15);
  vec3 col = c.rgb; float lum = dot(col,vec3(.3,.59,.11));
  if (uNana>.001){ vec3 hue = vec3(1.,.83,.12); vec2 dp = nu*95.; dp = mat2(.8,-.6,.6,.8)*dp; float dotr = length(fract(dp)-.5); float ht = step(dotr, (1.-lum)*.75);
    vec3 pop = mix(hue, vec3(.96,.12,.42), ht); pop = mix(pop, vec3(.15,.75,.95), step(.93,lum)*step(.55,fract(uT*.12+vUv.x*1.1+vUv.y*.25))); col = mix(col, pop, uNana*.85*step(distance(nu,vec2(asp.x*.5,.5)), uNana*1.6)); }
  float pig = .80+.30*blot+.12*(grain-.5);                                        // watercolour pooling
  col = mix(paper, col*mix(1.,1.04,blot), clamp(pig,0.,1.)); col *= .965+.06*grain;
  lum = dot(col,vec3(.3,.59,.11)); col = mix(col, vec3(1.,.985,.95)*smoothstep(.04,.92,lum)*(.92+.14*grain), uNoir);
  col = mix(col, col*vec3(.62,.70,.98), uNight*.75);
  col = mix(col, vec3(dot(col,vec3(.33)))*vec3(.75,.95,1.1), uSlow*.6);
  col = mix(col, inkc, hk*.50); col = mix(col, inkc, ink*.96);
  if (uHurt+uSlow>.004) { vec2 q = abs(vUv-.5)*2.; float vg = pow(max(q.x,q.y),7.)*.55+pow(length(q)*.72,6.)*.35; float sc = texture(tNoise,nu*3.1+j).r;
  col = mix(col, vec3(.86,.13,.16), clamp(uHurt*vg*3.2*step(.42,sc+vg*.35),0.,1.));
  col = mix(col, vec3(.15,.55,.72), clamp(uSlow*vg*1.3*step(.45,sc),0.,1.));
  }
  o = vec4(col,1.);
}`,
});
const fsq = new T.Mesh(
  new T.BufferGeometry().setAttribute(
    'position',
    new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
  ),
  post,
);
fsq.frustumCulled = false;
const postScene = new T.Scene();
postScene.add(fsq);
const postCam = new T.Camera();
let resScale = 1,
  _ft = 16,
  _ftN = 0;
function resize() {
  const w = innerWidth,
    h = innerHeight,
    dpr = Math.min(devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(1);
  renderer.setSize(Math.round(w * dpr * resScale), Math.round(h * dpr * resScale), false);
  const W = renderer.domElement.width,
    H = renderer.domElement.height;
  rt.setSize(W, H);
  post.uniforms.uRes.value.set(W, H);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
let resCap = 1.01,
  gms = 0,
  gn = 0,
  gq = null,
  gf = 0,
  drop = null,
  hold = 0,
  tgt = 9.5,
  tf = 0;
const GL = renderer.getContext();
let TQ = GL.getExtension('EXT_disjoint_timer_query_webgl2');
function adaptRes(ms) {
  // aim for 60 fps by changing the internal resolution, not the drawing
  _ft = lerp(_ft, Math.min(ms, 80), 0.05);
  _ftN++;
  if (TQ) {
    // GPU time is measurable: steer towards a budget, and shrink the budget if frames are still late
    if (gn < 8 || _ftN < 40) return;
    if (hold > 0) hold--;
    if (_ft > 21 && gms < tgt * 1.15 && !hold) {
      gf = 0;
      if (tgt >= 9) tf = _ft;
      tgt -= 1.2;
      if (tgt < 5.5) {
        if (_ft > tf * 0.88) {
          tgt = 9.5;
          hold = 60;
        } else tgt = 5.5;
      }
    } else if (_ft < 17.4 && ++gf > 12) {
      gf = 0;
      tgt = Math.min(11, tgt + 0.4);
    }
    const want = clamp(resScale * Math.sqrt(tgt / gms), 0.5, 1);
    if (want < resScale * 0.94 || (want > resScale * 1.1 && _ft < 17.6)) {
      resScale = lerp(resScale, want, 0.8);
      resize();
    }
    gn = 0;
    gms = 0;
    _ftN = 0;
    return;
  }
  if (_ftN < 60) return;
  _ftN = 0;
  if (hold > 0) {
    hold--;
    return;
  }
  if (_ft > 19.5) {
    if (resScale > 0.5) {
      drop ||= { from: resScale, ft: _ft };
      resCap = resScale;
      resScale = Math.max(0.5, resScale - 0.12);
      resize();
      gf = 0;
    } else if (drop && _ft > drop.ft * 0.88) {
      resScale = drop.from;
      resize();
      drop = null;
      hold = 30;
    }
  } // lower resolution did not help: the GPU is not the bottleneck
  else {
    drop = null;
    if (_ft < 17.3 && resScale + 0.05 < resCap && ++gf > 8) {
      gf = 0;
      resScale = Math.min(1, resScale + 0.05);
      resize();
    }
  }
}
function guessRes() {
  const g = renderer.getContext(),
    px = new Uint8Array(4),
    f = () => g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px);
  let m = 1e9;
  draw(1);
  f();
  for (let i = 0; i < 12; i++) {
    const t = performance.now();
    draw(1 + i * 0.1);
    f();
    m = Math.min(m, performance.now() - t);
    if (m < 9) break;
  }
  if (m > 10) {
    resScale = clamp(Math.sqrt(10 / m), 0.55, 1);
    resize();
  }
  return m;
}
scene.matrixWorldAutoUpdate = false;
function drawScene() {
  scene.updateMatrixWorld();
  renderer.setClearColor(0xe9e4d6, 1);
  renderer.setRenderTarget(rt);
  renderer.autoClear = true;
  scene.overrideMaterial = DEPTH;
  camera.layers.set(1);
  renderer.render(scene, camera);
  renderer.autoClear = false;
  scene.overrideMaterial = null;
  camera.layers.set(0);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
}
let fr = 0;
function draw(t) {
  post.uniforms.uT.value = t;
  renderer.info.reset();
  if (gq && GL.getQueryParameter(gq, GL.QUERY_RESULT_AVAILABLE)) {
    const v = GL.getQueryParameter(gq, GL.QUERY_RESULT) / 1e6;
    if (v > 0 && v < 400) {
      gms = (gms * gn + v) / (gn + 1);
      gn++;
    }
    GL.deleteQuery(gq);
    gq = null;
  }
  const q = TQ && !gq && ++fr % 4 === 0;
  if (q) {
    gq = GL.createQuery();
    GL.beginQuery(TQ.TIME_ELAPSED_EXT, gq);
  }
  drawScene();
  renderer.render(postScene, postCam);
  if (q) GL.endQuery(TQ.TIME_ELAPSED_EXT);
}
