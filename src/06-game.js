// ───────── state ─────────
const $ = (id) => document.getElementById(id);
const DIFF = [
  { n: 'BACHELOR', d: 0.5 },
  { n: 'PhD STUDENT', d: 1 },
  { n: 'REVIEWER 2', d: 1.7 },
];
const S = {
  mode: 'title',
  hp: 100,
  score: 0,
  kos: 0,
  heads: 0,
  slips: 0,
  shots: 0,
  hits: 0,
  bill: {},
  cost: 0,
  keys: new Set(),
  w: 0,
  has: [0, 0, 0],
  ammo: [6, 0, 0],
  croq: 0,
  reload: 0,
  cool: 0,
  combo: 0,
  comboT: 0,
  best: 0,
  nana: 0,
  ext: 0,
  slow: 0,
  stop: 0,
  stopMash: 0,
  knocks: 0,
  t0: 0,
  time: 0,
  room: null,
  obj: '',
  flags: {},
  diff: 1,
  deaths: 0,
  hurt: 0,
  shake: 0,
  sens: 1,
};
const pl = {
  p: new T.Vector3(-58.6, 0, -2),
  v: new T.Vector3(),
  yaw: 0,
  pitch: 0,
  air: false,
  r: 0.3,
  bob: 0,
  kick: 0,
  tilt: 0,
  stepT: 0,
};
let ACT = WORLD.cols;
const nearCols = (R) => (ACT = WORLD.cols.filter((c) => c.room === R || R.near.includes(c.room.id)));
const keysDown = {};
let mouseDown = false;
let WT = 0;
const live = () => (S.room ? S.room.enemies.filter((e) => e.alive) : []);

// ───────── physics helpers ─────────
function ray(o, d, max, skip) {
  // → {t, c, n} nearest solid box
  let best = max,
    hit = null,
    nx = 0,
    ny = 0,
    nz = 0;
  for (const c of ACT) {
    if (!c.on || c.pass || (skip && skip(c))) continue;
    let t0 = 0,
      t1 = best,
      ax = -1,
      sg = 0,
      ok = true;
    for (let a = 0; a < 3; a++) {
      const oo = a === 0 ? o.x : a === 1 ? o.y : o.z,
        dd = a === 0 ? d.x : a === 1 ? d.y : d.z,
        lo = a === 0 ? c.x0 : a === 1 ? c.y0 : c.z0,
        hi = a === 0 ? c.x1 : a === 1 ? c.y1 : c.z1;
      if (Math.abs(dd) < 1e-7) {
        if (oo < lo || oo > hi) {
          ok = false;
          break;
        }
        continue;
      }
      let u = (lo - oo) / dd,
        v = (hi - oo) / dd,
        s = -1;
      if (u > v) {
        const q = u;
        u = v;
        v = q;
        s = 1;
      }
      if (u > t0) {
        t0 = u;
        ax = a;
        sg = s;
      }
      if (v < t1) t1 = v;
      if (t0 > t1) {
        ok = false;
        break;
      }
    }
    if (ok && ax >= 0 && t0 < best) {
      best = t0;
      hit = c;
      nx = ax === 0 ? sg : 0;
      ny = ax === 1 ? sg : 0;
      nz = ax === 2 ? sg : 0;
    }
  }
  if (d.y < -1e-5) {
    const t = -o.y / d.y;
    if (t > 0 && t < best) {
      best = t;
      hit = { floor: 1 };
      nx = nz = 0;
      ny = 1;
    }
  }
  return hit
    ? {
        t: best,
        c: hit,
        n: new T.Vector3(nx, ny, nz),
        p: new T.Vector3(o.x + d.x * best, o.y + d.y * best, o.z + d.z * best),
      }
    : null;
}
const seeThrough = (c) => c.see;
const _ld = new T.Vector3();
function los(a, b) {
  _ld.subVectors(b, a);
  const L = _ld.length();
  _ld.divideScalar(L);
  const h = ray(a, _ld, L - 0.1, seeThrough);
  return !h || !!h.c.floor;
}
function pushOut(p, r, y0, y1) {
  let hit = false;
  for (const c of ACT) {
    if (!c.on || c.y0 > y1 || c.y1 < y0) continue;
    const qx = clamp(p.x, c.x0, c.x1),
      qz = clamp(p.z, c.z0, c.z1),
      dx = p.x - qx,
      dz = p.z - qz,
      d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    hit = true;
    if (d2 > 1e-9) {
      const d = Math.sqrt(d2),
        k = (r - d) / d;
      p.x += dx * k;
      p.z += dz * k;
    } else {
      const a = p.x - c.x0,
        b = c.x1 - p.x,
        e = p.z - c.z0,
        f = c.z1 - p.z,
        m = Math.min(a, b, e, f);
      if (m === a) p.x = c.x0 - r;
      else if (m === b) p.x = c.x1 + r;
      else if (m === e) p.z = c.z0 - r;
      else p.z = c.z1 + r;
    }
  }
  return hit;
}

// ───────── particles, splats, comic words ─────────
const NP = 420,
  NB = 260,
  ND = 170,
  _dm = new T.Object3D();
let boxP, blobP, splats;
const pb = [],
  pq = [];
let pbi = 0,
  pqi = 0,
  dci = 0;
function initFx() {
  const mk = (g, n) => {
    const b = new Batch();
    g(b);
    const geo = b.geom();
    const m = new T.InstancedMesh(geo, inkMat({ inst: 1, side: T.DoubleSide }), n);
    m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
    m.frustumCulled = false;
    _dm.scale.setScalar(0);
    _dm.updateMatrix();
    for (let i = 0; i < n; i++) m.setMatrixAt(i, _dm.matrix);
    scene.add(m);
    return m;
  };
  boxP = mk((b) => b.box(0, 0, 0, 1, 1, 1, 0xffffff), NP);
  blobP = mk((b) => b.sph(0, 0, 0, 1, 0xffffff, { seg: 7 }), NB);
  for (let i = 0; i < NP; i++) pb.push({ l: 0 });
  for (let i = 0; i < NB; i++) pq.push({ l: 0 });
  splats = new T.InstancedMesh(QUAD, inkMat({ inst: 1, map: TX.splat, id: 0, side: T.DoubleSide }), ND);
  splats.instanceColor = new T.InstancedBufferAttribute(new Float32Array(ND * 3).fill(1), 3);
  splats.frustumCulled = false;
  _dm.scale.setScalar(0);
  _dm.updateMatrix();
  for (let i = 0; i < ND; i++) splats.setMatrixAt(i, _dm.matrix);
  scene.add(splats);
}
const _col = new T.Color();
function part(blob, p, v, s, col, life, o = {}) {
  const A = blob ? pq : pb,
    M = blob ? blobP : boxP,
    i = blob ? (pqi = (pqi + 1) % NB) : (pbi = (pbi + 1) % NP);
  A[i] = {
    l: life,
    L: life,
    p: p.clone(),
    v: v.clone(),
    s: Array.isArray(s) ? s : [s, s, s],
    r: new T.Euler(rnd(6), rnd(6), rnd(6)),
    w: o.spin ?? rnd(-9, 9),
    g: o.g ?? 9,
    drag: o.drag || 0,
    q: o.q,
    stick: o.stick,
  };
  _col.set(col);
  M.instanceColor.setXYZ(i, _col.r, _col.g, _col.b);
  M.instanceColor.needsUpdate = true;
}
function updParts(dt) {
  for (const [A, M] of [
    [pb, boxP],
    [pq, blobP],
  ]) {
    for (let i = 0; i < A.length; i++) {
      const a = A[i];
      if (!a || a.l <= 0) continue;
      a.l -= dt;
      if (a.l <= 0) _dm.scale.setScalar(0);
      else {
        a.v.y -= a.g * dt;
        if (a.drag) a.v.multiplyScalar(Math.exp(-a.drag * dt));
        a.p.addScaledVector(a.v, dt);
        if (a.p.y < a.s[1] * 0.5 + 0.01 && a.v.y < 0) {
          a.p.y = a.s[1] * 0.5 + 0.01;
          a.v.y *= -0.3;
          a.v.x *= 0.6;
          a.v.z *= 0.6;
          a.w *= 0.4;
        }
        const k = Math.min(1, (a.l / a.L) * 3.5);
        _dm.position.copy(a.p);
        if (a.q) _dm.quaternion.copy(a.q);
        else {
          a.r.x += a.w * dt;
          a.r.y += a.w * 0.7 * dt;
          _dm.rotation.copy(a.r);
        }
        _dm.scale.set(a.s[0] * k, a.s[1] * k, a.s[2] * (a.q ? 1 : k));
      }
      _dm.updateMatrix();
      M.setMatrixAt(i, _dm.matrix);
    }
    M.instanceMatrix.needsUpdate = true;
  }
}
const V = (x, y, z) => new T.Vector3(x, y, z),
  rv = (s) => V(rnd(-s, s), rnd(-s, s), rnd(-s, s));
