// ───────── drawn textures ─────────
const TX = {};
function makeTextures() {
  const scrib = (g, n, w, h, col, lw = 2, len = 30) => {
    g.strokeStyle = col;
    g.lineWidth = lw;
    for (let i = 0; i < n; i++) {
      const x = rnd(w),
        y = rnd(h);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + rnd(-len, len), y + rnd(-len, len) * 0.3);
      g.stroke();
    }
  };
  TX.floor = canvasTex(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#e6dfcf';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) {
        g.fillStyle = pick(['#cfc6b2', '#d8cfbd', '#bfb7a6', '#f2ecdd']);
        g.beginPath();
        g.ellipse(rnd(w), rnd(h), rnd(1, 4), rnd(1, 3), rnd(3), 0, 7);
        g.fill();
      }
      g.strokeStyle = '#a89f8d';
      g.lineWidth = 3;
      g.strokeRect(0, 0, w, h);
    },
    { repeat: 1 },
  );
  TX.dark = canvasTex(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#8d8a90';
      g.fillRect(0, 0, w, h);
      scrib(g, 60, w, h, '#a7a4aa', 3, 60);
      scrib(g, 40, w, h, '#77747c', 2, 50);
      g.strokeStyle = '#6a6770';
      g.lineWidth = 3;
      g.strokeRect(0, 0, w, h);
    },
    { repeat: 1 },
  );
  TX.wood = canvasTex(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#d9b784';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        g.strokeStyle = '#8a6437';
        g.lineWidth = 4;
        g.strokeRect(0, i * 128, w, 128);
        g.lineWidth = 2;
        g.strokeStyle = '#bd9560';
        for (let k = 0; k < 5; k++) {
          g.beginPath();
          g.moveTo(0, i * 128 + 18 + k * 22);
          g.bezierCurveTo(150, i * 128 + rnd(10, 110), 330, i * 128 + rnd(10, 110), 512, i * 128 + 18 + k * 22);
          g.stroke();
        }
      }
    },
    { repeat: 1 },
  );
  TX.brick = canvasTex(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#efe0cf';
      g.fillRect(0, 0, w, h);
      for (let r = 0; r < 12; r++)
        for (let c = -1; c < 5; c++) {
          const x = c * 128 + (r % 2) * 64,
            y = r * 42.67;
          g.fillStyle = pick(['#cf7350', '#c76646', '#d9825c', '#bd5f42', '#d27a58']);
          wob(
            g,
            [
              [x + 5, y + 4],
              [x + 122, y + 4],
              [x + 122, y + 37],
              [x + 5, y + 37],
            ],
            1,
          );
          g.fill();
          g.strokeStyle = '#5c2f24';
          g.lineWidth = 2;
          g.stroke();
        }
    },
    { repeat: 1 },
  );
  TX.tile = canvasTex(
    256,
    512,
    (g, w, h) => {
      g.fillStyle = '#fbf8ef';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#8c8a90';
      g.lineWidth = 3;
      for (let x = 0; x <= 4; x++) {
        wob(g, [
          [x * 64, 0],
          [x * 64, h],
        ]);
        g.stroke();
      }
      wob(g, [
        [0, 0],
        [w, 0],
      ]);
      g.stroke();
      wob(g, [
        [0, 256],
        [w, 256],
      ]);
      g.stroke();
    },
    { repeat: 1 },
  );
  TX.glass = canvasTex(256, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#e9f3f2';
    g.fillRect(0, 190, w, 92);
    g.strokeStyle = '#a9c5c8';
    g.lineWidth = 3;
    for (let i = -2; i < 12; i++) {
      g.beginPath();
      g.moveTo(i * 26, 282);
      g.lineTo(i * 26 + 46, 190);
      g.stroke();
    }
    g.lineWidth = 7;
    g.strokeStyle = '#ffffff';
    for (const [x, y, l] of [
      [60, 160, 90],
      [92, 165, 60],
      [150, 470, 110],
      [180, 480, 70],
      [30, 420, 50],
    ]) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + l * 0.6, y - l);
      g.stroke();
    }
    g.lineWidth = 3;
    g.strokeStyle = '#7fa3aa';
    for (const [x, y, l] of [
      [74, 162, 70],
      [164, 476, 90],
      [200, 120, 60],
    ]) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + l * 0.6, y - l);
      g.stroke();
    }
  });
  TX.blind = canvasTex(512, 384, (g, w, h) => {
    g.fillStyle = '#cfe6ea';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = pick(['#8fb36b', '#b5c97a', '#d8a94f', '#6f9a66', '#c9d8a0']);
      g.beginPath();
      g.ellipse(rnd(w), rnd(80, h), rnd(14, 34), rnd(10, 22), rnd(3), 0, 7);
      g.fill();
    }
    g.lineWidth = 3;
    g.strokeStyle = '#4c4a58';
    for (let y = 14; y < h; y += 42) {
      g.fillStyle = '#f4f1e8';
      g.fillRect(0, y, w, 17);
      wob(g, [
        [0, y],
        [w, y],
      ]);
      g.stroke();
      wob(g, [
        [0, y + 17],
        [w, y + 17],
      ]);
      g.stroke();
    }
    g.lineWidth = 10;
    g.strokeRect(0, 0, w, h);
    g.beginPath();
    g.moveTo(w / 2, 0);
    g.lineTo(w / 2, h);
    g.stroke();
  });
  TX.night = canvasTex(512, 384, (g, w, h) => {
    g.fillStyle = '#3c4564';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f6dc7c';
    for (let i = 0; i < 16; i++) g.fillRect(rnd(w), rnd(60, h), 14, 18);
    g.lineWidth = 3;
    g.strokeStyle = '#1d1b26';
    for (let y = 14; y < h; y += 42) {
      g.fillStyle = '#a9a7ad';
      g.fillRect(0, y, w, 15);
      wob(g, [
        [0, y],
        [w, y],
      ]);
      g.stroke();
    }
    g.lineWidth = 10;
    g.strokeRect(0, 0, w, h);
  });
  TX.shadow = canvasTex(512, 512, (g, w, h) => {
    g.scale(2, 2);
    g.save();
    g.beginPath();
    g.ellipse(128, 128, 122, 122, 0, 0, 7);
    g.clip();
    g.strokeStyle = '#8f8877';
    g.lineWidth = 3.4;
    for (let i = -24; i < 32; i++) {
      const x = i * 10 + rnd(-2, 2);
      g.beginPath();
      g.moveTo(x, 256);
      g.quadraticCurveTo(x + 60, 128 + rnd(-10, 10), x + 130, 0);
      g.stroke();
    }
    g.restore();
  });
  TX.splat = canvasTex(256, 256, (g) => {
    g.translate(128, 128);
    g.fillStyle = '#ffffff';
    g.strokeStyle = '#1d1b26';
    g.lineWidth = 7;
    g.beginPath();
    const n = 15;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 6.283,
        r = (i % 2 ? 46 : 98) * (i === n ? 1 : rnd(0.8, 1.15));
      const x = Math.cos(a) * r,
        y = Math.sin(a) * r;
      i ? g.quadraticCurveTo(Math.cos(a - 0.21) * 48, Math.sin(a - 0.21) * 48, x, y) : g.moveTo(x, y);
    }
    g.closePath();
    g.fill();
    g.stroke();
    for (let i = 0; i < 7; i++) {
      const a = rnd(6.28),
        r = rnd(95, 115);
      g.beginPath();
      g.arc(Math.cos(a) * r, Math.sin(a) * r, rnd(4, 10), 0, 7);
      g.fill();
      g.lineWidth = 4;
      g.stroke();
    }
  });
  TX.board = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#fdfcf6';
    g.fillRect(0, 0, w, h);
    g.font = '40px ' + FONT;
    const c = ['#2d5fb3', '#c2392f', '#2c8a4b', '#1d1b26'];
    [
      '∇J(θ) ≈ ¯\\_(ツ)_/¯',
      'τ = M(q)q̈ + C + g + bananas',
      'TODO: thesis',
      'SE(3) ⊃ SE(banana)',
      'croqueta = 5 h',
      'reward += 1 if robot works',
      'DO NOT ERASE (since 2016)',
    ].forEach((s, i) => {
      g.fillStyle = c[i % 4];
      g.save();
      g.translate(40 + (i % 2) * 490, 70 + (i >> 1) * 105 + rnd(-8, 8));
      g.rotate(rnd(-0.04, 0.04));
      g.fillText(s, 0, 0);
      g.restore();
    });
    g.strokeStyle = '#2d5fb3';
    g.lineWidth = 5;
    g.strokeRect(700, 380, 120, 80);
    g.beginPath();
    g.arc(760, 350, 30, 0, 7);
    g.moveTo(820, 400);
    g.lineTo(890, 350);
    g.lineTo(930, 400);
    g.stroke();
    g.strokeStyle = '#55535e';
    g.lineWidth = 14;
    g.strokeRect(0, 0, w, h);
  });
  TX.tree = canvasTex(512, 512, (g) => {
    g.fillStyle = '#fbfbf5';
    g.fillRect(0, 0, 512, 512);
    g.translate(256, 290);
    g.strokeStyle = '#3f8fa6';
    for (const [r, n] of [
      [60, 8],
      [110, 20],
      [160, 44],
    ]) {
      g.lineWidth = 4;
      g.beginPath();
      g.arc(0, 0, r, 0, 7);
      g.stroke();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283;
        g.fillStyle = i % 3 ? '#3f8fa6' : '#7a4fa0';
        g.beginPath();
        g.arc(Math.cos(a) * r, Math.sin(a) * r, 8, 0, 7);
        g.fill();
      }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = INKC;
    g.font = '34px ' + FONT;
    g.textAlign = 'center';
    g.fillText('Academic family tree', 256, 50);
    g.fillText('(you are not on it)', 256, 90);
    g.lineWidth = 10;
    g.strokeStyle = '#8a8890';
    g.strokeRect(0, 0, 512, 512);
  });
  TX.keys = canvasTex(256, 128, (g) => {
    g.fillStyle = '#3a3845';
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#f2eee3';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 11; x++) g.fillRect(10 + x * 22 + y * 3, 12 + y * 27, 16, 18);
  });
}
const INKC = '#1d1b26';
function poster(title, sub, col, emoji) {
  return canvasTex(384, 540, (g, w, h) => {
    g.fillStyle = col;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fbf6e6';
    g.fillRect(22, 22, w - 44, h - 44);
    g.fillStyle = INKC;
    g.textAlign = 'center';
    g.font = '150px ' + FONT;
    g.fillText(emoji, w / 2, 230);
    fitText(g, title, w / 2, 330, w - 70, 62, LOUD);
    g.font = '30px ' + FONT;
    sub.split('\n').forEach((l, i) => g.fillText(l, w / 2, 400 + i * 38));
    g.strokeStyle = INKC;
    g.lineWidth = 8;
    g.strokeRect(4, 4, w - 8, h - 8);
  });
}
function fitText(g, s, x, y, max, size, font) {
  do {
    g.font = `${size}px ${font}`;
    size -= 3;
  } while (g.measureText(s).width > max && size > 12);
  g.fillText(s, x, y);
}

