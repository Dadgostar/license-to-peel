// ───────── the institute, drawn from the film ─────────
const SUPERVISOR = 'Dr. Cabbage'; // ← the door nobody ever answers
const KEYS = {
  visitor: ['VISITOR PASS', '#e9b949'],
  p0: ['P0 CARD', '#5fa8d8'],
  lab: ['LabORA CARD', '#2f86a8'],
  lift: ['LIFT CARD', '#b9b7c4'],
  button: ['THE P1 BUTTON', '#e8e4da'],
  lounge: ['PARTY INVITE', '#d1483a'],
  office: ['OFFICE CARD', '#f08a35'],
  apt: ['APARTMENT KEY', '#6f9a66'],
  shower: ['SHOWER KEY', '#7fc7c0'],
  master: ['COUNCIL SEAL', '#7a4fa0'],
};
class Door {
  constructor(room, ax, k, a, b, o = {}) {
    Object.assign(this, {
      room,
      ax,
      k,
      a,
      b,
      key: o.key || null,
      open: 0,
      want: 0,
      label: o.label || 'Door',
      h: o.h || 2.3,
      onOpen: o.onOpen,
      locked: !!o.key || !!o.shut,
      shut: o.shut,
      hold: 0,
    });
    const w = b - a,
      m = (a + b) / 2,
      c = o.c || 0xd9d3c4,
      H = this.h;
    const F = (u, y, lu, lh, t = 0.24) =>
      ax === 'x' ? room.b.box(u, y, k, lu, lh, t, o.fc || DGREY) : room.b.box(k, y, u, t, lh, lu, o.fc || DGREY);
    F(a - 0.04, H / 2, 0.08, H);
    F(b + 0.04, H / 2, 0.08, H);
    F(m, H + 0.04, w + 0.16, 0.08);
    const n = o.double ? 2 : 1;
    this.leaf = [];
    for (let i = 0; i < n; i++) {
      const lw = w / n,
        g = new T.Group();
      g.add(
        batch((q) => {
          q.box(0, H / 2, 0, lw - 0.01, H - 0.02, 0.06, c);
          if (!o.plain) {
            q.box(0, H * 0.62, 0, lw * 0.55, H * 0.42, 0.068, o.win || 0xcfe3e6);
            const hx = n === 2 ? (i ? -lw / 2 + 0.12 : lw / 2 - 0.12) : lw / 2 - 0.12;
            for (const s of [-1, 1]) {
              q.box(hx, 1.02, s * 0.05, 0.03, 0.22, 0.03, GREY);
            }
          }
        }),
      );
      const x = n === 1 ? m : a + lw * (i + 0.5);
      ax === 'x' ? g.position.set(x, 0, k) : (g.position.set(k, 0, x), (g.rotation.y = Math.PI / 2));
      room.g.add(g);
      this.leaf.push({ g, x, d: n === 2 && !i ? -1 : 1, w: lw });
    }
    this.col = ax === 'x' ? room.col(a, 0, k - 0.05, b, H, k + 0.05) : room.col(k - 0.05, 0, a, k + 0.05, H, b);
    this.led = [];
    if (o.key && !o.hidden)
      for (const s of [-1, 1]) {
        const r = batch((q) => {
            q.rbox(0, 0, 0, 0.12, 0.18, 0.04, 0.02, INK);
          }),
          l = batch((q) => q.box(0, 0.04, 0.022, 0.07, 0.03, 0.01, 0xffffff), inkMat());
        const u = b + 0.2;
        for (const e of [r, l]) {
          ax === 'x'
            ? (e.position.set(u, 1.15, k + s * 0.1), (e.rotation.y = s > 0 ? 0 : Math.PI))
            : (e.position.set(k + s * 0.1, 1.15, u), (e.rotation.y = (s * Math.PI) / 2));
          room.g.add(e);
        }
        l.geometry = l.geometry.clone();
        this.led.push(l);
      }
    this.pos = new T.Vector3(ax === 'x' ? m : k, 1.2, ax === 'x' ? k : m);
    this.paint();
    WORLD.doors.push(this);
  }
  paint() {
    const c = new T.Color(this.locked ? 0xe04434 : 0x3fae5a);
    for (const l of this.led) {
      const a = l.geometry.attributes.aCol;
      for (let i = 0; i < a.count; i++) a.setXYZ(i, c.r, c.g, c.b);
      a.needsUpdate = true;
    }
  }
  unlock() {
    this.locked = false;
    this.paint();
  }
  update(dt, p) {
    const d = Math.hypot(p.x - this.pos.x, p.z - this.pos.z);
    if (!this.locked) {
      const w = d < 2.4 || this.hold > 0 ? 1 : 0;
      if (w !== this.want) {
        this.want = w;
        SFX.door(w);
        if (w && this.onOpen) {
          this.onOpen();
          this.onOpen = null;
        }
      }
    } else this.want = 0;
    this.hold -= dt;
    this.open = clamp(this.open + (this.want ? 1 : -1) * dt * 3.2, 0, 1);
    this.col.on = this.open < 0.6;
    const e = this.open * this.open * (3 - 2 * this.open);
    for (const l of this.leaf) {
      const x = l.x + l.d * e * l.w * 0.97;
      this.ax === 'x' ? (l.g.position.x = x) : (l.g.position.z = x);
      l.g.visible = e < 0.985;
    }
  }
}
const spot = (room, x, y, z, r, label, fn, o = {}) => {
  const s = { room, pos: new T.Vector3(x, y, z), r, label, fn, ...o };
  WORLD.spots.push(s);
  return s;
};
const pickup = (room, type, x, z, y = 0) => WORLD.pickups.push({ room, type, x, y, z });
const DOORS = {},
  NPC = {};
function npc(id, room, rob, x, z, yaw, o = {}) {
  rob.root.position.set(x, o.y || 0, z);
  rob.root.rotation.y = yaw;
  rob.root.position.y = o.y || 0;
  room.dyn.add(rob.root);
  room.shadow(x, z, o.sh || 1);
  rob.room = room;
  rob.id = id;
  NPC[id] = rob;
  if (!o.nocol)
    rob.col = room.col(x - 0.35, o.y || 0, z - 0.35, x + 0.35, (o.y || 0) + rob.h, z + 0.35, { npc: rob, see: true });
  spot(
    room,
    x,
    (o.y || 0) + rob.h * 0.7,
    z,
    o.r || 2.6,
    () => `Talk to ${rob.name}`,
    () => talkTo(id),
    { npc: rob },
  );
  return rob;
}
const deskSet = (R, x, z, ry, o = {}) => {
  R.put(x, z, ry, P.desk(o.w || 1.6, 0.8, o.c), { w: o.w || 1.6, d: 0.8, h: 0.77, see: 1 });
  const c = Math.cos(ry),
    s = Math.sin(ry),
    L = (u, v) => [x + u * c + v * s, z - u * s + v * c];
  R.put(...L(0.5, -0.02), ry, (q) => q.at(0, -0.0, 0, 0, P.drawers));
  const n = o.mon ?? 1;
  for (let i = 0; i < n; i++) {
    const [mx, mz] = L(n === 1 ? -0.1 : -0.38 + i * 0.72, -0.12);
    R.breakable(mx, 0.77, mz, ry + (i ? 0.2 : -0.1) * (n - 1), 0.62, 0.52, 0.14, 250, 'Monitor', 'tech', P.monitor);
  }
  R.b.at(x, 0, z, ry, (q) => {
    q.box(-0.1, 0.78, 0.18, 0.44, 0.02, 0.15, INK);
    q.box(-0.1, 0.792, 0.18, 0.4, 0.008, 0.12, 0x6d6b76);
    q.box(0.3, 0.78, 0.2, 0.06, 0.025, 0.1, INK);
    q.box(0.55, 0.785, -0.1, 0.24, 0.03, 0.3, pick([0xf2e6c8, 0x8fc1d4, 0xe3b1a6]), { ry: 0.3 });
    q.cyl(0.62, 0.81, 0.22, 0.04, 0.035, 0.09, pick([RED, TEAL, YEL, 0xffffff]));
  });
  if (!o.nochair) {
    const [cx, cz] = L(rnd(-0.2, 0.2), 0.85);
    R.put(cx, cz, ry + Math.PI + rnd(-0.5, 0.5), P.chair(o.cc), { w: 0.5, d: 0.5, h: 0.5, see: 1 });
    R.shadow(cx, cz, 0.8);
  }
};