function splash(p, col, n = 10, sp = 3.4, s = 0.05) {
  for (let i = 0; i < n; i++) part(1, p, rv(sp).add(V(0, 1.6, 0)), rnd(s * 0.5, s * 1.5), col, rnd(0.4, 0.9));
}
function shards(p, cols, n, sp, s) {
  for (let i = 0; i < n; i++)
    part(
      0,
      V(p.x + rnd(-0.3, 0.3), p.y + rnd(-0.4, 0.4), p.z + rnd(-0.3, 0.3)),
      rv(sp).add(V(0, 1.5, 0)),
      [rnd(s * 0.4, s), rnd(s * 0.4, s), s * 0.12],
      pick(cols),
      rnd(0.7, 1.7),
    );
}
function decal(p, n, col, s) {
  const i = (dci = (dci + 1) % ND);
  _dm.position.copy(p).addScaledVector(n, 0.006 + (i % 9) * 0.0012);
  _dm.up.set(0, 1, 0);
  if (Math.abs(n.y) > 0.9) _dm.up.set(1, 0, 0);
  _dm.lookAt(_dm.position.x + n.x, _dm.position.y + n.y, _dm.position.z + n.z);
  _dm.up.set(0, 1, 0);
  _dm.rotateZ(rnd(6.28));
  _dm.scale.setScalar(s);
  _dm.updateMatrix();
  splats.setMatrixAt(i, _dm.matrix);
  splats.instanceMatrix.needsUpdate = true;
  _col.set(col);
  splats.instanceColor.setXYZ(i, _col.r, _col.g, _col.b);
  splats.instanceColor.needsUpdate = true;
}
const pops = [],
  popCache = {};
function pop(txt, p, o = {}) {
  const k = txt + (o.col || '');
  const x = (popCache[k] ||= textTex(txt, {
    font: LOUD,
    size: 110,
    fill: o.col || '#ffcf33',
    stroke: INKC,
    sw: 26,
    pad: 34,
  }));
  const m = panel(x.t, 1, 1, { unlit: 1, id: 0 });
  m.position.copy(p);
  scene.add(m);
  pops.push({ m, t: 0, L: o.l || 0.85, h: o.h || 0.34, a: x.a, vy: o.vy ?? 0.7, r: rnd(-0.2, 0.2) });
  if (pops.length > 22) {
    const q = pops.shift();
    scene.remove(q.m);
    q.m.material.dispose();
  }
}
function bubbleTex(t) {
  const words = t.split(' '),
    L = [''];
  for (const w of words) {
    if ((L[L.length - 1] + ' ' + w).length > 18) L.push(w);
    else L[L.length - 1] = (L[L.length - 1] + ' ' + w).trim();
  }
  return textTex(L.join('\n') + '\n ', {
    size: 54,
    pad: 34,
    bg: (g, w, h) => {
      g.fillStyle = '#fffdf6';
      g.strokeStyle = INKC;
      g.lineWidth = 7;
      const b = h - 52;
      g.beginPath();
      g.roundRect(6, 6, w - 12, b - 8, 40);
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(w * 0.42, b - 6);
      g.lineTo(w * 0.47, h - 8);
      g.lineTo(w * 0.58, b - 6);
      g.fill();
      g.beginPath();
      g.moveTo(w * 0.42, b - 3);
      g.lineTo(w * 0.47, h - 8);
      g.lineTo(w * 0.58, b - 3);
      g.stroke();
    },
  });
}
const bubs = {};
function bubble(e, t) {
  if (e.bub) {
    scene.remove(e.bub.m);
    e.bub = null;
  }
  const x = (bubs[t] ||= bubbleTex(t));
  const lines = Math.max(2, Math.round((1 / x.a) * 4));
  const h = 0.17 * Math.min(5, lines + 1),
    m = panel(x.t, h * x.a, h, { unlit: 1 });
  scene.add(m);
  e.bub = { m, t: 2.1, h };
}
function updPops(dt) {
  for (let i = pops.length; i--; ) {
    const q = pops[i];
    q.t += dt;
    if (q.t > q.L) {
      scene.remove(q.m);
      q.m.material.dispose();
      pops.splice(i, 1);
      continue;
    }
    const k = q.t < 0.1 ? (q.t / 0.1) * 1.3 : q.t < 0.18 ? 1.3 - ((q.t - 0.1) / 0.08) * 0.3 : 1,
      d = clamp(q.m.position.distanceTo(camera.position) * 0.28, 0.42, 2.6),
      h = q.h * k * d;
    q.m.scale.set(h * q.a, h, 1);
    q.m.position.y += q.vy * dt;
    q.m.quaternion.copy(camera.quaternion);
    q.m.rotateZ(q.r);
  }
}

// ───────── breaking things (all invoiced) ─────────
const p0 = (b) => {
  const d = V(pl.p.x - b.pos.x, 0, pl.p.z - b.pos.z).normalize();
  return { x: b.pos.x + d.x * 0.3, z: b.pos.z + d.z * 0.3 };
};
const QUIPS = [
  [5000, 'That was five thousand euros of institute property, agent. I asked for DISCREET.'],
  [15000, 'Fifteen thousand! Have you considered using the doors?'],
  [30000, 'Thirty thousand euros. You are now officially more expensive than a robot arm.'],
  [60000, 'Sixty thousand. I am going to have to write another novel to pay for this.'],
];
function bill(name, price) {
  const b = (S.bill[name] ||= { n: 0, p: price });
  b.n++;
  const c = S.cost;
  S.cost += price;
  for (const [v, t] of QUIPS) if (c < v && S.cost >= v) radio(t);
  hud();
}
function breakIt(b, dir, quiet) {
  if (b.tough) {
    if (!quiet && !(b.say > WT)) {
      b.say = WT + 1.2;
      SFX.tennis();
      pop('BANANA-PROOF!', V(p0(b).x, 1.6, p0(b).z), { col: '#bfe8ee', h: 0.3 });
    }
    return;
  }
  if (b.dead) return;
  b.dead = true;
  b.c.on = false;
  b.mesh.visible = false;
  const p = b.pos;
  if (b.kind === 'glass') {
    SFX.glass();
    for (let i = 0; i < 26; i++) {
      const u = rnd(-b.w / 2, b.w / 2),
        q = V(p.x + (b.ax === 'x' ? u : 0), rnd(0.2, b.h), p.z + (b.ax === 'z' ? u : 0));
      part(
        0,
        q,
        rv(1.2).addScaledVector(dir || V(0, 0, 0), rnd(1, 4)),
        [rnd(0.06, 0.22), rnd(0.06, 0.2), 0.008],
        pick([0xe4f3f2, 0xc5e0e2, 0xffffff]),
        rnd(0.9, 2),
      );
    }
    if (!quiet) pop('CRASH!', V(p.x, 1.7, p.z), { col: '#bfe8ee' });
  } else if (b.kind === 'tech') {
    SFX.crash();
    shards(p, [0x3f3d49, 0x9ed0d6, 0x6d6b76], 16, 3, 0.16);
    for (let i = 0; i < 10; i++) part(0, p, rv(4), [0.015, 0.015, 0.09], 0xffe27a, rnd(0.2, 0.5));
    pop('BZZT!', p, { col: '#8fe0f5' });
  } else if (b.kind === 'plant') {
    SFX.crash();
    shards(p, [0xc9704c, 0x6b4a35], 9, 2.4, 0.12);
    shards(p, [0x5f9447, 0x7db05a], 14, 2.6, 0.12);
  } else {
    SFX.crash();
    shards(p, b.kind === 'gift' ? [RED, 0x3f7a4a, YEL, 0xffffff] : [0xcfa36d, 0xfdfbf4, 0xe9d3a6], 18, 3, 0.2);
  }
  bill(b.name, b.price);
  if (b.drop) dropItem(p.x, p.z, pick(['coffee', 'paper', 'croq', 'bunch']));
  for (const o of WORLD.breaks)
    if (
      !o.dead &&
      o !== b &&
      o.kind !== 'glass' &&
      Math.abs(o.pos.x - p.x) < 0.4 &&
      Math.abs(o.pos.z - p.z) < 0.4 &&
      o.pos.y > p.y + 0.2
    )
      setTimeout(() => breakIt(o, dir, 1), 140);
}