// ───────── rooms ─────────
const ROOMS = {},
  WORLD = { cols: [], doors: [], spots: [], pickups: [], breaks: [] };
const WALL = 0xf6f1e4,
  GREY = 0x6d6b76,
  DGREY = 0x3f3d49,
  LG = 0xcfcac0,
  TEAL = 0x3f8fa6,
  YEL = 0xffcf33,
  RED = 0xd1483a,
  WOOD = 0xd8b27c;
class Room {
  constructor(id, x0, z0, x1, z1, h, o = {}) {
    Object.assign(this, { id, x0, z0, x1, z1, h, dark: 0, noir: 0, night: 0, near: [], name: id, enemies: [], ...o });
    this.b = new Batch();
    this.g = new T.Group();
    this.g.name = id;
    this.dyn = new T.Group();
    this.g.add(this.dyn);
    scene.add(this.g);
    ROOMS[id] = this;
    this.cx = (x0 + x1) / 2;
    this.cz = (z0 + z1) / 2;
    if (o.floor !== null) this.plane(TX[o.floor || 'floor'], x0, z0, x1, z1, 0, o.fs || 2, false);
    if (o.ceil !== null) this.b.box(this.cx, h + 0.05, this.cz, x1 - x0, 0.1, z1 - z0, o.ceil || 0xf3eee2);
  }
  inside(x, z, m = 0) {
    return x > this.x0 - m && x < this.x1 + m && z > this.z0 - m && z < this.z1 + m;
  }
  plane(tex, x0, z0, x1, z1, y, s) {
    const w = x1 - x0,
      d = z1 - z0,
      g = new T.PlaneGeometry(w, d);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / s, (uv.getY(i) * d) / s);
    const m = new T.Mesh(g, inkMat({ map: tex }));
    m.rotation.x = -Math.PI / 2;
    m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    this.g.add(m);
    return m;
  }
  col(x0, y0, z0, x1, y1, z1, o = {}) {
    const c = {
      x0: Math.min(x0, x1),
      x1: Math.max(x0, x1),
      y0,
      y1,
      z0: Math.min(z0, z1),
      z1: Math.max(z0, z1),
      on: true,
      room: this,
      ...o,
    };
    WORLD.cols.push(c);
    return c;
  }
  // axis 'x': wall runs along x at z=k. 'z': runs along z at x=k
  wall(ax, k, a, b, o = {}) {
    const h = o.h || this.h,
      t = o.t || 0.16,
      c = o.c || WALL,
      ops = (o.open || []).slice().sort((p, q) => p.a - q.a);
    let s = a;
    const id = nextId();
    const seg = (p, q, y0, y1) => {
      if (q - p < 0.01) return;
      const m = (p + q) / 2;
      if (o.tex && y1 - y0 > 0.5) {
        this.texBox(ax, k, p, q, y0, y1, t, o.tex, o.ts || 2);
      } else
        ax === 'x'
          ? this.b.box(m, (y0 + y1) / 2, k, q - p, y1 - y0, t, c, { id })
          : this.b.box(k, (y0 + y1) / 2, m, t, y1 - y0, q - p, c, { id });
      ax === 'x' ? this.col(p, y0, k - t / 2, q, y1, k + t / 2) : this.col(k - t / 2, y0, p, k + t / 2, y1, q);
    };
    for (const op of ops) {
      seg(s, op.a, 0, h);
      if ((op.h || 2.3) < h) seg(op.a, op.b, op.h || 2.3, h);
      if (op.y) seg(op.a, op.b, 0, op.y);
      s = op.b;
    }
    seg(s, b, 0, h);
    if (!o.nobase) {
      s = a;
      const base = (p, q) => {
        if (q - p < 0.05) return;
        ax === 'x'
          ? this.b.box((p + q) / 2, 0.06, k, q - p, 0.12, t + 0.05, o.base || GREY)
          : this.b.box(k, 0.06, (p + q) / 2, t + 0.05, 0.12, q - p, o.base || GREY);
      };
      for (const op of ops) {
        if (!op.y) {
          base(s, op.a);
          s = op.b;
        }
      }
      base(s, b);
    }
    return this;
  }
  texBox(ax, k, p, q, y0, y1, t, tex, s) {
    const w = q - p,
      h = y1 - y0;
    for (const sd of [1, -1]) {
      const g = new T.PlaneGeometry(w, h),
        uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / s, (uv.getY(i) * h + y0) / s);
      const m = new T.Mesh(g, inkMat({ map: tex }));
      ax === 'x'
        ? (m.position.set((p + q) / 2, (y0 + y1) / 2, k + (sd * t) / 2), (m.rotation.y = sd > 0 ? 0 : Math.PI))
        : (m.position.set(k + (sd * t) / 2, (y0 + y1) / 2, (p + q) / 2), (m.rotation.y = (sd * Math.PI) / 2));
      this.g.add(m);
    }
    const m = (p + q) / 2;
    ax === 'x'
      ? this.b.box(m, (y0 + y1) / 2, k, w, h, t - 0.02, 0xb86a4c)
      : this.b.box(k, (y0 + y1) / 2, m, t - 0.02, h, w, 0xb86a4c);
  }
  glass(ax, k, a, b, o = {}) {
    // framed, smashable glass partition
    const h = o.h || Math.min(this.h, 2.7),
      n = Math.max(1, Math.round((b - a) / (o.step || 1.5))),
      w = (b - a) / n,
      F = o.frame || 0x8d8b95;
    const bar = (u, y, lu, lh) =>
      ax === 'x' ? this.b.box(u, y, k, lu, lh, 0.07, F) : this.b.box(k, y, u, 0.07, lh, lu, F);
    if (h < this.h) {
      const m = (a + b) / 2,
        hh = this.h - h;
      ax === 'x'
        ? this.b.box(m, h + hh / 2, k, b - a, hh, 0.16, WALL)
        : this.b.box(k, h + hh / 2, m, 0.16, hh, b - a, WALL);
      ax === 'x' ? this.col(a, h, k - 0.08, b, this.h, k + 0.08) : this.col(k - 0.08, h, a, k + 0.08, this.h, b);
    }
    bar((a + b) / 2, 0.05, b - a, 0.1);
    bar((a + b) / 2, h - 0.03, b - a, 0.07);
    for (let i = 0; i <= n; i++) bar(a + i * w, h / 2, 0.06, h);
    for (let i = 0; i < n; i++) {
      const u = a + (i + 0.5) * w,
        m = panel(TX.glass, w - 0.06, h - 0.16, { id: 0 });
      m.position.set(ax === 'x' ? u : k, h / 2, ax === 'x' ? k : u);
      if (ax === 'z') m.rotation.y = Math.PI / 2;
      this.g.add(m);
      const see = !o.tough;
      const c =
        ax === 'x'
          ? this.col(u - w / 2, 0, k - 0.03, u + w / 2, h, k + 0.03, { see })
          : this.col(k - 0.03, 0, u - w / 2, k + 0.03, h, u + w / 2, { see });
      const br = {
        tough: o.tough,
        mesh: m,
        c,
        hp: 1,
        price: 780,
        name: 'Glass pane',
        kind: 'glass',
        pos: m.position.clone(),
        w,
        h,
        ax,
      };
      c.brk = br;
      WORLD.breaks.push(br);
    }
    return this;
  }
  put(x, z, ry, fn, c) {
    this.b.at(x, 0, z, ry, fn);
    if (c) {
      const q = Math.abs(Math.sin(ry)) > 0.7,
        w = q ? c.d : c.w,
        d = q ? c.w : c.d;
      const ox = c.ox ? (q ? 0 : c.ox) : 0;
      this.col(x + ox - w / 2, c.y || 0, z - d / 2, x + ox + w / 2, c.h, z + d / 2, { see: c.see });
    }
    return this;
  }
  breakable(x, y, z, ry, w, h, d, price, name, kind, fn, o = {}) {
    const m = batch(fn);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    this.g.add(m);
    const q = Math.abs(Math.sin(ry)) > 0.7,
      W = q ? d : w,
      D = q ? w : d;
    const c = this.col(x - W / 2, y, z - D / 2, x + W / 2, y + h, z + D / 2, { see: true, pass: o.pass });
    const br = {
      mesh: m,
      c,
      hp: o.hp || 1,
      price,
      name,
      kind,
      pos: new T.Vector3(x, y + h / 2, z),
      w,
      h,
      drop: o.drop,
    };
    c.brk = br;
    WORLD.breaks.push(br);
    return br;
  }
  sign(txt, x, y, z, ry, h, o = {}) {
    const { t, a } = textTex(txt, o);
    h *= 1.15 * txt.split('\n').length ** 0;
    const m = panel(t, h * a, h, { id: o.id ?? 0, unlit: o.unlit });
    m.position.set(x, y, z);
    m.rotation.y = ry;
    (o.parent || this.g).add(m);
    return m;
  }
  pic(tex, x, y, z, ry, w, h, o) {
    const m = panel(tex, w, h, o);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    this.g.add(m);
    return m;
  }
  shadow(x, z, w, d) {
    const m = panel(TX.shadow, w, d || w, { id: 0, unlit: 1 });
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.012, z);
    this.g.add(m);
    return m;
  }
  lights(n, ax = 'z') {
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      ax === 'z'
        ? this.b.box(this.cx, this.h - 0.05, lerp(this.z0, this.z1, t), 1.5, 0.08, 0.28, 0xffffff)
        : this.b.box(lerp(this.x0, this.x1, t), this.h - 0.05, this.cz, 0.28, 0.08, 1.5, 0xffffff);
    }
  }
  done() {
    this.g.add(this.b.mesh());
    this.b = null;
    return this;
  }
}