function buildWorld() {
  let R;
  // ── M's office ──
  R = new Room('m', -64, -6, -57, 0, 3, { name: "M'S OFFICE", lv: 'hq', near: ['q'] });
  R.wall('x', -6, -64, -57)
    .wall('x', 0, -64, -57)
    .wall('z', -64, -6, 0)
    .wall('z', -57, -6, 0, { open: [{ a: -3.6, b: -2.4 }] });
  DOORS.hq = new Door(R, 'z', -57, -3.6, -2.4, { label: "Q's lab" });
  R.pic(TX.blind, -62.2, 1.75, -5.9, 0, 2.4, 1.5);
  R.pic(TX.blind, -59.4, 1.75, -5.9, 0, 2.4, 1.5);
  R.b.box(-60.8, 0.95, -5.8, 6, 0.05, 0.3, WALL);
  for (let i = 0; i < 9; i++)
    R.b.box(
      -63 + i * 0.6 + rnd(0.2),
      1.06,
      -5.8,
      rnd(0.1, 0.22),
      rnd(0.14, 0.2),
      0.03,
      pick([0xd9a85f, 0xf2e6c8, 0x8fb6c9, 0xc9704c]),
    );
  R.b.box(-60.1, 1.1, -5.75, 0.1, 0.22, 0.06, YEL);
  R.put(-60.8, -2.9, 0, P.desk(2.6, 0.95), { w: 2.6, d: 0.95, h: 0.77 });
  R.breakable(-59.9, 0.77, -2.95, -0.35, 0.8, 0.62, 0.1, 1800, "M's iMac", 'tech', P.imac);
  R.b.box(-61.5, 0.79, -2.75, 0.3, 0.03, 0.22, RED, { ry: 0.2 });
  R.b.cyl(-61.1, 0.82, -2.65, 0.045, 0.04, 0.09, 0xffffff);
  R.put(-60.9, -3.8, 0, P.chair(INK));
  R.put(-63.2, -1.2, Math.PI / 2, P.books(1.6), { w: 1.6, d: 0.35, h: 1.9 });
  R.pic(TX.tree, -57.1, 1.6, -4.9, -Math.PI / 2, 1.3, 1.3);
  R.put(-63.3, -5.2, 0, P.palm, { w: 0.4, d: 0.4, h: 1 });
  R.put(-59.6, -0.8, 2.8, P.chair(0x3f6fb8), { w: 0.5, d: 0.5, h: 0.5 });
  R.lights(2);
  R.sign('M', -57.1, 2.55, -3, -Math.PI / 2, 0.34, { font: LOUD });
  NPC.m = null;
  const m = makeM();
  m.fixed = 1;
  npc('m', R, m, -60.9, -3.62, 0, { sh: 1.2, r: 3.6 });
  m.root.position.y = 0.04;
  R.shadow(-60.8, -2.9, 3, 1.4);
  // ── Q's lab ──
  R = new Room('q', -57, -8, -45, 3, 3.4, { name: "Q'S LAB · PERCEPTION & MANIPULATION", lv: 'hq', near: ['m'] });
  R.wall('x', -8, -57, -45)
    .wall('x', 3, -57, -45)
    .wall('z', -57, -8, -6)
    .wall('z', -57, 0, 3)
    .wall('z', -45, -8, 3, { open: [{ a: -3.2, b: -1.8 }] });
  DOORS.van = new Door(R, 'z', -45, -3.2, -1.8, {
    key: 'visitor',
    label: 'EXIT TO MISSION',
    onOpen: () => travel('ext'),
  });
  R.sign('Perception and Manipulation Group', -51, 2.75, -7.9, 0, 0.42, { fill: '#b3352f' });
  R.put(-52.5, -7.3, 0, P.whiteboard, { w: 2, d: 0.3, h: 1.8 });
  R.pic(TX.board, -52.5, 1.3, -7.29, 0, 1.96, 0.98);
  for (const x of [-55, -49.2, -47]) R.pic(TX.blind, x, 1.8, 2.9, Math.PI, 1.9, 1.3);
  deskSet(R, -55.6, 2.1, Math.PI);
  deskSet(R, -48, 2.1, Math.PI, { mon: 2, w: 1.8 });
  deskSet(R, -46, -7.2, 0);
  R.put(-56.3, -6.8, 0, P.shelf(1.1), { w: 1.1, d: 0.42, h: 1.9 });
  for (const [x, y, z, ry] of [
    [-47.4, 0, -5.4, 0.2],
    [-46.9, 0, -5.1, -0.3],
    [-47.2, 0.4, -5.25, 0.1],
    [-54.4, 0, 1.2, 0.4],
  ])
    R.breakable(x, y, z, 0, 0.5, 0.4, 0.4, 4, 'Cardboard box (practice)', 'paper', P.box(0.5, 0.4, 0.4));
  R.put(-46, 1, 0, P.bin(YEL), { w: 0.45, d: 0.45, h: 0.85 });
  R.lights(3);
  for (const z of [-5, 0]) R.b.box(-51, 3.2, z, 12, 0.12, 0.12, GREY);
  for (let i = 0; i < 3; i++)
    R.breakable(-48.6 + i * 1.1, 0, -6.6, 0, 0.42, 1.55, 0.16, 12, 'Practice dummy', 'paper', (q) => {
      q.box(0, 0.7, 0, 0.04, 1.4, 0.04, WOOD);
      q.box(0, 0.04, 0, 0.4, 0.06, 0.3, WOOD);
      q.rbox(0, 1, 0.03, 0.42, 0.6, 0.03, 0.08, 0xfaf3df);
      q.cyl(0, 1.42, 0.03, 0.13, 0.13, 0.03, 0xfaf3df, { rx: Math.PI / 2, seg: 18 });
      q.tor(0, 1, 0.05, 0.14, 0.012, RED);
      q.sph(0, 1, 0.05, 0.035, RED, { sz: 0.3 });
    });
  npc('q', R, ROBOTS.stretch(), -51.6, -4.6, 0.3);
  R.sign('Q', -51.6, 2.15, -7.9, 0, 0.3, { font: LOUD });
  // ── street entrance ──
  R = new Room('ext', -7, -9, 7, 0, 4, {
    name: 'FACULTAT · 22:47',
    ceil: null,
    night: 1,
    dark: 0.2,
    near: ['rec'],
    lv: 'p0',
    floor: 'dark',
    fs: 3,
  });
  R.wall('x', -9, -13, 13, { tex: TX.brick, h: 5.2, open: [{ a: -1.3, b: 1.3, h: 2.6 }], nobase: 1 });
  R.b.box(0, 3.5, -7.8, 15, 0.5, 2.5, 0xd8d0c0);
  R.sign('FACULTAT DE MATEMÀTIQUES I ESTADÍSTICA', 0, 2.95, -8.9, 0, 0.36, {
    fill: '#f4e7c4',
    stroke: INKC,
    font: LOUD,
    size: 70,
    sw: 14,
  });
  R.sign('(the robots are behind it)', 4.1, 2.95, -8.9, 0, 0.22, { fill: '#fff' });
  for (const s of [-1, 1]) {
    R.put(s * 6.4, -4.2, Math.PI / 2, P.railing(8.6));
    R.col(s * 6.4 - 0.1, 0, -9, s * 6.4 + 0.1, 5, 0.5, { see: 1, pass: 1 });
    R.put(s * 4.6, -8, 0, P.lampHang(2.9, 3.3));
    R.put(s * 7.1, -1.2, s > 0 ? -Math.PI / 2 : Math.PI / 2, P.street);
  }
  R.col(-8, 0, 0.4, 8, 4, 0.6);
  R.plane(TX.dark, -22, -9, 22, 22, -0.02, 4);
  R.b.box(0, 0.06, 1.2, 40, 0.14, 0.3, 0xcfc9ba);
  R.breakable(-3, 0, -8.5, 0, 0.6, 1.3, 0.4, 900, 'Library book-return box', 'tech', (q) => {
    q.rbox(0, 0.65, 0, 0.6, 1.3, 0.4, 0.04, 0xe9e5da);
    q.tor(0, 0.75, 0.21, 0.14, 0.025, INK);
    q.box(0, 1.1, 0.21, 0.34, 0.04, 0.02, INK);
  });
  const sky = canvasTex(2048, 512, (g, w, h) => {
    g.fillStyle = '#3a4468';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4ecd0';
    for (let i = 0; i < 70; i++) {
      g.beginPath();
      g.arc(rnd(w), rnd(h * 0.5), rnd(1, 3), 0, 7);
      g.fill();
    }
    g.beginPath();
    g.arc(1500, 100, 46, 0, 7);
    g.fill();
    g.strokeStyle = INKC;
    g.lineWidth = 5;
    let x = 0;
    while (x < w) {
      const b = rnd(70, 150),
        y = rnd(220, 340);
      g.fillStyle = pick(['#55608a', '#6a6f93', '#4b5478']);
      g.fillRect(x, y, b, h);
      g.strokeRect(x, y, b, h + 20);
      g.fillStyle = '#f6dc7c';
      for (let a = x + 14; a < x + b - 16; a += 24)
        for (let c = y + 18; c < h; c += 34) if (Math.random() < 0.5) g.fillRect(a, c, 11, 16);
      x += b;
    }
    g.fillStyle = '#7b7396';
    for (const [a, t] of [
      [700, 90],
      [745, 50],
      [790, 70],
      [835, 100],
    ]) {
      g.beginPath();
      g.moveTo(a, h);
      g.quadraticCurveTo(a + 6, t + 120, a + 18, t);
      g.quadraticCurveTo(a + 32, t + 120, a + 38, h);
      g.fill();
      g.stroke();
    }
  });
  R.pic(sky, 0, 6, 20, Math.PI, 56, 14, { unlit: 1, id: 0 });
  R.pic(sky, -24, 6, 4, Math.PI / 2, 50, 14, { unlit: 1, id: 0 });
  R.pic(sky, 24, 6, 4, -Math.PI / 2, 50, 14, { unlit: 1, id: 0 });
  for (const [x, c] of [
    [-4, RED],
    [3.4, TEAL],
  ])
    R.put(x, 4.2, Math.PI / 2, (q) => {
      q.rbox(0, 0.55, 0, 1.7, 0.6, 3.9, 0.18, c);
      q.rbox(0, 1.05, -0.1, 1.45, 0.6, 2, 0.2, 0xbfd9e0);
      for (const a of [-1, 1])
        for (const b of [-1, 1]) q.cyl(a * 0.8, 0.32, b * 1.2, 0.32, 0.32, 0.2, INK, { rz: Math.PI / 2 });
    });
  // ── reception ──
  R = new Room('rec', -6, -18, 6, -9, 3, { name: 'RECEPTION', near: ['ext', 'cor'], lv: 'p0' });
  R.wall('z', -6, -18, -9)
    .wall('z', 6, -18, -9)
    .wall('x', -18, -6, 6, { open: [{ a: 2.2, b: 3.8 }] });
  DOORS.p0 = new Door(R, 'x', -18, 2.2, 3.8, { key: 'p0', label: 'P0 corridor', double: 1 });
  R.put(
    -2.4,
    -13.4,
    0,
    (q) => {
      q.box(0, 0.55, 0, 3.2, 1.1, 0.5, 0xc98f5c);
      q.box(0, 1.12, 0.08, 3.4, 0.05, 0.75, 0xf7f3e8);
      q.box(0, 0.6, 0.26, 2.6, 0.5, 0.02, TEAL);
    },
    { w: 3.3, d: 0.7, h: 1.14, see: 1 },
  );
  R.sign('RECEPTION', -2.4, 0.62, -13.12, 0, 0.34, { fill: '#fff', font: LOUD });
  R.breakable(-3.2, 1.14, -13.4, Math.PI, 0.62, 0.52, 0.14, 250, 'Monitor', 'tech', P.monitor);
  R.breakable(-1.2, 1.14, -13.4, 0, 0.4, 0.5, 0.4, 35, 'Reception plant', 'plant', P.plant);
  R.sign('INSTITUT DE ROBÒTICA\nI INFORMÀTICA INDUSTRIAL', -2.4, 2.2, -17.88, 0, 0.95, { fill: '#b3352f' });
  R.put(4.6, -11, -Math.PI / 2, P.sofa(1.9), { w: 1.9, d: 0.85, h: 0.5, see: 1 });
  R.put(-5.3, -10, 0, P.palm, { w: 0.4, d: 0.4, h: 1 });
  R.put(5.3, -13, 0, P.palm, { w: 0.4, d: 0.4, h: 1 });
  R.pic(
    poster('THE AGUSTINS', '10th edition\nThe silliest awards', '#1d4f63', '🏆'),
    5.9,
    1.7,
    -15.5,
    -Math.PI / 2,
    0.95,
    1.33,
  );
  R.pic(
    poster('FORKGUIRI™', 'Monthly. Overpriced.\nDelicious.', '#b3352f', '🥑'),
    -5.9,
    1.7,
    -12.5,
    Math.PI / 2,
    0.95,
    1.33,
  );
  R.lights(2);
  npc('temi', R, ROBOTS.temi(), -0.1, -15.6, 0.3);
  pickup(R, 'coffee', -5, -16.6);
  // ── P0 corridor + glass offices ──
  R = new Room('cor', 0.5, -46, 5.5, -18, 3, { name: 'P0 CORRIDOR', near: ['rec', 'lab', 'lift0'], lv: 'p0' });
  R.wall('z', 5.5, -46, -18, {
    tex: TX.brick,
    open: [
      { a: -27, b: -23, h: 2.5, y: 0.9 },
      { a: -37, b: -33, h: 2.5, y: 0.9 },
    ],
  });
  for (const z of [-25, -35]) R.pic(TX.night, 5.55, 1.7, z, -Math.PI / 2, 4, 1.7);
  R.wall('z', 0.5, -46, -36, { open: [{ a: -41.8, b: -40.4 }] });
  R.glass('z', 0.5, -36, -18);
  R.wall('x', -46, 0.5, 5.5, { open: [{ a: 1.9, b: 4.1 }] });
  DOORS.lab = new Door(R, 'z', 0.5, -41.8, -40.4, { key: 'lab', label: 'LabORA' });
  R.plane(TX.floor, -4, -36, 0.5, -18, 0.005, 2);
  R.b.box(-1.75, 3.05, -27, 4.5, 0.1, 18, 0xf3eee2);
  R.wall('z', -4, -36, -18).wall('x', -36, -4, 0.5).wall('x', -27, -4, 0.4);
  for (const [x, z, r] of [
    [-2.8, -20, Math.PI / 2],
    [-2.8, -23.4, Math.PI / 2],
    [-2.8, -29.5, Math.PI / 2],
    [-2.8, -33.4, Math.PI / 2],
  ])
    deskSet(R, x, z, r, { mon: 2, w: 1.8 });
  R.breakable(-0.4, 0, -25.8, 0, 0.4, 0.5, 0.4, 35, 'Office plant', 'plant', P.plant);
  R.breakable(-0.5, 0, -34.8, 0, 0.4, 0.5, 0.4, 35, 'Office plant', 'plant', P.plant);
  for (const z of [-21, -44.6]) {
    const p = textTex('P0', {
      font: LOUD,
      size: 120,
      fill: '#fff',
      bg: (g, w, h) => {
        g.fillStyle = '#5d5b68';
        g.beginPath();
        g.roundRect(6, 6, w - 12, h - 12, 46);
        g.fill();
        g.strokeStyle = INKC;
        g.lineWidth = 7;
        g.stroke();
      },
    });
    R.pic(p.t, 5.38, 1.9, z, -Math.PI / 2, 0.6 * p.a, 0.6);
  }
  R.sign('EXIT? →  There is no exit. There is only research.', 5.38, 2.55, -30, -Math.PI / 2, 0.24, {
    fill: '#2d8a4b',
  });
  R.pic(poster('CALL FOR PAPERS', 'Deadline: yesterday', '#7a4fa0', '⏰'), 5.38, 1.65, -39.5, -Math.PI / 2, 0.9, 1.27);
  R.sign('LabORA →', 0.62, 2.5, -39.5, Math.PI / 2, 0.3, { fill: '#2f86a8', font: LOUD });
  R.breakable(4.9, 0, -29.5, 0, 0.42, 0.85, 0.42, 60, 'Recycling bin', 'paper', P.bin(0x3567c9));
  R.breakable(4.9, 0, -30.1, 0, 0.42, 0.85, 0.42, 60, 'Recycling bin', 'paper', P.bin(YEL));
  R.put(1.2, -28, Math.PI / 2, P.table(1.6, 0.6, 0xf4efe3), { w: 1.6, d: 0.6, h: 0.75, see: 1 });
  R.lights(6);
  npc('solo', R, ROBOTS.solo(), 4.5, -38.2, -1.6, { r: 2.6 });
  pickup(R, 'coffee', 4.8, -43.6);
  pickup(R, 'paper', 1.2, -28, 0.78);
  R.b.box(5.3, 1.4, -42.4, 0.12, 0.5, 0.3, RED);
  // ── LabORA ──
  R = new Room('lab', -9.5, -46, 0.5, -36, 3, { name: 'LabORA', near: ['cor'], lv: 'p0' });
  R.wall('x', -46, -9.5, 0.5).wall('x', -36, -9.5, -4).wall('z', -9.5, -46, -36);
  const logo = textTex('LabORA', { font: LOUD, size: 150, fill: '#2f86a8' });
  R.pic(logo.t, -4.5, 2.15, -45.9, 0, 0.8 * logo.a, 0.8, { id: 0 });
  R.sign('LABORATORI OBERT DE ROBÒTICA ASSISTENCIAL', -4.5, 1.6, -45.9, 0, 0.2, { fill: '#2f86a8' });
  R.breakable(-8.2, 1.2, -45.86, 0, 1.7, 0.95, 0.08, 1100, '65" television', 'tech', (q) => {
    q.rbox(0, 0.48, 0, 1.7, 0.95, 0.06, 0.03, INK);
    q.box(0, 0.48, 0.032, 1.6, 0.85, 0.005, 0x3b3948);
  });
  R.put(-8.2, -44.8, 0, P.sofa(2.2), { w: 2.2, d: 0.85, h: 0.5, see: 1 });
  R.put(-9, -42.2, Math.PI / 2, P.sofa(1.3), { w: 1.3, d: 0.85, h: 0.5, see: 1 });
  R.put(-7.4, -42.6, 0, P.roundTable(0.6), { w: 1, d: 1, h: 0.42, see: 1 });
  R.put(-6.2, -45.3, 0, P.palm, { w: 0.45, d: 0.45, h: 1 });
  R.put(-1, -36.5, Math.PI, P.shelf(1.2), { w: 1.2, d: 0.42, h: 1.9 });
  R.put(-8.7, -36.45, Math.PI, P.coffee, { w: 0.6, d: 0.55, h: 1.5 });
  spot(R, -8.7, 1.1, -36.7, 2.1, 'Café amb llet (+40 battery)', () => coffeeMachine());
  deskSet(R, -5.4, -37, Math.PI, { mon: 2, w: 1.8 });
  deskSet(R, -1.2, -44.6, 0, { w: 1.8 });
  R.breakable(-3.4, 0, -40.8, 0, 0.7, 0.9, 0.6, 2400, 'Robot crate (empty, promise)', 'paper', P.box(0.7, 0.9, 0.6));
  R.breakable(-4.4, 0, -41.5, 0, 0.6, 0.5, 0.5, 4, 'Cardboard box', 'paper', P.box(0.6, 0.5, 0.5));
  R.pic(
    poster('WANTED', 'Humans who press\nthe red button', '#8a5d35', '🤠'),
    -9.4,
    1.65,
    -39.2,
    Math.PI / 2,
    0.95,
    1.33,
  );
  R.lights(2, 'x');
  npc('tiago', R, ROBOTS.tiago(), -4.6, -44.2, 0.4);
  pickup(R, 'paper', -7.4, -42.6, 0.46);
  // ── lift (two identical cabins) ──
  for (const [id, dx, nb] of [
    ['lift0', 0, 'cor'],
    ['lift1', 60, 'land'],
  ]) {
    R = new Room(id, 1.8 + dx, -48.4, 4.2 + dx, -46, 2.5, {
      name: 'THE LIFT',
      near: [nb],
      lv: id === 'lift0' ? 'p0' : 'p1',
      ceil: 0xd7dade,
      floor: 'dark',
    });
    const S = 0xc3cad0;
    R.wall('x', -48.4, 1.8 + dx, 4.2 + dx, { c: S })
      .wall('z', 1.8 + dx, -48.4, -46, { c: S })
      .wall('z', 4.2 + dx, -48.4, -46, { c: S });
    for (let i = 0; i < 4; i++) {
      R.b.box(2 + dx + i * 0.67, 1.25, -48.3, 0.02, 2.3, 0.02, GREY);
      R.b.box(1.9 + dx, 1.25, -48.2 + i * 0.55, 0.02, 2.3, 0.02, GREY);
    }
    R.b.box(4.09 + dx, 0.95, -47.2, 0.05, 0.06, 2, DGREY);
    R.b.box(4.1 + dx, 1.45, -46.6, 0.04, 0.6, 0.26, DGREY);
    for (let i = 0; i < 4; i++)
      R.b.cyl(4.07 + dx, 1.28 + i * 0.12, -46.6, 0.035, 0.035, 0.02, i === 2 ? 0xe04434 : 0xfdfaf2, {
        rz: Math.PI / 2,
      });
    R.b.box(3 + dx, 2.46, -47.2, 1.4, 0.04, 0.5, 0xffffff);
    DOORS[id] = new Door(R, 'x', -46, 1.9 + dx, 4.1 + dx, {
      key: id === 'lift0' ? 'lift' : null,
      shut: id === 'lift1',
      label: 'Lift',
      double: 1,
      c: 0xb4bcc4,
      plain: 1,
    });
    R.sign('MAX. 8 PEOPLE\nor 1 PhD + guilt', 1.93 + dx, 1.9, -47.2, Math.PI / 2, 0.3, {});
    spot(R, 4 + dx, 1.4, -46.7, 1.5, 'Press P1', () => rideLift());
    if (id === 'lift0') npc('tiago2', R, ROBOTS.tiago2(), 2.35, -47.8, 0.6, { sh: 0.8, r: 2.4 });
  }
  // ── P1 landing ──
  R = new Room('land', 58, -46, 68, -36, 3, { name: 'P1', near: ['lift1', 'cor1'], lv: 'p1', floor: 'dark' });
  R.wall('x', -46, 58, 68, { open: [{ a: 61.9, b: 64.1 }] })
    .wall('z', 58, -46, -36)
    .wall('z', 68, -46, -36)
    .wall('x', -36, 58, 60.5)
    .wall('x', -36, 65.5, 68);
  for (const z of [-43.8, -41, -38.2]) R.pic(TX.night, 67.9, 1.6, z, -Math.PI / 2, 2.5, 1.9);
  R.put(66.9, -41, Math.PI / 2, P.railing(8));
  R.col(66.8, 0, -45, 67, 1.05, -37, { see: 1 });
  const p1 = textTex('P1', {
    font: LOUD,
    size: 120,
    fill: '#fff',
    bg: (g, w, h) => {
      g.fillStyle = '#5d5b68';
      g.beginPath();
      g.roundRect(6, 6, w - 12, h - 12, 30);
      g.fill();
      g.strokeStyle = INKC;
      g.lineWidth = 7;
      g.stroke();
    },
  });
  R.pic(p1.t, 65.4, 1.9, -45.9, 0, 0.7 * p1.a, 0.7);
  R.breakable(65, 0, -45.4, 0, 0.42, 0.85, 0.42, 60, 'Recycling bin', 'paper', P.bin(0x3567c9));
  R.breakable(65.6, 0, -45.4, 0, 0.42, 0.85, 0.42, 60, 'Recycling bin', 'paper', P.bin(YEL));
  R.put(59.6, -38, 0, P.ottoman(0.75, 0xefe6d6, 0.4), { w: 1.2, d: 1.2, h: 0.42, see: 1 });
  R.put(59.3, -44.6, 0, P.palm, { w: 0.4, d: 0.4, h: 1 });
  R.pic(
    poster('OFFICE HOURS', 'By appointment only.\nNo appointments.', '#6f9a66', '🚪'),
    58.1,
    1.6,
    -41,
    Math.PI / 2,
    0.95,
    1.33,
  );
  R.lights(2);
  pickup(R, 'croq', 59.6, -38, 0.46);
  pickup(R, 'coffee', 60.2, -44.4);
  // ── P1 corridor of closed doors ──
  R = new Room('cor1', 60.5, -36, 65.5, -6, 3, {
    name: 'P1 CORRIDOR',
    near: ['land', 'lounge'],
    lv: 'p1',
    floor: 'dark',
  });
  R.wall('z', 60.5, -36, -6)
    .wall('z', 65.5, -36, -6)
    .wall('x', -6, 60.5, 65.5, { open: [{ a: 62.2, b: 63.8 }] });
  DOORS.lounge = new Door(R, 'x', -6, 62.2, 63.8, { key: 'lounge', label: 'Christmas party', double: 1 });
  const PL = [
    'Meeting room\n(could have been an email)',
    'Postdoc storage',
    'Server room · 41 °C',
    'Broken robots',
    'Robots about to break',
    'Lost & found\n(motivation)',
    'Grant-writing dungeon',
    'Nap lab',
    'Calibration\n(do not touch) (touched)',
  ];
  let pi = 0;
  for (let i = 0; i < 5; i++)
    for (const s of [-1, 1]) {
      const z = -33 + i * 5.2,
        x = s < 0 ? 60.6 : 65.4,
        cab = i === 2 && s > 0,
        ry = s < 0 ? Math.PI / 2 : -Math.PI / 2;
      R.b.box(x, 1.12, z, 0.06, 2.24, 1.1, DGREY);
      R.b.box(x - s * 0.02, 1.1, z, 0.06, 2.14, 0.98, cab ? 0x8fb573 : 0xe6dfcf);
      R.b.box(x - s * 0.07, 1.02, z + s * 0.38, 0.05, 0.03, 0.14, GREY);
      if (cab) {
        const t = canvasTex(512, 256, (g, w, h) => {
          g.fillStyle = '#fffdf4';
          g.fillRect(0, 0, w, h);
          g.strokeStyle = INKC;
          g.lineWidth = 9;
          g.strokeRect(5, 5, w - 10, h - 10);
          g.save();
          g.translate(86, 128);
          for (let k = 0; k < 7; k++) {
            g.rotate(0.9);
            g.fillStyle = ['#9fca7c', '#b9d98f', '#86b565'][k % 3];
            g.beginPath();
            g.ellipse(0, 22 - k * 2, 40 - k * 3, 34 - k * 3, 0, 0, 7);
            g.fill();
            g.lineWidth = 4;
            g.strokeStyle = '#3f6a35';
            g.stroke();
          }
          g.restore();
          g.fillStyle = INKC;
          g.textAlign = 'center';
          fitText(g, SUPERVISOR, 325, 110, 320, 84, LOUD);
          g.font = '40px ' + FONT;
          g.fillText('Supervisor', 325, 162);
          g.font = '27px ' + FONT;
          g.fillText('Please knock', 325, 206);
        });
        R.pic(t, 65.33, 1.72, z, ry, 0.78, 0.39);
        R.b.box(65.36, 0.03, z, 0.04, 0.05, 0.9, 0xfff0b0);
        spot(
          R,
          65.3,
          1.3,
          z,
          1.9,
          () => `Knock on ${SUPERVISOR}'s door`,
          () => knock(),
        );
        R.cabZ = z;
      } else {
        const t = textTex(PL[pi++ % PL.length], { size: 60 });
        const hh = t.a > 3 ? 0.24 : 0.34;
        R.pic(t.t, x - s * 0.06, 1.75, z, ry, Math.min(0.92, hh * t.a), Math.min(0.92, hh * t.a) / t.a);
      }
    }
  R.lights(7);
  for (let i = 0; i < 6; i++) R.b.box(63, 2.92, -33.5 + i * 5, 5, 0.16, 0.12, 0xd8d2c4);
  R.breakable(61, 0, -30.4, 0, 0.4, 0.5, 0.4, 35, 'Corridor plant', 'plant', P.plant);
  R.breakable(65, 0, -17, 0, 0.4, 0.5, 0.4, 35, 'Corridor plant', 'plant', P.plant);
  R.breakable(61, 0, -20, 0, 0.6, 0.5, 0.5, 4, 'Unread theses', 'paper', P.box(0.6, 0.5, 0.5));
  R.breakable(61.05, 0.5, -20, 0.2, 0.5, 0.4, 0.4, 4, 'More unread theses', 'paper', P.box(0.5, 0.4, 0.4));
  npc('drone', R, ROBOTS.drone(), 61.6, -10.5, 0.4, { r: 2.8 });
  pickup(R, 'coffee', 61.1, -25.5);
  pickup(R, 'paper', 64.9, -28.2);
  // ── Christmas lounge ──
  R = new Room('lounge', 54, -6, 72, 9, 3.2, {
    name: 'THE CHRISTMAS PARTY',
    near: ['cor1', 'office', 'apt'],
    lv: 'p1',
    floor: 'dark',
  });
  R.wall('x', -6, 54, 60.5)
    .wall('x', -6, 65.5, 72)
    .wall('x', 9, 54, 72)
    .wall('z', 54, -6, 9, { open: [{ a: 0.2, b: 1.6 }] });
  DOORS.apt = new Door(R, 'z', 54, 0.2, 1.6, { key: 'apt', label: 'Robotics apartment', c: WOOD });
  R.glass('z', 72, -6, -0.2, { tough: 1 });
  R.glass('z', 72, 1.4, 9, { tough: 1 });
  R.b.box(72, 2.95, 0.6, 0.16, 0.5, 1.7, WALL);
  DOORS.office = new Door(R, 'z', 72, -0.2, 1.4, { key: 'office', label: 'Office', h: 2.7, c: 0xcfe3e6 });
  R.put(57, 6.6, 0, P.xmas, { w: 1.1, d: 1.1, h: 2.4 });
  R.shadow(57, 6.6, 2.2);
  R.star = R.pic(
    canvasTex(128, 128, (g) => {
      g.translate(64, 64);
      g.fillStyle = '#ffcf33';
      g.strokeStyle = INKC;
      g.lineWidth = 6;
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = i * 0.628,
          r = i % 2 ? 24 : 56;
        g.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
      }
      g.closePath();
      g.fill();
      g.stroke();
    }),
    57,
    2.6,
    6.6,
    2.6,
    0.4,
    0.4,
  );
  for (const [x, z, w, h, c, r] of [
    [56, 6, 0.5, 0.35, RED, 0xffffff],
    [56.5, 5.5, 0.35, 0.3, 0xd9b46a, RED],
    [57.9, 5.8, 0.45, 0.45, 0x3f7a4a, YEL],
    [58.2, 6.8, 0.4, 0.3, RED, YEL],
    [56, 7.2, 0.4, 0.4, 0xd9b46a, 0xffffff],
  ])
    R.breakable(x, 0, z, 0, w, h, w, 25, "Somebody's Secret Santa gift", 'gift', P.gift(w, h, c, r), { drop: 1 });
  for (const [x, z, r, c, h] of [
    [60.5, 4.6, 1, 0xb5573c, 0.45],
    [67, 4.4, 1.05, 0xb5573c, 0.45],
    [61.6, 6.3, 0.45, 0xefe6d6, 0.42],
    [58.9, 3.6, 0.42, 0xefe6d6, 0.42],
    [65.7, 6.2, 0.42, 0xefe6d6, 0.42],
  ]) {
    R.put(x, z, 0, P.ottoman(r, c, h), { w: r * 1.7, d: r * 1.7, h: h + 0.04, see: 1 });
    R.shadow(x, z, r * 2.3);
  }
  R.put(63.4, 5.2, 0, P.roundTable(0.8, 0.38, 0xfaf6ec), { w: 1.4, d: 1.4, h: 0.4, see: 1 });
  for (const [x, z] of [
    [57.2, -3.6],
    [68.6, -3.4],
  ]) {
    R.put(x, z, 0, P.table(2.4, 1.1, 0xf4ecd8), { w: 2.4, d: 1.1, h: 0.75, see: 1 });
    for (let i = 0; i < 3; i++)
      for (const s of [-1, 1]) R.put(x - 0.8 + i * 0.8, z + s * 0.85, s > 0 ? Math.PI : 0, P.chair4());
  }
  R.b.at(57.2, 0, -3.6, 0, (q) => {
    for (let i = 0; i < 4; i++) {
      q.cyl(-0.8 + i * 0.5, 0.78, rnd(-0.25, 0.25), 0.14, 0.12, 0.03, 0xffffff, { seg: 16 });
      for (let k = 0; k < 4; k++)
        q.cap(-0.8 + i * 0.5 + rnd(-0.07, 0.07), 0.815, rnd(-0.2, 0.2), 0.022, 0.04, 0xd89a45, {
          rz: 1.57,
          ry: rnd(3),
        });
    }
  });
  R.b.at(68.6, 0, -3.4, 0, (q) => {
    for (let i = 0; i < 6; i++)
      q.cyl(-0.9 + i * 0.3, 0.83, rnd(-0.3, 0.3), 0.045, 0.03, 0.14, pick([0xd1483a, 0xffffff, YEL]), { seg: 10 });
    q.cyl(0.8, 0.9, 0, 0.05, 0.05, 0.3, 0x3f7a4a);
  });
  for (let i = 0; i < 24; i++) {
    const x = 54.6 + i * 0.74,
      y = 2.75 + Math.sin(i * 1.05) * 0.14;
    R.b.geo(
      cg('flag', () => {
        const g = new T.CylinderGeometry(0.16, 0.16, 0.01, 3);
        g.rotateX(Math.PI / 2);
        g.rotateZ(Math.PI);
        return g;
      }),
      x,
      y,
      -2,
      pick([RED, YEL, TEAL, 0x6f9a66]),
      {},
    );
  }
  R.b.rod([54, 2.95, -2], [72, 2.95, -2], 0.008, INK);
  R.sign('BON NADAL · WELCOME TO THE PARTY · NO SHOP TALK', 63, 2.6, 8.9, Math.PI, 0.42, {
    fill: '#b3352f',
    font: LOUD,
  });
  for (const x of [56.5, 60, 66, 69.5]) R.pic(TX.night, x, 1.5, 8.9, Math.PI, 2.6, 1.6);
  R.lights(3, 'x');
  R.put(71.2, 8.2, 0, P.palm, { w: 0.4, d: 0.4, h: 1 });
  R.put(54.8, -5.3, 0, P.coffee, { w: 0.6, d: 0.55, h: 1.5 });
  spot(R, 54.8, 1.1, -5.3, 1.9, 'Café amb llet (+40 battery)', () => coffeeMachine());
  npc('nyam', R, ROBOTS.nyam(), 63, -1.6, Math.PI, { r: 2.8 });
  pickup(R, 'paper', 68.6, -3.4, 0.8);
  pickup(R, 'coffee', 70.8, 7);
  // ── the office with the computer ──
  R = new Room('office', 72, -6, 80, 9, 3, { name: 'TOP SECRET OFFICE', near: ['lounge'], lv: 'p1' });
  R.wall('x', -6, 72, 80).wall('x', 9, 72, 80).wall('z', 80, -6, 9);
  for (const z of [-3.6, 0, 3.6]) R.pic(TX.night, 79.9, 1.7, z, -Math.PI / 2, 2.4, 1.6);
  deskSet(R, 78.6, -3.6, -Math.PI / 2, { nochair: 1, mon: 0, w: 2 });
  R.b.at(78.6, 0, -3.6, -Math.PI / 2, (q) => {
    for (const s of [-1, 1]) {
      q.at(s * 0.42, 0.77, -0.1, s * -0.15, P.monitor);
      for (let i = 0; i < 4; i++)
        q.box(
          s * 0.42 - 0.22 + i * 0.14,
          0.91 + rnd(-0.01, 0.01),
          -0.06 + rnd(0.01),
          0.1,
          0.1,
          0.005,
          pick([0xf7ec7a, 0xff9ec4, 0xf7ec7a]),
          { rz: rnd(-0.2, 0.2) },
        );
    }
  });
  R.pc = spot(R, 78.4, 1.1, -3.6, 2.2, 'Hack the computer', () => hackPC());
  deskSet(R, 74.4, 7.6, Math.PI, { mon: 2, w: 1.8 });
  deskSet(R, 78.5, 4.4, -Math.PI / 2, { mon: 2, w: 1.8 });
  R.put(75, -5.6, 0, P.books(1.8), { w: 1.8, d: 0.35, h: 1.9 });
  R.sign('DO NOT READ →', 77.4, 2.2, -5.9, 0, 0.3, { fill: '#b3352f', font: LOUD });
  R.breakable(73, 0, -5.4, 0, 0.4, 0.5, 0.4, 35, 'Office plant', 'plant', P.plant);
  R.lights(2);
  npc('tibi', R, ROBOTS.tibi(), 75.2, 0.9, -1.4, { sh: 1.3, r: 3 });
  pickup(R, 'coffee', 79.2, 8);
  // ── robotics apartment (filmed in black & white) ──
  R = new Room('apt', 42, -6, 54, 8, 3, {
    name: 'THE APARTMENT · FILM NOIR',
    near: ['lounge', 'council'],
    lv: 'p1',
    noir: 1,
    dark: 0.1,
  });
  R.wall('x', -6, 42, 54)
    .wall('x', 8, 42, 54)
    .wall('z', 42, -6, 8, { open: [{ a: -3, b: -1.8 }] });
  DOORS.shower = new Door(R, 'z', 42, -3, -1.8, {
    key: 'shower',
    label: 'A suspiciously hollow shower wall',
    hidden: 1,
    plain: 1,
    c: 0xf3efe6,
    fc: 0xe9e4d8,
  });
  R.wall('x', -0.6, 42, 46, { open: [{ a: 44.4, b: 45.4 }] }).wall('z', 46, -6, -0.6);
  R.pic(TX.tile, 43.6, 1.1, -5.9, 0, 2.9, 2.2);
  R.pic(TX.tile, 42.1, 1.1, -4.5, Math.PI / 2, 2.7, 2.2);
  R.put(45, -5.4, 0, P.toilet, { w: 0.45, d: 0.7, h: 0.8, see: 1 });
  R.put(
    45.5,
    -2.2,
    -Math.PI / 2,
    (q) => {
      q.box(0, 0.8, 0, 0.8, 0.12, 0.5, 0xffffff);
      q.cyl(0, 0.4, 0, 0.08, 0.1, 0.8, 0xffffff);
      q.tor(0, 0.95, -0.15, 0.07, 0.015, GREY, { arc: 3.14 });
    },
    { w: 0.8, d: 0.5, h: 0.9, see: 1 },
  );
  R.b.rod([42.3, 2.1, -4.2], [42.3, 2.1, -1.2], 0.015, GREY);
  R.b.cyl(42.35, 2.05, -3.4, 0.09, 0.05, 0.05, GREY);
  R.pic(
    canvasTex(256, 512, (g) => {
      g.strokeStyle = '#ffffff';
      g.lineWidth = 12;
      g.beginPath();
      g.arc(128, 70, 44, 0, 7);
      g.moveTo(100, 118);
      g.lineTo(60, 250);
      g.lineTo(90, 480);
      g.lineTo(128, 320);
      g.lineTo(170, 480);
      g.lineTo(196, 250);
      g.lineTo(156, 118);
      g.moveTo(70, 190);
      g.lineTo(10, 120);
      g.moveTo(190, 190);
      g.lineTo(246, 260);
      g.stroke();
    }),
    44,
    0.02,
    -3.2,
    0,
    0.8,
    1.6,
    { id: 0 },
  ).rotation.x = -Math.PI / 2;
  R.put(50, -5.6, 0, P.counter(4.4), { w: 4.4, d: 0.66, h: 0.92, see: 1 });
  R.put(53, -5.5, 0, P.fridge, { w: 0.75, d: 0.7, h: 1.95 });
  R.b.box(50, 1.95, -5.8, 4, 0.04, 0.28, 0xd9cdb8);
  for (let i = 0; i < 12; i++)
    R.b.cyl(48.3 + i * 0.3, 2.05, -5.8, 0.05, 0.05, 0.15, pick([0xffffff, 0xb9b4a8, 0x6d6b76]));
  R.b.box(50.8, 2.5, -5.75, 0.5, 1, 0.35, 0xcfcac0);
  R.b.box(50.8, 0.925, -5.6, 0.6, 0.02, 0.48, INK);
  R.put(50, -1.2, 0, P.table(1.9, 1, WOOD), { w: 1.9, d: 1, h: 0.75, see: 1 });
  for (const s of [-1, 1])
    for (const x of [-0.5, 0.5]) R.put(50 + x, -1.2 + s * 0.85, s > 0 ? Math.PI : 0, P.chair4(0xd9d4c8));
  R.breakable(50.2, 0.75, -1.2, 0, 0.4, 0.5, 0.4, 35, 'Fake plant (robots cannot tell)', 'plant', P.plant);
  R.put(44.4, 5.2, 0, (q) => q.at(0, 0, 0, Math.PI / 2, P.bed), { w: 2.1, d: 1.6, h: 0.5, see: 1 });
  R.put(50.6, 6.8, Math.PI, P.sofa(2.1, 0x8f8b80), { w: 2.1, d: 0.85, h: 0.5, see: 1 });
  R.put(53.2, 5.2, -Math.PI / 2, P.books(1.6), { w: 1.6, d: 0.35, h: 1.9 });
  for (const x of [45.4, 49, 52]) R.pic(TX.night, x, 1.8, 7.9, Math.PI, 2, 1.4);
  for (const [x, z] of [
    [50, -1.2],
    [45, 3],
    [50.5, 5],
  ])
    R.put(x, z, 0, P.lampHang(2, 3));
  R.shadow(50, -1.2, 2.6, 1.8);
  R.shadow(44.4, 5.2, 3, 2.4);
  R.cards = [
    spot(R, 53, 1.2, -5.2, 1.7, 'Search the fridge', () => searchApt('fridge')),
    spot(R, 44.4, 0.6, 5.2, 2.2, 'Search the bed', () => searchApt('bed')),
    spot(R, 45, 0.6, -5.2, 1.6, 'Search the toilet tank', () => searchApt('toilet')),
    spot(R, 50.6, 0.5, 6.6, 1.8, 'Search the sofa', () => searchApt('sofa')),
  ];
  npc('dabo', R, ROBOTS.tibi({ dabo: 1 }), 48, 2.4, 1.2, { sh: 1.3, r: 2.8 });
  pickup(R, 'coffee', 48.4, -5.5, 0.93);
  pickup(R, 'croq', 50, 1.2);
  // ── secret council ──
  R = new Room('council', 33, -6, 42, 3, 3, {
    name: 'THE SECRET COUNCIL',
    near: ['apt', 'surg'],
    lv: 'p1',
    dark: 0.46,
    ceil: 0x8a8378,
    floor: 'wood',
  });
  R.wall('x', -6, 33, 42, { c: 0xc9a98a })
    .wall('x', 3, 33, 42, { c: 0xc9a98a })
    .wall('z', 33, -6, 3, { c: 0xc9a98a, open: [{ a: -2.2, b: -0.8 }] });
  DOORS.surg = new Door(R, 'z', 33, -2.2, -0.8, {
    key: 'master',
    label: "Dr. Mini's surgical lab",
    c: 0x7a3d35,
    plain: 1,
  });
  R.put(
    37.5,
    -1.5,
    0,
    (q) => {
      q.rbox(0, 0.74, 0, 1.5, 4.4, 0.07, 0.3, 0xb98a55, { rx: Math.PI / 2 });
      for (const s of [-1, 1]) q.box(0, 0.36, s * 1.4, 0.8, 0.72, 0.1, 0x7a5534);
      for (let i = 0; i < 5; i++)
        q.box(rnd(-0.4, 0.4), 0.785, rnd(-1.6, 1.6), 0.21, 0.006, 0.3, 0xfdfbf4, { ry: rnd(3) });
    },
    { w: 1.5, d: 4.4, h: 0.78, see: 1 },
  );
  R.put(37.5, -1.5, 0, P.lampHang(2.1, 3));
  R.shadow(37.5, -1.5, 2.6, 5);
  const cs = (k, o, x, z, ry) => {
    const r = ROBOTS[k](o);
    r.root.position.set(x, 0, z);
    r.root.rotation.y = ry;
    R.dyn.add(r.root);
    r.fixed = 1;
    r.col = R.col(x - 0.3, 0, z - 0.3, x + 0.3, 1.4, z + 0.3, { npc: r, see: 1 });
    (R.council ||= []).push(r);
  };
  cs('tibi', {}, 36, -3.2, 1.2);
  cs('tibi', { dabo: 1 }, 39, -3.2, -1.2);
  cs('temi', { cute: 1 }, 35.9, -1.2, 1.57);
  cs('tiago', {}, 39.1, -1.2, -1.57);
  cs('nyam', {}, 35.9, 0.6, 1.9);
  cs('tiago2', {}, 39.1, 0.6, -1.9);
  npc('ivo', R, ROBOTS.ivo(), 37.5, -4.5, 0, { r: 3.8 });
  R.pic(TX.night, 37.5, 1.8, -5.9, 0, 3.4, 1.4);
  R.pic(poster('THE JUNTA', 'are puppets.\n(of us)', '#23222b', '🤖'), 41.9, 1.6, 1.4, -Math.PI / 2, 0.9, 1.27);
  R.sign('MISSING:\nlead actor', 34.6, 1.7, -5.9, 0, 0.6);
  // ── Dr. Mini's surgical lab ──
  R = new Room('surg', 13, -11, 33, 8, 4.6, {
    name: "DR. REACHY MINI'S SURGICAL LAB",
    near: ['council'],
    lv: 'p1',
    dark: 0.12,
  });
  R.wall('x', -11, 13, 33, { c: 0xd9dcd4 })
    .wall('x', 8, 13, 33, { c: 0xd9dcd4 })
    .wall('z', 13, -11, 8, { c: 0xd9dcd4 })
    .wall('z', 33, -11, -6, { c: 0xd9dcd4 })
    .wall('z', 33, 3, 8, { c: 0xd9dcd4 });
  R.b.box(33.05, 3.8, -1.5, 0.16, 1.6, 9, 0xd9dcd4);
  for (const x of [16.5, 20, 26, 29.5]) {
    R.pic(TX.night, x, 2.6, 7.9, Math.PI, 2.8, 1.8);
    R.pic(TX.night, x, 2.6, -10.9, 0, 2.8, 1.8);
  }
  for (const [x, z, ry] of [
    [14, -9, Math.PI / 2],
    [14, 6, Math.PI / 2],
    [31.9, -10.4, 0],
    [31.9, 7.4, Math.PI],
  ])
    R.put(x, z, ry, P.shelf(1.4, 2.1), { w: 1.4, d: 0.42, h: 2.1 });
  for (const [x, z] of [
    [24.5, -5.5],
    [24.5, 2.8],
    [28.8, -8],
    [28.8, 5.2],
  ]) {
    R.put(
      x,
      z,
      0,
      (q) => {
        q.rbox(0, 0.6, 0, 1.5, 1.2, 0.7, 0.05, 0x9aa7ad);
        q.box(0, 1.22, 0, 1.6, 0.05, 0.8, 0xf4f0e6);
        q.box(0, 0.6, 0.36, 1.3, 0.9, 0.01, 0x8593a0);
      },
      { w: 1.5, d: 0.7, h: 1.25 },
    );
    R.shadow(x, z, 2, 1.3);
  }
  R.put(18.2, -1.5, Math.PI / 2, P.opTable, { w: 2.3, d: 0.9, h: 0.88, see: 1 });
  R.shadow(18.2, -1.5, 2, 3);
  for (const z of [-5.4, 2.4]) {
    R.put(16, z, 0, P.tripod, { w: 0.4, d: 0.4, h: 1.6, see: 1 });
    R.put(17.6, z * 0.85, 0, P.lampHang(3, 4.6));
  }
  for (let i = 0; i < 14; i++) {
    const a = rnd(6.28);
    R.b.rod(
      [16 + Math.sin(a) * 1, 0.015, -1.5 + Math.cos(a) * 1.5],
      [16 + Math.sin(a + 0.5) * rnd(1.5, 3), 0.015, -1.5 + Math.cos(a + 0.5) * rnd(2, 4)],
      0.02,
      INK,
    );
  }
  R.sign('NO HUMANS BEYOND THIS POINT (they unplug things)', 23, 4.1, -10.9, 0, 0.34, { fill: '#b3352f', font: LOUD });
  R.lights(3, 'x');
  for (const [t, x, z] of [
    ['coffee', 31.5, -4.5],
    ['coffee', 31.5, 1.8],
    ['coffee', 14.4, 2],
    ['paper', 24.5, 4],
    ['paper', 24.5, -6.6],
    ['croq', 28.8, -1.5],
    ['croq', 22, 6.8],
    ['bunch', 22, -9.6],
  ])
    pickup(R, t, x, z);
  const ag = ROBOTS.agustin({ gag: 1 });
  ag.fixed = 1;
  ag.root.rotation.set(-Math.PI / 2, 0, 0);
  ag.root.position.set(18.2, 1, -0.6);
  ag.root.rotation.order = 'YXZ';
  R.dyn.add(ag.root);
  NPC.agustin = ag;
  for (const k in ROOMS) ROOMS[k].done();
}
const SPAWNS = {
  ext: [
    ['guardA', -2.6, -7.2, 0, 'cross'],
    ['guardB', 2.6, -7.2, 0, 'cross'],
  ],
  rec: [
    ['mic', -3.8, -15, 0.4],
    ['red', 4, -16, -0.4],
  ],
  cor: [
    ['guardA', 1.6, -30.5, 0, 'cross'],
    ['guardB', 4.4, -30.5, 0, 'cross'],
    ['hoodie', -1.4, -22, 1.5],
    ['green', 2.2, -35, 0],
  ],
  lab: [
    ['purple', -2, -38.6, 1.4],
    ['guardB', -6.2, -39.5, 1.2],
    ['mic', -8.4, -40.6, 1.2],
    ['cardigan', -5.6, -43, 0.8],
  ],
  cor_b: [
    ['guardA', 1.6, -24, Math.PI],
    ['guardB', 4.2, -22, Math.PI],
    ['kungfu', 3, -32, Math.PI, 'crane'],
  ],
  land: [
    ['kungfu', 64.3, -40, Math.PI, 'crane'],
    ['guardA', 61, -37.5, Math.PI, 'cross'],
  ],
  cor1: [
    ['red', 62, -30, Math.PI],
    ['hoodie', 64.2, -26.5, Math.PI],
    ['mic', 63, -18, Math.PI],
    ['guardB', 61.6, -14, Math.PI, 'cross'],
    ['guardA', 64.4, -13, Math.PI, 'cross'],
    ['cardigan', 63, -8, Math.PI],
  ],
  lounge: [
    ['tennis', 63.2, 2.2, Math.PI],
    ['guardA', 58, 1, 2.6],
    ['guardB', 68.4, 1, -2.6],
    ['green', 66.8, -1.4, -2],
    ['purple', 59, -1.2, 2],
    ['kungfu', 60.6, 2.4, Math.PI, 'crane'],
  ],
  lounge_b: [
    ['mic', 55.2, 4, 1.6],
    ['red', 70.8, 4.8, -1.6],
    ['hoodie', 64.4, 7.8, Math.PI],
    ['cardigan', 59.4, 7.8, Math.PI],
  ],
  office: [
    ['purple', 76.4, 6, -2],
    ['guardA', 77.4, -1, -1.6, 'cross'],
  ],
  apt: [
    ['guardB', 46.8, 1.4, 1.6, 'cross'],
    ['cardigan', 52, 3.4, 1.6],
    ['kungfu', 48.8, 5, 1.8, 'crane'],
    ['hoodie', 43.6, 1.6, 1.6],
  ],
  boss1: [
    ['guardA', 15, -8, 1.6],
    ['guardB', 15, 5, 1.6],
  ],
  boss2: [
    ['kungfu', 15, -8, 1.6],
    ['purple', 15, 5, 1.6],
    ['mic', 21, -9.5, 1.6],
  ],
  boss3: [
    ['guardA', 15, -8, 1.6],
    ['kungfu', 15, 5, 1.6],
    ['red', 21, 6.5, 1.6],
    ['green', 21, -9.5, 1.6],
  ],
};