// ───────── weapons ─────────
const WEAPONS = [
  { n: 'THE BANANA', sub: 'standard issue, ripe', mag: 6, cd: 0.17, dmg: 1, ic: '🍌' },
  { n: 'REVIEWER #2', sub: 'fires rejection letters', cd: 0.78, dmg: 0.62, ic: '📄' },
  { n: 'BUNCH-O-MATIC', sub: 'potassium at scale', cd: 0.068, dmg: 0.55, ic: '🍌🍌' },
];
const VM = { g: new T.Group(), arms: [], sw: 0, rec: 0, spin: 0 };
function initVM() {
  camera.add(VM.g);
  VM.g.position.set(0.2, -0.2, -0.36);
  VM.g.scale.setScalar(0.62);
  const hand = (b, x, y, z) => {
    b.rod([x + 0.1, y - 0.3, z + 0.62], [x, y - 0.05, z + 0.07], 0.062, 0xfdfaf2, { rt: 0.05, seg: 12 });
    b.cyl(x + 0.022, y - 0.115, z + 0.205, 0.057, 0.06, 0.04, 0xcfcbd3, { rx: 1.12, seg: 12 });
    b.sph(x, y - 0.02, z + 0.02, 0.055, 0x2c2a35, { sy: 1.1 });
    for (let i = 0; i < 4; i++)
      b.cap(x - 0.012, y + 0.035 - i * 0.027, z - 0.03 + i * 0.006, 0.0155, 0.05, 0x34323e, { rz: 1.45, ry: 0.3 });
    b.cap(x - 0.035, y + 0.045, z + 0.0, 0.016, 0.05, 0x34323e, { rx: 1.1, rz: 0.3 });
  };
  const g0 = new T.Group();
  VM.nana = batch((b) => addBanana(b, 0, 0, 0, 1.15, { ry: Math.PI / 2, rx: 0 }));
  VM.nana.position.set(0, 0.068, -0.065);
  VM.nana.rotation.x = -0.42;
  g0.add(
    VM.nana,
    batch((b) => hand(b, 0, 0, 0)),
  );
  const g1 = new T.Group();
  g1.add(
    batch((b) => {
      for (const s of [-1, 1]) {
        b.cyl(s * 0.036, 0.06, -0.2, 0.034, 0.034, 0.62, 0xfdfbf4, { rx: Math.PI / 2, seg: 12 });
        b.cyl(s * 0.036, 0.06, -0.512, 0.024, 0.024, 0.01, INK, { rx: Math.PI / 2, seg: 12 });
      }
      b.cyl(0, 0.06, -0.3, 0.073, 0.073, 0.05, RED, { rx: Math.PI / 2, sx: 1 });
      b.cyl(0, 0.06, -0.02, 0.073, 0.073, 0.03, RED, { rx: Math.PI / 2 });
      b.box(0, 0.1, -0.12, 0.03, 0.03, 0.12, DGREY);
      hand(b, 0, 0, 0);
    }),
  );
  const lab = textTex('REJECT', { font: LOUD, size: 80, fill: '#c2392f' });
  const lp = panel(lab.t, 0.16, 0.16 / lab.a, { id: 0 });
  lp.position.set(-0.073, 0.065, -0.17);
  lp.rotation.y = -Math.PI / 2;
  g1.add(lp);
  const g2 = new T.Group();
  VM.rot = batch((b) => {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.283;
      addBanana(b, Math.cos(a) * 0.062, Math.sin(a) * 0.062, -0.14, 1.35, { ry: Math.PI / 2, rz: 0, rx: 0 });
    }
    b.cyl(0, 0, -0.02, 0.085, 0.085, 0.07, DGREY, { rx: Math.PI / 2 });
  });
  VM.rot.position.set(0, 0.085, -0.04);
  g2.add(
    VM.rot,
    batch((b) => {
      hand(b, 0, 0, 0);
      b.cyl(0, 0.045, -0.005, 0.03, 0.04, 0.1, 0x55535e, { rx: 1.2, seg: 10 });
    }),
  );
  VM.arms = [g0, g1, g2];
  VM.arms.forEach((g, i) => {
    g.visible = i === 0;
    VM.g.add(g);
  });
  VM.g.visible = false;
}
function selectW(i) {
  if (!S.has[i] || i === S.w) return;
  S.w = i;
  VM.sw = 1;
  S.reload = 0;
  VM.arms.forEach((g, k) => (g.visible = k === i));
  SFX.throw();
  hud();
}
const peels = [],
  shotsE = [],
  nades = [],
  rings = [];