// ───────── props (origin on the floor, front faces +z) ─────────
const P = {
  desk:
    (w = 1.6, d = 0.8, c = 0xf4efe3) =>
    (b) => {
      b.box(0, 0.74, 0, w, 0.05, d, c);
      for (const s of [-1, 1]) b.box(s * (w / 2 - 0.05), 0.36, 0, 0.05, 0.72, d - 0.1, LG);
      b.box(0, 0.5, -d / 2 + 0.05, w - 0.1, 0.4, 0.03, LG);
    },
  drawers: (b) => {
    b.box(0, 0.3, 0, 0.45, 0.6, 0.55, 0xefe9da);
    for (let i = 0; i < 3; i++) {
      b.box(0, 0.12 + i * 0.18, 0.28, 0.4, 0.155, 0.02, 0xfaf6ea);
      b.box(0, 0.12 + i * 0.18, 0.3, 0.12, 0.02, 0.02, DGREY);
    }
  },
  monitor: (b) => {
    b.rbox(0, 0.33, 0, 0.62, 0.38, 0.04, 0.02, DGREY);
    b.box(0, 0.33, 0.024, 0.57, 0.33, 0.005, 0x9ed0d6);
    b.box(0, 0.1, -0.02, 0.05, 0.2, 0.03, DGREY);
    b.cyl(0, 0.01, 0, 0.12, 0.13, 0.02, DGREY);
  },
  imac: (b) => {
    b.rbox(0, 0.38, 0, 0.8, 0.5, 0.04, 0.02, 0xdedbe0);
    b.box(0, 0.41, 0.024, 0.75, 0.4, 0.005, 0x2d2b36);
    b.box(0, 0.07, -0.06, 0.2, 0.16, 0.02, 0xcfccd2, { rx: 0.3 });
    b.box(0, 0.01, 0, 0.26, 0.015, 0.22, 0xdedbe0);
  },
  chair:
    (c = DGREY) =>
    (b) => {
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        b.rod([0, 0.1, 0], [Math.sin(a) * 0.3, 0.05, Math.cos(a) * 0.3], 0.02, DGREY);
        b.sph(Math.sin(a) * 0.3, 0.04, Math.cos(a) * 0.3, 0.04, INK);
      }
      b.cyl(0, 0.27, 0, 0.03, 0.03, 0.34, GREY);
      b.rbox(0, 0.47, 0, 0.5, 0.5, 0.09, 0.1, c, { rx: Math.PI / 2 });
      b.rbox(0, 0.86, -0.24, 0.46, 0.6, 0.07, 0.1, c, { rx: -0.12 });
      for (const s of [-1, 1]) {
        b.box(s * 0.29, 0.6, 0, 0.04, 0.22, 0.05, DGREY);
        b.box(s * 0.29, 0.71, 0.02, 0.06, 0.03, 0.28, DGREY);
      }
    },
  chair4:
    (c = 0x3f6fb8) =>
    (b) => {
      for (const [x, z] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ])
        b.rod([x * 0.2, 0, z * 0.2], [x * 0.18, 0.45, z * 0.18], 0.015, GREY);
      b.rbox(0, 0.46, 0, 0.46, 0.44, 0.05, 0.08, c, { rx: Math.PI / 2 });
      b.rbox(0, 0.74, -0.22, 0.44, 0.3, 0.04, 0.08, c, { rx: -0.1 });
      for (const s of [-1, 1]) b.rod([s * 0.19, 0.45, -0.2], [s * 0.19, 0.7, -0.24], 0.014, GREY);
    },
  sofa:
    (w = 1.9, c = 0x9aa08a) =>
    (b) => {
      b.rbox(0, 0.24, 0.02, w, 0.3, 0.8, 0.08, c);
      b.rbox(0, 0.6, -0.32, w, 0.6, 0.2, 0.09, c);
      for (const s of [-1, 1]) b.rbox(s * (w / 2 - 0.09), 0.42, 0.02, 0.18, 0.5, 0.8, 0.07, c);
      const n = Math.round(w / 0.85);
      for (let i = 0; i < n; i++) {
        const cw = (w - 0.4) / n;
        b.rbox(-w / 2 + 0.2 + cw * (i + 0.5), 0.44, 0.08, cw - 0.02, 0.14, 0.62, 0.05, 0xabb19c);
      }
      for (const s of [-1, 1]) b.box(s * (w / 2 - 0.15), 0.05, 0.2, 0.05, 0.1, 0.05, DGREY);
    },
  ottoman:
    (r, c, h = 0.42) =>
    (b) => {
      b.cyl(0, h / 2, 0, r, r * 0.96, h, c, { seg: 22 });
      b.cyl(0, h + 0.015, 0, r * 0.93, r, 0.05, c, { seg: 22 });
      b.cyl(0, 0.03, 0, r * 0.85, r * 0.85, 0.06, INK, { seg: 18 });
    },
  roundTable:
    (r = 0.55, h = 0.4, c = INK) =>
    (b) => {
      b.cyl(0, h, 0, r, r, 0.03, c, { seg: 24 });
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1;
        b.rod(
          [Math.sin(a) * r * 0.7, 0, Math.cos(a) * r * 0.7],
          [Math.sin(a) * r * 0.4, h, Math.cos(a) * r * 0.4],
          0.016,
          DGREY,
        );
      }
      b.box(0.1, h + 0.02, 0.05, 0.2, 0.01, 0.28, 0xf2e6c8, { ry: 0.4 });
      b.box(-0.2, h + 0.02, -0.1, 0.2, 0.01, 0.28, 0x8fc1d4, { ry: -0.5 });
    },
  table:
    (w, d, c = WOOD, h = 0.75) =>
    (b) => {
      b.box(0, h - 0.025, 0, w, 0.05, d, c);
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          b.box(x * (w / 2 - 0.08), (h - 0.05) / 2, z * (d / 2 - 0.08), 0.06, h - 0.05, 0.06, GREY);
    },
  palm: (b) => {
    b.cyl(0, 0.2, 0, 0.24, 0.18, 0.4, 0xfaf6ec, { seg: 18 });
    b.cyl(0, 0.4, 0, 0.21, 0.21, 0.02, 0x6b4a35);
    for (let i = 0; i < 4; i++)
      b.rod([rnd(-0.05, 0.05), 0.4, rnd(-0.05, 0.05)], [rnd(-0.1, 0.1), 0.95, rnd(-0.1, 0.1)], 0.018, 0x8a7a45);
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4,
        L = rnd(0.55, 0.85),
        up = rnd(0.35, 0.8),
        p = [0, rnd(0.8, 1), 0],
        m = [Math.sin(a) * L * 0.6, p[1] + up, Math.cos(a) * L * 0.6],
        e = [Math.sin(a) * L, p[1] + up * 0.65, Math.cos(a) * L];
      b.rod(p, m, 0.012, 0x4f7d3c);
      b.rod(m, e, 0.01, 0x4f7d3c);
      for (let k = 1; k < 6; k++) {
        const t = k / 6,
          x = lerp(p[0], k > 3 ? e[0] : m[0], t),
          q = k <= 3 ? t * 2 : (t - 0.5) * 2,
          A = k <= 3 ? p : m,
          B = k <= 3 ? m : e;
        const c = [lerp(A[0], B[0], q), lerp(A[1], B[1], q), lerp(A[2], B[2], q)];
        for (const s of [-1, 1])
          b.rod(
            c,
            [c[0] + Math.cos(a) * s * 0.17, c[1] - 0.07, c[2] - Math.sin(a) * s * 0.17],
            0.012,
            pick([0x5f9447, 0x6ea653]),
            { rt: 0.002, seg: 4 },
          );
      }
    }
  },
  plant: (b) => {
    b.cyl(0, 0.09, 0, 0.1, 0.07, 0.18, 0xc9704c, { seg: 12 });
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4,
        r = rnd(0.1, 0.22);
      b.sph(Math.sin(a) * r, rnd(0.22, 0.46), Math.cos(a) * r, rnd(0.05, 0.09), pick([0x5f9447, 0x7db05a, 0x8cba62]), {
        sy: 0.5,
        seg: 8,
      });
    }
  },
  bin: (c) => (b) => {
    b.box(0, 0.4, 0, 0.42, 0.78, 0.42, c);
    b.box(0, 0.8, 0, 0.46, 0.05, 0.46, c);
    b.box(0, 0.83, 0, 0.22, 0.02, 0.22, INK);
    b.box(0, 0.45, 0.215, 0.2, 0.2, 0.005, 0xfdfbf4);
  },
  box:
    (w = 0.5, h = 0.4, d = 0.4, c = 0xcfa36d) =>
    (b) => {
      b.box(0, h / 2, 0, w, h, d, c);
      b.box(0, h + 0.003, 0, w, 0.004, 0.07, 0xe9d3a6);
      b.box(0, h / 2, d / 2 + 0.003, 0.07, h, 0.004, 0xe9d3a6);
    },
  gift: (w, h, c, r) => (b) => {
    b.box(0, h / 2, 0, w, h, w, c);
    b.box(0, h / 2, 0, w + 0.01, h + 0.01, 0.06, r);
    b.box(0, h / 2, 0, 0.06, h + 0.01, w + 0.01, r);
    b.tor(-0.06, h + 0.05, 0, 0.06, 0.016, r, { ry: 0.5 });
    b.tor(0.06, h + 0.05, 0, 0.06, 0.016, r, { ry: -0.5 });
  },
  whiteboard: (b) => {
    for (const s of [-1, 1]) {
      b.box(s * 1, 0.9, 0, 0.05, 1.8, 0.05, GREY);
      b.box(s * 1, 0.04, 0, 0.05, 0.05, 0.55, GREY);
    }
    b.box(0, 1.3, -0.03, 2.02, 1.05, 0.04, LG);
  },
  shelf:
    (w = 1.1, h = 1.9) =>
    (b) => {
      for (const s of [-1, 1]) b.box((s * w) / 2, h / 2, 0, 0.04, h, 0.42, DGREY);
      b.box(0, h / 2, -0.2, w, h, 0.02, 0x55535e);
      for (let i = 0; i < 5; i++) {
        const y = 0.08 + (i * (h - 0.12)) / 4;
        b.box(0, y, 0, w, 0.03, 0.42, GREY);
        if (i < 4)
          for (let k = 0; k < 4; k++)
            b.box(
              -w / 2 + 0.15 + k * 0.26 + rnd(-0.03, 0.03),
              y + 0.08,
              0,
              rnd(0.12, 0.22),
              rnd(0.08, 0.22),
              0.28,
              pick([0x5fa8d8, 0xf1ecdd, 0xd98b5f, 0x9ac0a8, 0xe8d08a]),
            );
      }
    },
  books:
    (w = 1.4) =>
    (b) => {
      b.box(0, 0.95, 0, w, 1.9, 0.34, 0xefe6d2);
      for (let r = 0; r < 4; r++) {
        b.box(0, 0.28 + r * 0.46, 0.03, w - 0.1, 0.4, 0.3, 0x8b7a5d);
        let x = -w / 2 + 0.08;
        while (x < w / 2 - 0.12) {
          const t = rnd(0.04, 0.08),
            h = rnd(0.24, 0.37);
          b.box(
            x + t / 2,
            0.09 + r * 0.46 + h / 2,
            0.08,
            t,
            h,
            0.24,
            pick([RED, TEAL, YEL, 0x6f9a66, 0x7a5d9a, 0xe9dfc8, 0x3d5a8c]),
          );
          x += t + 0.006;
        }
      }
    },
  xmas: (b) => {
    b.cyl(0, 0.18, 0, 0.06, 0.07, 0.36, 0x7a5534);
    for (let i = 0; i < 6; i++) {
      const y = 0.45 + i * 0.33,
        r = 0.82 - i * 0.125;
      b.cone(0, y + 0.12, 0, r, 0.52, i % 2 ? 0x3f7a4a : 0x4b8a55, { seg: 11, ry: i });
    }
    for (let i = 0; i < 34; i++) {
      const t = i / 34,
        a = i * 2.4,
        y = 0.42 + t * 1.75,
        r = 0.8 - t * 0.68;
      b.sph(Math.sin(a) * r, y, Math.cos(a) * r, 0.045, pick([RED, YEL, 0xd9e6ee, RED, 0x4a7fc0]), { seg: 8 });
    }
  },
  railing: (w) => (b) => {
    const n = Math.round(w / 1.1);
    for (let i = 0; i <= n; i++) b.box(-w / 2 + (i * w) / n, 0.5, 0, 0.04, 1, 0.04, GREY);
    for (const y of [0.3, 0.55, 0.8]) b.box(0, y, 0, w, 0.02, 0.02, GREY);
    b.box(0, 1.02, 0, w, 0.05, 0.07, DGREY);
  },
  coffee: (b) => {
    b.rbox(0, 0.75, 0, 0.6, 1.5, 0.55, 0.05, 0x7a3d35);
    b.box(0, 1.1, 0.28, 0.5, 0.55, 0.02, 0xf2e3c8);
    b.box(0, 0.6, 0.27, 0.36, 0.3, 0.04, INK);
    b.cyl(0, 0.5, 0.28, 0.045, 0.035, 0.1, 0xfdfbf4);
  },
  toilet: (b) => {
    b.rbox(0, 0.58, -0.28, 0.42, 0.46, 0.2, 0.04, 0xffffff);
    b.cyl(0, 0.2, 0.05, 0.2, 0.15, 0.4, 0xffffff);
    b.cyl(0, 0.42, 0.08, 0.24, 0.2, 0.06, 0xffffff, { seg: 18 });
    b.cyl(0, 0.455, 0.08, 0.16, 0.16, 0.01, 0x9fc6d2, { seg: 16 });
    b.rbox(0, 0.66, -0.15, 0.38, 0.44, 0.04, 0.12, 0xffffff, { rx: -0.15 });
    b.box(0, 0.83, -0.28, 0.1, 0.03, 0.06, GREY);
  },
  bed: (b) => {
    b.box(0, 0.2, 0, 1.5, 0.3, 2, 0xd9cdb8);
    b.rbox(0, 0.42, 0.1, 1.52, 1.85, 0.25, 0.12, 0xffffff, { rx: Math.PI / 2 });
    for (const s of [-1, 1]) b.rbox(s * 0.36, 0.6, -0.75, 0.62, 0.38, 0.15, 0.1, 0xf1ece0, { rx: -1.2 });
    b.box(0, 0.5, -1, 1.6, 1, 0.08, 0xb59b76);
  },
  counter: (w) => (b) => {
    b.box(0, 0.44, 0, w, 0.84, 0.62, 0x5d5b68);
    b.box(0, 0.89, 0.01, w + 0.04, 0.05, 0.66, 0xf4f0e6);
    const n = Math.round(w / 0.6);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / n;
      b.box(x, 0.46, 0.315, w / n - 0.03, 0.76, 0.02, 0x6c6a77);
      b.box(x, 0.78, 0.335, 0.2, 0.02, 0.02, INK);
    }
  },
  fridge: (b) => {
    b.rbox(0, 0.98, 0, 0.75, 1.95, 0.7, 0.05, 0x7d7b88);
    b.box(0, 1.3, 0.36, 0.7, 0.015, 0.01, INK);
    for (const y of [1.05, 1.55]) b.box(-0.28, y, 0.38, 0.03, 0.32, 0.04, 0xd9d6dc);
  },
  lampHang: (y, h) => (b) => {
    b.rod([0, y, 0], [0, h, 0], 0.008, INK);
    b.cone(0, y, 0, 0.22, 0.18, 0xf7f2e4, { seg: 16 });
    b.sph(0, y - 0.07, 0, 0.06, 0xfff3b0);
  },
  street: (b) => {
    b.cyl(0, 1.7, 0, 0.04, 0.07, 3.4, DGREY);
    b.rod([0, 3.35, 0], [0, 3.5, 0.7], 0.035, DGREY);
    b.box(0, 3.46, 0.8, 0.24, 0.1, 0.4, 0xfff0b0);
  },
  tripod: (b) => {
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1;
      b.rod([Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35], [0, 0.7, 0], 0.014, INK);
    }
    b.cyl(0, 1.1, 0, 0.015, 0.015, 0.9, INK);
    b.box(0, 1.58, 0, 0.25, 0.12, 0.1, DGREY);
  },
  opTable: (b) => {
    b.box(0, 0.42, 0, 2.2, 0.8, 0.8, 0x7fc7c0);
    b.box(0, 0.84, 0, 2.3, 0.06, 0.9, 0x93d6cf);
    for (let i = 0; i < 8; i++) b.box(-1.05 + i * 0.3, 0.3, 0.41, 0.02, 0.55, 0.02, 0x5fa79f);
  },
};