const fwd = () => V(-Math.sin(pl.yaw) * Math.cos(pl.pitch), Math.sin(pl.pitch), -Math.cos(pl.yaw) * Math.cos(pl.pitch));
const eye = () => V(pl.p.x, pl.p.y + 1.6, pl.p.z);
function reload() {
  if (S.w !== 0 || S.reload > 0 || S.ammo[0] >= 6 || !S.has[0]) return;
  S.reload = S.nana > 0 ? 0.25 : 0.82;
  SFX.reload();
  const d = fwd(),
    p = eye().addScaledVector(d, 0.5);
  throwPeel(p, V(d.x * 3.4, 1.5, d.z * 3.4));
}
let peelProto;
function throwPeel(p, v) {
  peelProto ||= batch((b) => {
    const id = nextId();
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.3;
      b.rod([0, 0.06, 0], [Math.sin(a) * 0.1, 0.05, Math.cos(a) * 0.1], 0.022, YEL, { rt: 0.03, seg: 6, id });
      b.rod([Math.sin(a) * 0.1, 0.05, Math.cos(a) * 0.1], [Math.sin(a) * 0.2, 0.012, Math.cos(a) * 0.2], 0.03, YEL, {
        rt: 0.008,
        seg: 6,
        id,
      });
    }
    b.cyl(0, 0.085, 0, 0.012, 0.016, 0.05, 0x7a6a25, { seg: 6 });
  }).geometry;
  const m = new T.Mesh(peelProto, MAT);
  m.position.copy(p);
  scene.add(m);
  peels.push({ m, v, on: false, t: 0 });
  if (peels.length > 26) scene.remove(peels.shift().m);
}
function fire() {
  if (!S.has[S.w] || S.cool > 0 || S.reload > 0 || S.stop > 0) return;
  const W = WEAPONS[S.w],
    nana = S.nana > 0;
  if (S.ammo[S.w] <= 0 && !nana) {
    if (S.w === 0) reload();
    else {
      SFX.empty();
      S.cool = 0.25;
      selectW(0);
    }
    return;
  }
  if (!nana) S.ammo[S.w]--;
  S.cool = W.cd * (nana ? 0.6 : 1);
  S.shots++;
  VM.rec = 1;
  pl.kick += [0.012, 0.05, 0.007][S.w];
  S.shake = Math.max(S.shake, [0.05, 0.28, 0.06][S.w]);
  [SFX.shoot, SFX.shotgun, SFX.smg][S.w]();
  U.uPL.value[1].set(pl.p.x + fwd().x, 1.5, pl.p.z + fwd().z, 4);
  VM.flash = 0.05;
  const n = S.w === 1 ? 9 : 1,
    sp = [0.006, 0.075, 0.032][S.w];
  const right = V(Math.cos(pl.yaw), 0, -Math.sin(pl.yaw));
  const mz = eye()
    .addScaledVector(right, 0.13)
    .addScaledVector(fwd(), 0.5)
    .add(V(0, -0.1, 0));
  let any = false;
  for (let i = 0; i < n; i++) {
    const d = fwd().add(rv(sp)).normalize();
    if (shootRay(eye(), d, W.dmg * (nana ? 1.6 : 1), mz, S.w)) any = true;
  }
  if (any) {
    S.hits++;
    crossHit();
  }
  if (S.w === 1)
    for (let i = 0; i < 7; i++)
      part(0, mz, fwd().multiplyScalar(rnd(2, 5)).add(rv(1.5)), [0.13, 0.18, 0.004], 0xfdfbf4, rnd(0.7, 1.4), {
        g: 2.5,
        drag: 1.6,
      });
  noise();
  if (S.w === 0 && S.ammo[0] === 0 && !nana) setTimeout(() => S.mode === 'play' && reload(), 130);
  hud();
}
function tracer(a, b, col, w) {
  const d = b.clone().sub(a),
    L = d.length();
  const q = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), d.clone().normalize());
  part(0, a.clone().add(b).multiplyScalar(0.5), V(0, 0, 0), [w, w, L * 0.8], col, 0.07, { g: 0, q });
}
function hitSph(o, d, c, r) {
  const x = c.x - o.x,
    y = c.y - o.y,
    z = c.z - o.z,
    b = x * d.x + y * d.y + z * d.z;
  if (b < 0) return -1;
  const q = x * x + y * y + z * z - b * b;
  if (q > r * r) return -1;
  return b - Math.sqrt(r * r - q);
}
function shootRay(o, d, dmg, mz, w) {
  const h = ray(o, d, 60);
  let t = h ? h.t : 60,
    tgt = null,
    part_ = 0;
  for (const R of [S.room, ...S.room.near.map((k) => ROOMS[k])])
    for (const e of R.enemies) {
      if (!e.alive) continue;
      for (const [y, r, k] of [
        [e.headY, 0.2, 2],
        [1.22, 0.27, 1],
        [0.85, 0.24, 1],
        [0.42, 0.2, 1],
      ]) {
        const u = hitSph(o, d, V(e.x, e.y + y - e.duck, e.z), r);
        if (u > 0 && u < t) {
          t = u;
          tgt = e;
          part_ = k;
        }
      }
    }
  const bh = BOSS.hit && BOSS.hit(o, d, t);
  if (bh) {
    t = bh.t;
    tgt = null;
  }
  const p = o.clone().addScaledVector(d, t);
  tracer(mz, p, w === 1 ? 0xfdfbf4 : YEL, w === 1 ? 0.012 : 0.022);
  if (bh) {
    BOSS.damage(bh, dmg, p);
    return true;
  }
  if (tgt) {
    tgt.hurt(dmg * (part_ === 2 ? 3 : 1) * (w === 1 ? clamp(1.5 - t * 0.07, 0.35, 1.4) : 1), d, part_ === 2, p);
    return !tgt.L.racket;
  }
  if (h) {
    if (h.c.npc) {
      const r = h.c.npc;
      if (!(r.ow > WT)) {
        r.ow = WT + 1.6;
        r.talk = 0.5;
        SFX.blip(1.6);
        pop(
          pick(['OW.', 'TICKET FILED.', 'RUDE.', 'I AM ON YOUR SIDE', 'NOT IN MY WARRANTY']),
          V(r.root.position.x, r.h + 0.1, r.root.position.z),
          { col: '#ffffff', h: 0.22, l: 1.2 },
        );
      }
      splash(p, YEL, 3);
    } else if (h.c.brk) {
      const b = h.c.brk;
      b.hp -= 1;
      if (b.hp <= 0) breakIt(b, d);
      if (b.kind === 'glass' && !b.tough && w !== 2) shootRay(p.clone().addScaledVector(d, 0.15), d, dmg * 0.8, p, w);
    } else if (t < 59) {
      splash(p, YEL, 4, 2);
      decal(p, h.n, w === 1 ? 0xfdfbf4 : pick([0xffcf33, 0xffdb62, 0xf7c21d]), rnd(0.16, 0.34) * (w === 1 ? 0.7 : 1));
    }
  }
  return false;
}
function throwCroq() {
  if ((S.croq <= 0 && S.nana <= 0) || S.cool > 0) return;
  if (S.nana <= 0) S.croq--;
  S.cool = 0.35;
  SFX.throw();
  const d = fwd(),
    m = batch((b) => b.cap(0, 0, 0, 0.055, 0.11, 0xd89a45));
  m.position.copy(eye()).addScaledVector(d, 0.4);
  scene.add(m);
  nades.push({ m, v: d.multiplyScalar(11).add(V(0, 2.8, 0)), t: 1.25 });
  VM.rec = 0.7;
  hud();
}
function boom(p, r, dmg, word) {
  SFX.boom();
  S.shake = Math.max(S.shake, clamp(1.1 - p.distanceTo(pl.p) * 0.07, 0.1, 1));
  pop(word || pick(['BÉCHAMEL!', 'KA-CROQUETA!', 'CRUNCH!', 'GOLDEN BROWN!']), p.clone().add(V(0, 0.8, 0)), {
    h: 0.6,
    l: 1.1,
    col: '#ffb347',
  });
  splash(p, 0xfbe9b8, 26, 7, 0.1);
  splash(p, 0xd89a45, 16, 6, 0.07);
  decal(V(p.x, 0, p.z), V(0, 1, 0), 0xfbe9b8, 2.2);
  U.uPL.value[2].set(p.x, p.y + 0.5, p.z, 8);
  VM.boom = 0.22;
  for (const R of Object.values(ROOMS))
    for (const e of R.enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.x - p.x, e.z - p.z);
      if (d < r)
        e.hurt(
          dmg * (1.2 - d / r),
          V((e.x - p.x) / (d + 0.1), 0.7, (e.z - p.z) / (d + 0.1)),
          false,
          V(e.x, 1, e.z),
          2.2,
        );
    }
  for (const b of WORLD.breaks)
    if (!b.dead && b.pos.distanceTo(p) < r * 0.85) breakIt(b, b.pos.clone().sub(p).normalize(), 1);
  if (BOSS.boom) BOSS.boom(p, r, dmg);
}

// ───────── enemies ─────────
const SHOUT = {
  guard: [
    "Hey! You're not on the list!",
    'Badge? BADGE?!',
    'This is a banana-free zone!',
    'Dr. Mini said no visitors!',
  ],
  kungfu: ['HIII-YAAA!', 'I did a postdoc in KUNG FU!', 'Where is your red button?'],
  red: ['Do I regret it? TOTALLY!', 'We made a monster!'],
  hoodie: ['It has been alive TEN YEARS!', 'Like Christmas!'],
  purple: ['TIAGo is NOT going to work!', 'I have a demo tomorrow!'],
  green: ["I don't know... anything!", 'Who are we fighting?'],
  mic: ['Do you know who Agustín is?!', 'Who would win in a fight?!', 'One quick question!'],
  cardigan: ['No comments!', 'I prefer not to speak!', "I don't know these people!"],
  tennis: ['New balls, please.', 'I never had a fight against a TIAGo Pro...'],
};
const DYING = [
  'My thesis!',
  'Ctrl+S... Ctrl+S...',
  'Reviewer 2 was right...',
  'It worked in simulation!',
  'Tell my supervisor... to reply...',
  'So... much... potassium',
  'Extend... the deadline...',
  'I was only the interviewer!',
  'Put me in the acknowledgements',
];
const KOW = [
  'SPLAT!',
  'PEELED!',
  'DESK REJECT!',
  'BANANA SPLIT!',
  'TERMINATED!',
  'MAJOR REVISION!',
  'POTASSIUM!',
  'NOT NOVEL!',
  'K.O.!',
];
class Enemy {
  constructor(room, [look, x, z, yaw, st]) {
    const L = LOOKS[look];
    Object.assign(this, {
      room,
      look,
      L,
      x,
      z,
      y: 0,
      sx: x,
      sz: z,
      yaw: yaw || 0,
      st: st || 'idle',
      alive: true,
      state: 'idle',
      t: rnd(1),
      cd: rnd(0.6, 1.6),
      hp: 3,
      max: 3,
      sp: 2.5,
      vx: 0,
      vz: 0,
      strafe: pick([-1, 1]),
      headY: 1.72,
      duck: 0,
      dodge: 0,
      stun: 0,
      act: 0,
    });
    if (look === 'kungfu') Object.assign(this, { hp: 4, sp: 4.7 });
    if (look === 'mic') Object.assign(this, { hp: 3.5, sp: 3.7 });
    if (look === 'hoodie') Object.assign(this, { hp: 6, sp: 1.9 });
    if (look === 'purple') this.fast = 1;
    if (look === 'green') this.sp = 3.4;
    if (L.racket) Object.assign(this, { hp: 99, sp: 3.2 });
    this.melee = look === 'kungfu' || look === 'mic';
    this.p = new Person(look);
    this.g = new T.Group();
    this.p.root.position.y = -0.95;
    this.g.add(this.p.root);
    this.g.rotation.order = 'YXZ';
    room.dyn.add(this.g);
    this.sh = room.shadow(x, z, 0.9);
    this.place();
  }
  place() {
    this.g.position.set(this.x, this.y + 0.95, this.z);
    this.g.rotation.y = this.yaw;
    this.sh.position.set(this.x, 0.012, this.z);
  }
  alert(q) {
    if (this.state !== 'idle' || !this.alive) return;
    this.state = 'fight';
    this.react = q ? rnd(0.1, 0.5) : 0.3;
    if (Math.random() < 0.75) bubble(this, pick(SHOUT[this.look.startsWith('guard') ? 'guard' : this.look]));
    SFX.duck();
    for (const e of this.room.enemies)
      if (e !== this && e.alive && e.state === 'idle') setTimeout(() => e.alive && e.alert(1), rnd(150, 900));
  }
  hurt(d, dir, head, p, force = 1) {
    if (!this.alive) return;
    this.alert(1);
    if (this.L.racket) {
      this.act = 0.35;
      SFX.tennis();
      if (this.say !== (S.kos | 0)) {
        this.say = S.kos | 0;
        pop(pick(['RETURNED!', '15-LOVE', 'ACE!', '7 - 1']), V(this.x, 2.2, this.z), { col: '#cfe86a' });
      }
      if (Math.random() < 0.5) this.serve();
      return;
    }
    this.hp -= d;
    this.flash = 0.07;
    if (head) {
      SFX.head();
      if (this.hp <= 0) S.heads++;
    } else SFX.hit();
    splash(p, YEL, head ? 12 : 7);
    this.stun = Math.max(this.stun, 0.14);
    if (this.hp <= 0) this.ko(dir, force * (head ? 1.35 : 1), head ? 'BRAIN FREEZE!' : null);
  }
  ko(dir, f, word) {
    this.alive = false;
    S.kos++;
    S.comboT = 3.6;
    S.combo++;
    S.best = Math.max(S.best, S.combo);
    S.score += 10 * S.combo * (word ? 2 : 1);
    S.ext = Math.min(100, S.ext + 13);
    SFX.ko();
    pop(word || pick(KOW), V(this.x, 1.45, this.z), {
      h: 0.46,
      col: word ? '#ff8f6b' : pick(['#ffcf33', '#ff8f6b', '#8fe0f5', '#b8e986']),
    });
    if (Math.random() < 0.6) bubble(this, pick(DYING));
    splash(V(this.x, 1.2, this.z), YEL, 16, 5, 0.07);
    const h = V(dir.x, 0, dir.z).normalize();
    this.vel = V(h.x * 5.2 * f, 3.6 + rnd(1.6) * f, h.z * 5.2 * f);
    this.spin = -rnd(7, 12) * f;
    this.yawT = Math.atan2(-h.x, -h.z);
    this.g.rotation.y = this.yawT;
    this.rest = 0;
    this.sh.visible = false;
    const A = () => rnd(-1.8, 1.8);
    this.p.k = 14;
    this.p.set({
      aL: [A(), 0, 1 + rnd(1.2)],
      aR: [A(), 0, -1 - rnd(1.2)],
      fL: [-rnd(1.6), 0, 0],
      fR: [-rnd(1.6), 0, 0],
      lL: [A() * 0.7, 0, 0.4],
      lR: [A() * 0.7, 0, -0.4],
      sL: [rnd(1.6), 0, 0],
      sR: [rnd(1.6), 0, 0],
      head: [0.4, rnd(-0.6, 0.6), 0],
    });
    if (Math.random() < 0.28 || (S.hp < 35 && Math.random() < 0.5))
      dropItem(this.x, this.z, S.hp < 60 ? 'coffee' : pick(['coffee', 'paper', 'croq', S.has[2] ? 'bunch' : 'paper']));
    if (S.combo >= 5 && S.nana <= 0) {
      S.nana = 10;
      SFX.power();
      banner('BANANARCHY!', 'infinite bananas · 10 seconds · no supervision');
    }
    if (S.nana > 0)
      for (let i = 0; i < 22; i++)
        part(
          0,
          V(this.x, 1.2, this.z),
          rv(5).add(V(0, 3, 0)),
          [0.08, 0.05, 0.006],
          pick([RED, YEL, TEAL, 0xff5fa2, 0x6f9a66]),
          rnd(1, 2.2),
          { g: 4, drag: 1 },
        );
    const R = this.room;
    if (!R.enemies.some((e) => e.alive && !e.L.racket)) setTimeout(() => cleared(R), 700);
    hud();
  }
  serve() {
    const a = V(this.x, 1.4, this.z),
      d = eye().sub(a).normalize();
    eShot(a, d.multiplyScalar(12).add(rv(0.5)), 'ball', 7);
  }
  update(dt) {
    const p = this.p;
    if (this.flash > 0) {
      this.flash -= dt;
      p.mat.uniforms.uFlash.value = this.flash > 0 ? 0.85 : 0;
    }
    if (this.bub) {
      this.bub.t -= dt;
      if (this.bub.t <= 0) {
        scene.remove(this.bub.m);
        this.bub.m.material.dispose();
        this.bub = null;
      } else {
        const m = this.bub.m;
        m.position.set(
          this.g.position.x,
          Math.min(S.room.h - 0.35, this.alive ? 2.2 + this.bub.h * 0.4 : this.g.position.y + 0.9),
          this.g.position.z,
        );
        m.quaternion.copy(camera.quaternion);
      }
    }
    if (!this.alive) return this.fly(dt);
    const dx = pl.p.x - this.x,
      dz = pl.p.z - this.z,
      D = Math.hypot(dx, dz),
      a = V(this.x, 1.6, this.z);
    if ((this.lt = (this.lt || rnd(0.1)) - dt) < 0) {
      this.lt = 0.1;
      this.sees = D < 30 && los(a, eye());
    }
    const see = this.sees;
    if (this.gone) {
      p.stance('shrug');
      p.update(dt);
      return;
    }
    if (this.state === 'idle') {
      p.stance(this.st);
      if (S.mode === 'play' && see && D < (this.st === 'idle' ? 11 : 13)) this.alert();
      p.update(dt);
      return;
    }
    const want = Math.atan2(dx, dz);
    let e = want - this.yaw;
    e = Math.atan2(Math.sin(e), Math.cos(e));
    this.yaw += clamp(e, -7 * dt, 7 * dt);
    if (this.react > 0) {
      this.react -= dt;
      p.stance('ready');
      p.update(dt);
      this.place();
      return;
    }
    if (this.stun > 0) {
      this.stun -= dt;
      p.stance('shrug');
      p.update(dt);
      return;
    }
    this.t += dt;
    this.cd -= dt;
    this.act -= dt;
    this.dodge -= dt;
    let mx = 0,
      mz = 0,
      mode = 'aim';
    const ux = dx / (D + 0.01),
      uz = dz / (D + 0.01);
    if (this.t > 1.8) {
      this.t = rnd(0.8);
      this.strafe *= Math.random() < 0.6 ? -1 : 1;
    }
    if (this.L.racket) {
      const k = D > 8 ? 1 : D < 5 ? -1 : 0;
      mx = ux * k - uz * this.strafe * 0.9;
      mz = uz * k + ux * this.strafe * 0.9;
      mode = this.act > 0 ? 'swing' : 'ready';
      if (this.cd < 0 && see) {
        this.cd = 2.6;
        this.act = 0.35;
        SFX.tennis();
        this.serve();
      }
      if (!this.room.enemies.some((q) => q.alive && q !== this) && !S.flags.lounge_b_pending) {
        this.gone = 1;
        bubble(this, 'From the point of view of research... you win.');
        setTimeout(() => {
          this.alive = false;
          this.g.visible = this.sh.visible = false;
          if (this.bub) scene.remove(this.bub.m);
          this.bub = null;
          this.rest = 99;
          pop('UNDEFEATED', V(this.x, 1.8, this.z), { col: '#cfe86a', h: 0.5 });
          hud();
        }, 2300);
      }
    } else if (this.melee) {
      const reach = this.look === 'mic' ? 2 : 1.75;
      if (D > reach * 0.84) {
        const w = Math.sin(this.t * 3.4 + this.sx) * 0.6;
        mx = ux - uz * w;
        mz = uz + ux * w;
      }
      mode = this.act > 0 ? (this.look === 'mic' ? 'poke' : 'strike') : 'run';
      if (D < reach && this.cd < 0 && pl.p.y < 1 && see) {
        this.cd = this.look === 'mic' ? 1.15 : 1;
        this.act = 0.4;
        setTimeout(() => {
          if (!this.alive || Math.hypot(pl.p.x - this.x, pl.p.z - this.z) > reach + 0.5) return;
          const back = Math.cos(pl.yaw - Math.atan2(-(this.x - pl.p.x), -(this.z - pl.p.z))) < -0.2;
          if (this.look === 'kungfu' && (back || Math.random() < 0.22) && S.stop <= 0 && !(S.stopCd > WT)) eStop();
          else damage(this.look === 'mic' ? 8 : 12, this);
        }, 170);
      }
      if (this.look === 'kungfu' && mouseDown && this.dodge < -1.4 && Math.random() < dt * 5) {
        this.dodge = 0.3;
        this.strafe = pick([-1, 1]);
        SFX.throw();
      }
      if (this.dodge > 0) {
        mx = -uz * this.strafe * 2.1;
        mz = ux * this.strafe * 2.1;
      }
    } else {
      const far = this.look === 'hoodie' ? 5 : 8.5,
        nearD = this.look === 'hoodie' ? 2.4 : 4.2;
      const k = !see ? 1 : D > far ? 1 : D < nearD ? -1 : 0;
      mx = ux * k - uz * this.strafe * (see ? 0.75 : 0.25);
      mz = uz * k + ux * this.strafe * (see ? 0.75 : 0.25);
      if (this.act > 0 && this.act < 0.32 && !this.shot) {
        this.shot = 1;
        const o = V(this.x + ux * 0.45, 1.38, this.z + uz * 0.45),
          tt = D / 10.5,
          tg = V(pl.p.x + pl.v.x * tt * 0.55, pl.p.y + 1.25, pl.p.z + pl.v.z * tt * 0.55);
        const d = tg.sub(o).normalize().multiplyScalar(10.5).add(rv(0.45));
        eShot(o, d, 'nana', 9);
        SFX.smg();
      }
      if (this.act > 0) {
        mx *= 0.2;
        mz *= 0.2;
      } else {
        mode = see ? 'aim' : 'run';
        if (this.cd < 0 && see && D < 24) {
          this.act = 0.62;
          this.shot = 0;
          this.cd = (this.fast ? 1.05 : 1.75) + rnd(1);
        }
      }
    }
    if (this.block > 0) {
      this.block -= dt;
      const q = this.bside;
      const ox = mx;
      mx = -uz * q;
      mz = ux * q;
    }
    const L = Math.hypot(mx, mz);
    if (L > 1 && this.dodge <= 0) {
      mx /= L;
      mz /= L;
    }
    this.vx = damp(this.vx, mx * this.sp, 9, dt);
    this.vz = damp(this.vz, mz * this.sp, 9, dt);
    for (const o of this.room.enemies)
      if (o !== this && o.alive) {
        const ex = this.x - o.x,
          ez = this.z - o.z,
          q = Math.hypot(ex, ez);
        if (q < 0.75 && q > 0.001) {
          this.vx += (ex / q) * 14 * dt;
          this.vz += (ez / q) * 14 * dt;
        }
      }
    if (D < 1.15) {
      this.vx -= ux * 26 * dt;
      this.vz -= uz * 26 * dt;
    }
    const q = { x: this.x + this.vx * dt, z: this.z + this.vz * dt },
      w = Math.hypot(this.vx, this.vz);
    const fr = !pushOut({ x: this.x, z: this.z }, 0.26, 0.3, 1.6),
      b = pushOut(q, 0.28, 0.3, 1.6);
    let mv = Math.hypot(q.x - this.x, q.z - this.z);
    if (fr && mv > w * dt + 0.06) {
      q.x = this.x;
      q.z = this.z;
      mv = 0;
    }
    if (b && mv < w * dt * 0.45 && !(this.block > 0)) {
      this.block = rnd(0.4, 0.9);
      this.bside = pick([-1, 1]);
      this.strafe *= -1;
    }
    this.x = q.x;
    this.z = q.z;
    for (const l of peels)
      if (l.on && w > 0.6 && !this.L.racket && Math.hypot(l.m.position.x - this.x, l.m.position.z - this.z) < 0.42) {
        l.on = false;
        l.t = 99;
        SFX.slip();
        S.slips++;
        this.ko(V(this.vx, 0, this.vz), 1.1, 'SLIP!');
        return;
      }
    p.stance(mode, w);
    p.update(dt);
    this.place();
  }
  fly(dt) {
    if (this.rest > 60) return;
    const g = this.g;
    if (!this.rest) {
      this.vel.y -= 13 * dt;
      const q = { x: g.position.x + this.vel.x * dt, z: g.position.z + this.vel.z * dt },
        y = g.position.y;
      if (pushOut(q, 0.3, y - 0.3, y + 0.3)) {
        this.vel.x *= 0.4;
        this.vel.z *= 0.4;
        for (const b of WORLD.breaks)
          if (!b.dead && b.kind === 'glass' && Math.abs(b.pos.x - q.x) < 0.9 && Math.abs(b.pos.z - q.z) < 0.9)
            breakIt(b, this.vel.clone().normalize());
      }
      g.position.x = q.x;
      g.position.z = q.z;
      g.position.y += this.vel.y * dt;
      g.rotation.x += this.spin * dt;
      if (g.position.y < 0.22) {
        g.position.y = 0.22;
        if (this.vel.y < -3.4) {
          this.vel.y *= -0.35;
          this.vel.x *= 0.6;
          this.vel.z *= 0.6;
          this.spin *= 0.5;
          hiss(0.1, 0.25, 'lowpass', 400, 100);
        } else {
          this.rest = 0.001;
          this.x = g.position.x;
          this.z = g.position.z;
          const k = Math.round((g.rotation.x + Math.PI / 2) / Math.PI);
          this.rx = k * Math.PI - Math.PI / 2;
          this.stamp();
        }
      }
    } else {
      this.rest += dt;
      g.rotation.x = damp(g.rotation.x, this.rx, 12, dt);
      g.position.y = damp(g.position.y, 0.17, 10, dt);
      if (this.tag) {
        const k = this.rest < 0.12 ? 2.4 - this.rest * 11.6 : this.rest > 5 ? Math.max(0, 1 - (this.rest - 5) * 3) : 1;
        this.tag.scale.set(1.05 * k + 0.001, (1.05 / this.tag.a) * k + 0.001, 1);
        this.tag.quaternion.copy(camera.quaternion);
        this.tag.rotateZ(this.tagR);
        this.tag.visible = k > 0;
      }
      if (this.rest > 5 && (this.zz = (this.zz || 0) - dt) < 0) {
        this.zz = rnd(2.5, 5);
        if (this.room === S.room)
          pop(pick(['z', 'Z', 'zZz']), V(this.x, 0.5, this.z), { col: '#ffffff', h: 0.16, l: 1.5, vy: 0.35 });
      }
    }
    this.p.update(dt);
  }
  stamp() {
    const x = (popCache.__term ||= textTex('TERMINATED', {
      font: LOUD,
      size: 100,
      fill: '#ffffff',
      pad: 30,
      bg: (g, w, h) => {
        g.fillStyle = '#d8281c';
        g.fillRect(6, 14, w - 12, h - 28);
        g.strokeStyle = INKC;
        g.lineWidth = 6;
        g.strokeRect(6, 14, w - 12, h - 28);
      },
    }));
    const m = panel(x.t, 0.01, 0.01, { unlit: 1 });
    m.a = x.a;
    this.tagR = rnd(-0.22, 0.22);
    m.position.set(this.x, 0.72, this.z);
    this.room.dyn.add(m);
    this.tag = m;
    SFX.stamp();
  }
  reset() {
    if (!this.alive || this.gone) return;
    this.x = this.sx;
    this.z = this.sz;
    this.vx = this.vz = 0;
    this.state = 'idle';
    this.place();
  }
}
function spawn(id, room, hot) {
  const R = ROOMS[room || id];
  for (const d of SPAWNS[id]) {
    const e = new Enemy(R, d);
    R.enemies.push(e);
    if (hot) setTimeout(() => e.alert(1), rnd(200, 900));
  }
  hud();
}
function noise() {
  for (const e of S.room.enemies)
    if (e.alive && e.state === 'idle' && Math.hypot(e.x - pl.p.x, e.z - pl.p.z) < 17) e.alert();
}
let shotGeo = {};
function eShot(p, v, kind, dmg) {
  shotGeo[kind] ||= batch((b) =>
    kind === 'ball'
      ? b.sph(0, 0, 0, 0.075, 0xd7ee5a, { seg: 10 })
      : kind === 'syr'
        ? (b.cyl(0, 0, 0, 0.04, 0.04, 0.22, 0xbfeaf0, { rx: 1.571 }),
          b.cyl(0, 0, 0.15, 0.02, 0.03, 0.06, GREY, { rx: 1.571 }),
          b.rod([0, 0, 0.17], [0, 0, 0.34], 0.006, INK),
          b.cyl(0, 0, -0.14, 0.03, 0.03, 0.02, RED, { rx: 1.571 }))
        : addBanana(b, 0, 0, 0, 1.05),
  ).geometry;
  const m = new T.Mesh(shotGeo[kind], MAT);
  m.position.copy(p);
  if (kind === 'syr') m.lookAt(p.clone().add(v));
  scene.add(m);
  shotsE.push({ m, v, t: 4, dmg, kind });
}
function damage(d, src) {
  if (S.mode !== 'play' || S.god) return;
  d *= DIFF[S.diff].d;
  S.hp -= d;
  S.hurt = Math.min(0.8, S.hurt + 0.2 + d * 0.016);
  S.shake = Math.max(S.shake, 0.3);
  S.combo = Math.max(0, S.combo - 1);
  SFX.hurt();
  if (S.hp <= 0) die();
  else if (S.hp < 30 && !(S.lowT > WT)) {
    S.lowT = WT + 25;
    radio('Battery low! Find a coffee. Yes, robots here run on coffee. Do not ask.');
  }
  hud();
}
function eStop() {
  S.stop = 2.6;
  S.stopMash = 0;
  S.stopCd = WT + 9;
  SFX.estop();
  hud();
}
function dropItem(x, z, type) {
  WORLD.pickups.push({ room: S.room, type, x, z, y: 0, tmp: 1 });
}
const PICK = {
  coffee: [
    '☕ +35 battery',
    (b) => {
      b.cyl(0, 0.09, 0, 0.07, 0.05, 0.16, 0xfdfbf4);
      b.cyl(0, 0.172, 0, 0.065, 0.065, 0.012, 0x8a5d35);
      b.tor(0.085, 0.09, 0, 0.035, 0.01, 0xfdfbf4);
      b.cyl(0, 0.006, 0, 0.11, 0.1, 0.012, RED);
    },
  ],
  paper: [
    '📄 +6 rejection letters',
    (b) => {
      for (let i = 0; i < 6; i++)
        b.box(0, 0.02 + i * 0.022, 0, 0.22, 0.018, 0.3, i % 2 ? 0xfdfbf4 : 0xf2e6c8, { ry: i * 0.25 });
      b.box(0, 0.155, 0, 0.12, 0.006, 0.05, RED, { ry: 1.2 });
    },
  ],
  croq: [
    '🥟 +2 croqueta grenades',
    (b) => {
      b.cyl(0, 0.015, 0, 0.16, 0.13, 0.03, 0xffffff);
      for (let i = 0; i < 3; i++) b.cap(-0.06 + i * 0.06, 0.06, 0, 0.035, 0.08, 0xd89a45, { rx: 1.57 });
    },
  ],
  bunch: [
    '🍌 +60 assorted bananas',
    (b) => {
      for (let i = 0; i < 5; i++) addBanana(b, 0, 0.08 + i * 0.012, (i - 2) * 0.05, 0.9, { rx: (i - 2) * 0.25 });
    },
  ],
  plate: [
    '🥟 One of Nyam’s croquetas',
    (b) => {
      b.cyl(0, 0.015, 0, 0.2, 0.16, 0.03, TEAL);
      for (let i = 0; i < 4; i++) b.cap(-0.07 + i * 0.047, 0.06, rnd(-0.03, 0.03), 0.035, 0.08, 0xd89a45, { rx: 1.57 });
      b.cone(0, 0.42, 0, 0.05, 0.09, YEL, { rz: Math.PI });
    },
  ],
};
function updPickups(dt) {
  for (let i = WORLD.pickups.length; i--; ) {
    const k = WORLD.pickups[i];
    if (!k.m) {
      k.m = batch(PICK[k.type][1]);
      k.m.scale.setScalar(1.35);
      k.room.dyn.add(k.m);
      k.s = k.room.shadow(k.x, k.z, 0.45);
      if (k.y) k.s.visible = false;
    }
    k.m.position.set(k.x, k.y + 0.14 + Math.sin(WT * 2.4 + k.x) * 0.05, k.z);
    k.m.rotation.y += dt * 1.6;
    if (k.room !== S.room && !k.tmp) continue;
    if (Math.hypot(k.x - pl.p.x, k.z - pl.p.z) > (k.y ? 1.5 : 0.85)) continue;
    if (k.type === 'coffee') {
      if (S.hp >= 99) continue;
      S.hp = Math.min(100, S.hp + 35);
      SFX.coffee();
    } else if (k.type === 'paper') {
      if (S.ammo[1] >= 30) continue;
      S.ammo[1] += 6;
      SFX.pick();
    } else if (k.type === 'croq') {
      if (S.croq >= 9) continue;
      S.croq += 2;
      SFX.pick();
    } else if (k.type === 'bunch') {
      if (S.ammo[2] >= 240) continue;
      S.ammo[2] += 60;
      SFX.pick();
    } else {
      SFX.key();
      k.got();
    }
    toast(PICK[k.type][0]);
    k.m.removeFromParent();
    k.s.removeFromParent();
    WORLD.pickups.splice(i, 1);
    hud();
  }
}
function updShots(dt) {
  for (let i = shotsE.length; i--; ) {
    const s = shotsE[i];
    s.t -= dt;
    const sp = s.v.length(),
      d = s.v.clone().divideScalar(sp);
    const h = ray(s.m.position, d, sp * dt + 0.05, (c) => c.npc);
    if (s.kind !== 'syr') {
      s.m.rotation.y += dt * 14;
      s.m.rotation.x += dt * 5;
    }
    s.m.position.addScaledVector(s.v, dt);
    const c = s.m.position,
      dy = c.y - pl.p.y;
    let dead = s.t <= 0;
    if (Math.hypot(c.x - pl.p.x, c.z - pl.p.z) < 0.42 && dy > 0.15 && dy < 1.85) {
      damage(s.dmg, s);
      splash(c, YEL, 8);
      dead = true;
    } else if (h) {
      dead = true;
      if (h.c.brk) breakIt(h.c.brk, d);
      else {
        splash(h.p, s.kind === 'nana' ? YEL : 0xd7ee5a, 3, 2);
        if (s.kind === 'nana') decal(h.p, h.n, 0xf7c21d, 0.2);
      }
    }
    if (dead) {
      scene.remove(s.m);
      shotsE.splice(i, 1);
    }
  }
  for (let i = nades.length; i--; ) {
    const n = nades[i];
    n.t -= dt;
    n.v.y -= 12 * dt;
    const sp = n.v.length(),
      h = ray(n.m.position, n.v.clone().divideScalar(sp), sp * dt + 0.08);
    if (h) {
      if (h.c.brk) breakIt(h.c.brk, n.v.clone().normalize(), 1);
      const k = n.v.dot(h.n);
      n.v.addScaledVector(h.n, -1.55 * k).multiplyScalar(0.72);
    }
    n.m.position.addScaledVector(n.v, dt);
    n.m.rotation.x += dt * 9;
    let go = n.t <= 0;
    for (const e of live())
      if (Math.hypot(e.x - n.m.position.x, e.z - n.m.position.z) < 0.5 && n.m.position.y < 2) go = true;
    if (go) {
      boom(n.m.position.clone(), 4.2, 7);
      scene.remove(n.m);
      nades.splice(i, 1);
    }
  }
  for (let i = peels.length; i--; ) {
    const l = peels[i];
    if (l.t > 90) {
      scene.remove(l.m);
      peels.splice(i, 1);
      continue;
    }
    if (l.on) continue;
    l.v.y -= 11 * dt;
    const q = { x: l.m.position.x + l.v.x * dt, z: l.m.position.z + l.v.z * dt };
    if (pushOut(q, 0.12, l.m.position.y, l.m.position.y + 0.1)) {
      l.v.x *= 0.2;
      l.v.z *= 0.2;
    }
    l.m.position.x = q.x;
    l.m.position.z = q.z;
    l.m.position.y += l.v.y * dt;
    l.m.rotation.y += dt * 8;
    if (l.m.position.y < 0) {
      l.m.position.y = 0;
      l.on = true;
    }
  }
  for (let i = rings.length; i--; ) {
    const r = rings[i];
    r.r += r.sp * dt;
    r.m.scale.set(r.r, r.r, 1);
    const d = Math.hypot(pl.p.x - r.m.position.x, pl.p.z - r.m.position.z);
    if (!r.hit && Math.abs(d - r.r) < 0.45 && pl.p.y < 0.3) {
      r.hit = 1;
      damage(14, r);
    }
    if (r.r > r.max) {
      scene.remove(r.m);
      rings.splice(i, 1);
    }
  }
}

// ───────── player ─────────
function movePlayer(dt) {
  const k = keysDown,
    f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0),
    s = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
  const run = k.ShiftLeft || k.ShiftRight,
    sp = S.stop > 0 ? 0 : (run ? 6.6 : 4.3) * (S.nana > 0 ? 1.2 : 1);
  let mx = -Math.sin(pl.yaw) * f + Math.cos(pl.yaw) * s,
    mz = -Math.cos(pl.yaw) * f - Math.sin(pl.yaw) * s;
  const L = Math.hypot(mx, mz) || 1;
  const a = pl.air ? 4 : 13;
  pl.v.x = damp(pl.v.x, (mx / L) * sp * (f || s ? 1 : 0), a, dt);
  pl.v.z = damp(pl.v.z, (mz / L) * sp * (f || s ? 1 : 0), a, dt);
  if (k.Space && !pl.air && S.stop <= 0) {
    pl.v.y = 5;
    pl.air = true;
    SFX.jump();
  }
  pl.v.y -= 13.5 * dt;
  const q = { x: pl.p.x, z: pl.p.z },
    y0 = pl.p.y + 0.3,
    y1 = pl.p.y + 1.75,
    n = Math.ceil((Math.hypot(pl.v.x, pl.v.z) * dt) / 0.15) || 1,
    sl = (Math.hypot(pl.v.x, pl.v.z) * dt) / n;
  const free = !pushOut({ x: q.x, z: q.z }, pl.r - 0.02, y0, y1);
  for (let i = 0; i < n; i++) {
    const ox = q.x,
      oz = q.z;
    q.x += (pl.v.x * dt) / n;
    q.z += (pl.v.z * dt) / n;
    pushOut(q, pl.r, y0, y1);
    pushOut(q, pl.r, y0, y1);
    if (free && Math.hypot(q.x - ox, q.z - oz) > sl + 0.04) {
      q.x = ox;
      q.z = oz;
    }
  }
  pl.p.x = q.x;
  pl.p.z = q.z;
  pl.p.y += pl.v.y * dt;
  let gr = 0;
  for (const c of ACT) {
    if (!c.on || c.y1 <= gr || c.y1 > pl.p.y + 0.3) continue;
    const ax = q.x - clamp(q.x, c.x0, c.x1),
      az = q.z - clamp(q.z, c.z0, c.z1);
    if (ax * ax + az * az < 0.07) gr = c.y1;
  }
  if (pl.p.y <= gr) {
    if (pl.air && pl.v.y < -3) SFX.step(1);
    pl.p.y = gr;
    pl.v.y = 0;
    pl.air = false;
  } else if (pl.p.y > gr + 0.03) pl.air = true;
  if (S.room && S.room.id !== 'ext' && pl.p.y > S.room.h - 1.78) {
    pl.p.y = S.room.h - 1.78;
    pl.v.y = Math.min(0, pl.v.y);
  }
  const w = Math.hypot(pl.v.x, pl.v.z);
  if (!pl.air && w > 0.6) {
    pl.bob += dt * w * 1.75;
    pl.stepT += dt * w;
    if (pl.stepT > 2.3) {
      pl.stepT = 0;
      SFX.step(run);
    }
  }
  pl.tilt = damp(pl.tilt, -s * 0.016, 8, dt);
  for (const k in ROOMS)
    if (ROOMS[k] !== S.room && ROOMS[k].inside(pl.p.x, pl.p.z, -0.35)) {
      enter(k);
      break;
    }
}
function updCamera(dt, rdt) {
  const w = Math.hypot(pl.v.x, pl.v.z);
  pl.kick = damp(pl.kick, 0, 9, rdt);
  S.shake = damp(S.shake, 0, 6, rdt);
  const sh = S.shake * 0.035;
  camera.position.set(
    pl.p.x + rnd(-sh, sh),
    pl.p.y + 1.6 + Math.sin(pl.bob * 2) * 0.028 * clamp(w / 4, 0, 1.3) + rnd(-sh, sh),
    pl.p.z + rnd(-sh, sh),
  );
  camera.rotation.set(
    clamp(pl.pitch + pl.kick, -1.5, 1.5),
    pl.yaw,
    pl.tilt + rnd(-sh, sh) * 0.6 + (S.nana > 0 ? Math.sin(WT * 4) * 0.02 : 0),
  );
  let zoom = 0;
  if (S.mode === 'dialog' && S.look) {
    const P = (S.look.parts.head || S.look.root).getWorldPosition(new T.Vector3()),
      D = Math.hypot(P.x - pl.p.x, P.z - pl.p.z);
    zoom = clamp(Math.atan(1.75 / D) * 114.6, 15, 64) - 74;
  }
  const fov = 74 + zoom + (w > 5.2 ? 5 : 0) + (S.slow > 0 ? -5 : 0) + (S.nana > 0 ? Math.sin(WT * 6) * 1.5 + 4 : 0);
  if (Math.abs(camera.fov - fov) > 0.05) {
    camera.fov = damp(camera.fov, fov, zoom ? 3.2 : 8, rdt);
    camera.updateProjectionMatrix();
  }
  VM.rec = damp(VM.rec, 0, 13, rdt);
  VM.sw = Math.max(0, VM.sw - rdt * 4.5);
  VM.spin += rdt * (VM.rec * 46);
  VM.rot.rotation.z = VM.spin;
  const d = fwd(),
    h = ray(eye(), d, 0.95);
  VM.back = damp(VM.back || 0, h && !h.c.floor ? clamp(0.95 - h.t, 0, 0.6) : 0, 12, rdt);
  const rl = S.reload > 0 ? Math.sin(clamp(S.reload / 0.82, 0, 1) * Math.PI) : 0;
  VM.g.position.set(
    0.2 + Math.sin(pl.bob) * 0.009,
    -0.2 + Math.abs(Math.cos(pl.bob)) * 0.008 - VM.sw * 0.3 - rl * 0.16 + VM.back * 0.05,
    -0.36 + VM.rec * 0.06 + VM.back * 0.42,
  );
  VM.g.rotation.set(VM.rec * [0.28, 0.4, 0.06][S.w] + rl * 0.9 + VM.back * 0.5, rl * 0.4, pl.tilt * 3);
  VM.g.visible = S.has[S.w] > 0 && (S.mode === 'play' || S.mode === 'pause');
  VM.flash = Math.max(0, (VM.flash || 0) - rdt);
  if (!VM.flash) U.uPL.value[1].y = -99;
  VM.boom = Math.max(0, (VM.boom || 0) - rdt);
  if (!VM.boom && !BOSS.on) U.uPL.value[2].y = -99;
}
