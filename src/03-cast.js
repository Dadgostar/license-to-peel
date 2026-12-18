// ───────── cast: robots are friends, humans are cartoons ─────────
const bananaGeo = (() => {
  let c;
  return () => {
    if (c) return c;
    const P = [],
      N = [],
      I = [],
      R = 12,
      S = 6,
      rad = 0.17,
      prof = [0.012, 0.014, 0.02, 0.034, 0.04, 0.043, 0.043, 0.041, 0.036, 0.026, 0.014, 0.011, 0.008];
    for (let i = 0; i <= R; i++) {
      const a = lerp(-1.02, 1.02, i / R),
        cx = Math.sin(a) * rad,
        cy = -Math.cos(a) * rad + rad * 0.78,
        r = prof[i];
      for (let j = 0; j < S; j++) {
        const b = (j / S) * 6.283,
          u = Math.cos(b),
          w = Math.sin(b);
        const nx = Math.sin(a) * u,
          ny = -Math.cos(a) * u;
        P.push(cx + nx * r, cy + ny * r, w * r);
        N.push(nx, ny, w);
      }
    }
    for (let i = 0; i < R; i++)
      for (let j = 0; j < S; j++) {
        const a = i * S + j,
          b = i * S + ((j + 1) % S);
        I.push(a, b, a + S, b, b + S, a + S);
      }
    c = new T.BufferGeometry();
    c.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3));
    c.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3));
    c.setIndex(I);
    return c;
  };
})();
// banana lies along X, curved upward at both ends
function addBanana(b, x, y, z, s = 1, o = {}) {
  const r = [o.rx || 0, o.ry || 0, o.rz || 0];
  b.at(x, y, z, r, (q) => {
    const id = nextId();
    q.geo(bananaGeo(), 0, 0, 0, o.c || YEL, { sx: s, sy: s, sz: s, id });
    q.sph(-0.148 * s, 0.045 * s, 0, 0.014 * s, 0x5a4522, { seg: 6 });
    q.rod([0.145 * s, 0.043 * s, 0], [0.175 * s, 0.08 * s, 0], 0.011 * s, 0x7a6a25, { seg: 6 });
    for (let i = 0; i < 4; i++)
      q.sph(
        (i - 1.5) * 0.06 * s,
        (-0.076 + Math.abs(i - 1.5) * 0.012) * s,
        (i % 2 ? 0.022 : -0.02) * s,
        0.009 * s,
        0x8a6a22,
        { seg: 5, id },
      );
  });
}

const faceCache = {};
function faceTex(kind, open, blink) {
  const k = kind + open + blink;
  return (faceCache[k] ||= canvasTex(256, 176, (g, w, h) => {
    const [bg, fg] = {
      temi: ['#23245c', '#e9f7ff'],
      cute: ['#fbf3f4', '#2b2634'],
      blue: ['#8fb9d6', '#ffffff'],
      sheriff: ['#f4f6fb', '#23232f'],
      nyam: ['#4fa9cf', '#ffffff'],
    }[kind];
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = fg;
    g.fillStyle = fg;
    if (kind === 'temi') {
      g.lineWidth = 9;
      g.strokeStyle = '#7d5cff';
      g.beginPath();
      g.roundRect(22, 18, 212, 140, 44);
      g.stroke();
      g.strokeStyle = '#4fd3ff';
      g.beginPath();
      g.roundRect(30, 26, 196, 124, 38);
      g.stroke();
      g.strokeStyle = fg;
    }
    const ey = kind === 'cute' ? 74 : 72,
      ew = { temi: 22, cute: 18, blue: 20, sheriff: 14, nyam: 22 }[kind],
      eh = kind === 'cute' ? 22 : 30;
    for (const s of [-1, 1]) {
      const x = 128 + s * 44;
      if (blink) g.fillRect(x - ew, ey - 3, ew * 2, 7);
      else {
        g.beginPath();
        kind === 'cute' || kind === 'sheriff'
          ? g.ellipse(x, ey, ew, eh, 0, 0, 7)
          : g.roundRect(x - ew * 0.8, ey - eh * 0.7, ew * 1.6, eh * 1.4, 10);
        g.fill();
      }
      if (kind === 'cute') {
        g.lineWidth = 6;
        for (const q of [-1, 0, 1]) {
          g.beginPath();
          g.moveTo(x + q * 10, ey - 18);
          g.lineTo(x + q * 18, ey - 34);
          g.stroke();
        }
        g.fillStyle = '#ff9bb0';
        g.beginPath();
        g.arc(x + s * 26, 112, 13, 0, 7);
        g.fill();
        g.fillStyle = fg;
      }
      if (kind === 'sheriff') {
        g.lineWidth = 8;
        g.beginPath();
        g.arc(x, ey, 34, 0, 7);
        g.stroke();
      }
    }
    if (kind === 'sheriff') {
      g.beginPath();
      g.moveTo(118, ey);
      g.lineTo(138, ey);
      g.stroke();
    }
    g.lineWidth = 9;
    g.strokeStyle = fg;
    g.beginPath();
    if (open) {
      g.ellipse(128, 124, 20, 13, 0, 0, 7);
      g.fill();
    } else {
      g.moveTo(98, 116);
      g.quadraticCurveTo(128, 142, 158, 116);
      g.stroke();
    }
    g.strokeStyle = INKC;
    g.lineWidth = 8;
    g.strokeRect(2, 2, w - 4, h - 4);
  }));
}
class Robot {
  constructor(name) {
    this.name = name;
    this.root = new T.Group();
    this.t = rnd(9);
    this.talk = 0;
    this.parts = {};
    this.yaw = 0;
    this.blink = 0;
  }
  add(k, fn, x = 0, y = 0, z = 0, parent) {
    const m = batch(fn);
    m.position.set(x, y, z);
    (parent || this.root).add(m);
    if (k) this.parts[k] = m;
    return m;
  }
  screen(kind, w, h, x, y, z, rx, parent) {
    const m = panel(faceTex(kind, 0, 0), w, h, { unlit: 1 });
    m.position.set(x, y, z);
    m.rotation.x = rx || 0;
    (parent || this.root).add(m);
    this.face = { m, kind };
    return m;
  }
  update(dt, look) {
    this.t += dt;
    this.talk = Math.max(0, this.talk - dt);
    if (this.face) {
      this.blink -= dt;
      if (this.blink < -rnd(2, 5)) this.blink = 0.13;
      this.face.m.material.uniforms.uMap.value = faceTex(
        this.face.kind,
        this.talk > 0 && ((this.t * 9) | 0) % 2 ? 1 : 0,
        this.blink > 0 ? 1 : 0,
      );
    }
    if (look && !this.fixed) {
      const d = Math.atan2(look.x - this.root.position.x, look.z - this.root.position.z);
      let e = d - this.root.rotation.y;
      e = Math.atan2(Math.sin(e), Math.cos(e));
      this.root.rotation.y += e * Math.min(1, dt * 3);
    }
    this.anim && this.anim(this.t, dt, this.talk > 0);
  }
}
const beret = (b, y, c, r = 0.16) => {
  b.sph(0.03, y, 0, r, c, { sy: 0.38, rz: -0.12 });
  b.cyl(0, y - 0.03, 0, r * 0.8, r * 0.8, 0.03, INK, { seg: 16 });
  b.cyl(0.05, y + r * 0.4, 0, 0.008, 0.008, 0.04, INK, { seg: 6 });
};
const lathe = (k, pts) =>
  cg('l' + k, () => {
    const g = new T.LatheGeometry(
      pts.map((p) => new T.Vector2(p[0], p[1])),
      22,
    );
    return g;
  });
const ROBOTS = {
  temi(o = {}) {
    const r = new Robot('Temi'),
      c = o.dark ? DGREY : 0xfbf8f0;
    r.add(0, (b) => {
      b.rbox(0, 0.12, 0.02, 0.4, 0.5, 0.18, 0.12, c, { rx: Math.PI / 2 });
      b.cyl(-0.2, 0.08, 0, 0.08, 0.08, 0.05, INK, { rz: Math.PI / 2 });
      b.cyl(0.2, 0.08, 0, 0.08, 0.08, 0.05, INK, { rz: Math.PI / 2 });
      b.box(0, 0.23, 0.1, 0.18, 0.03, 0.18, INK);
      b.tor(0, 0.28, 0.1, 0.05, 0.012, INK);
      b.box(0, 0.55, -0.1, 0.2, 0.72, 0.1, c, { rx: -0.1 });
      b.box(0, 0.85, -0.06, 0.34, 0.03, 0.24, c);
      b.box(0, 1, -0.13, 0.06, 0.3, 0.05, INK);
    });
    const h = r.add(
      'head',
      (b) => {
        b.rbox(0, 0, 0, 0.46, 0.31, 0.03, 0.03, INK);
      },
      0,
      1.2,
      -0.06,
    );
    h.rotation.x = -0.22;
    r.screen(o.cute ? 'cute' : 'temi', 0.42, 0.27, 0, 0, 0.02, 0, h);
    r.anim = (t, dt, k) => {
      h.rotation.z = Math.sin(t * (k ? 7 : 1.3)) * (k ? 0.07 : 0.03);
      r.root.position.y = 0;
    };
    r.h = 1.5;
    return r;
  },
  stretch() {
    const r = new Robot('Q');
    r.add(0, (b) => {
      b.rbox(0, 0.11, 0, 0.36, 0.34, 0.16, 0.06, INK, { rx: Math.PI / 2 });
      for (const s of [-1, 1]) b.cyl(s * 0.19, 0.06, 0.05, 0.06, 0.06, 0.03, DGREY, { rz: Math.PI / 2 });
      b.cyl(0, 0.78, -0.06, 0.032, 0.032, 1.3, 0x2c2a35);
    });
    r.add(
      'head',
      (b) => {
        b.box(0, 0, 0, 0.26, 0.09, 0.09, 0x34323e);
        b.cyl(-0.06, 0, 0.05, 0.025, 0.025, 0.02, 0xd8e8ee, { rx: Math.PI / 2 });
        b.cyl(0.02, 0, 0.05, 0.025, 0.025, 0.02, 0xd8e8ee, { rx: Math.PI / 2 });
        b.rod([0.1, -0.02, 0.03], [0.1, -0.1, 0.05], 0.008, INK);
        b.cap(0.1, -0.2, 0.05, 0.055, 0.1, 0x8fa394);
        b.cap(0.1, -0.2, 0.075, 0.04, 0.09, INK);
        for (const y of [-0.15, -0.2, -0.25])
          b.cyl(0.1, y, 0.115, 0.017, 0.017, 0.012, 0xcfe0e6, { rx: Math.PI / 2, seg: 8 });
      },
      0,
      1.46,
      -0.03,
    );
    const a = r.add(
      'arm',
      (b) => {
        b.box(0, 0, -0.02, 0.12, 0.14, 0.12, 0x34323e);
        b.box(-0.2, 0, 0.04, 0.34, 0.06, 0.06, 0x55535e);
        b.box(-0.42, 0, 0.04, 0.2, 0.045, 0.045, GREY);
        b.box(-0.55, 0, 0.04, 0.08, 0.08, 0.08, INK);
        for (const s of [-1, 1]) {
          b.rod([-0.58, 0, 0.04], [-0.68, s * 0.07, 0.04], 0.009, 0xe9e5da);
          b.rod([-0.68, s * 0.07, 0.04], [-0.78, s * 0.025, 0.04], 0.009, 0xe9e5da);
          b.sph(-0.78, s * 0.025, 0.04, 0.022, INK, { seg: 8 });
        }
      },
      0,
      0.8,
      0,
    );
    const cro = r.add('cro', (b) => b.cap(0, 0, 0, 0.03, 0.06, 0xd89a45, { rz: Math.PI / 2 }), -0.79, 0, 0.04, a);
    r.anim = (t, dt, k) => {
      a.position.y = 0.85 + Math.sin(t * 0.5) * 0.22;
      r.parts.head.rotation.y = Math.sin(t * 0.8) * 0.25;
      r.parts.head.rotation.x = k ? Math.sin(t * 9) * 0.09 : 0;
    };
    r.h = 1.75;
    return r;
  },
  tibi(o = {}) {
    const dabo = o.dabo,
      r = new Robot(dabo ? 'Dabo' : 'Tibi'),
      c = dabo ? 0xf08a35 : 0x3567c9;
    r.add(0, (b) => {
      b.cyl(0, 0.12, 0, 0.42, 0.4, 0.2, c, { seg: 24 });
      b.cyl(0, 0.27, 0, 0.43, 0.43, 0.1, 0xfbf8f0, { seg: 24 });
      b.geo(
        lathe('bell', [
          [0.43, 0],
          [0.44, 0.12],
          [0.4, 0.32],
          [0.31, 0.58],
          [0.22, 0.8],
          [0.14, 0.92],
          [0.08, 0.95],
        ]),
        0,
        0.32,
        0,
        0xfdfaf2,
      );
      for (let i = 0; i < 16; i++) {
        const a = (i / 15 - 0.5) * 1.9,
          q = 0.43;
        b.sph(Math.sin(a) * q, 0.42 + (i % 3) * 0.05, Math.cos(a) * q, 0.016, INK, { seg: 6 });
      }
      b.rbox(0, 0.84, 0.35, 0.3, 0.24, 0.04, 0.03, c, { rx: -0.42 });
      b.box(0, 0.845, 0.37, 0.24, 0.18, 0.02, 0x2a2d40, { rx: -0.42 });
      b.cyl(0, 1.3, 0, 0.06, 0.07, 0.08, INK);
    });
    const h = r.add(
      'head',
      (b) => {
        b.sph(0, 0.13, 0, 0.17, 0xfdfaf2, { sy: 1.02 });
        for (const s of [-1, 1]) {
          b.sph(s * 0.065, 0.15, 0.145, 0.034, 0x7d8a6a, { sy: 1.5, sz: 0.5, seg: 10 });
          b.sph(s * 0.065, 0.15, 0.16, 0.018, INK, { sy: 1.5, sz: 0.5, seg: 8 });
          b.cyl(s * 0.165, 0.12, 0, 0.05, 0.05, 0.04, dabo ? c : 0xe6e2d8, { rz: Math.PI / 2 });
        }
        b.box(0, 0.045, 0.15, 0.06, 0.012, 0.02, GREY);
        if (dabo) {
          b.sph(0, 0.22, -0.01, 0.155, 0x7d8a5c, { sy: 0.62 });
          b.box(0, 0.215, 0.15, 0.22, 0.015, 0.14, 0x69754c);
          for (let i = 0; i < 7; i++)
            b.sph(
              Math.sin(i * 2) * 0.1,
              0.27 + (i % 2) * 0.02,
              Math.cos(i * 2) * 0.1,
              0.035,
              pick([0x5a6340, 0xa5a077]),
              { sy: 0.5, seg: 6 },
            );
        } else {
          b.cyl(0, 0.34, 0, 0.085, 0.105, 0.13, 0xb32d35);
          b.rod([0, 0.405, 0], [0.09, 0.38, 0.05], 0.007, INK);
          b.rod([0.09, 0.38, 0.05], [0.095, 0.3, 0.055], 0.012, YEL);
        }
      },
      0,
      1.33,
      0,
    );
    for (const s of [-1, 1])
      r.add(
        s < 0 ? 'aR' : 'aL',
        (b) => {
          b.sph(0, 0, 0, 0.07, 0xe6e2d8);
          b.cap(s * 0.06, -0.16, 0.02, 0.06, 0.2, 0xfdfaf2, { rz: s * 0.3 });
          b.sph(s * 0.1, -0.33, 0.05, 0.05, 0xfdfaf2, { sy: 1.3 });
        },
        s * 0.27,
        1.08,
        0,
      );
    r.anim = (t, dt, k) => {
      h.rotation.y = Math.sin(t * 0.7) * 0.25;
      h.rotation.z = Math.sin(t * 1.1) * 0.07;
      const q = k ? Math.sin(t * 8) * 0.5 : 0;
      r.parts.aL.rotation.x = -0.2 - (k ? 0.7 : 0) + q;
      r.parts.aR.rotation.x = -0.2 - (k ? 0.4 : 0) - q;
    };
    r.h = 1.95;
    return r;
  },
  ivo() {
    const r = new Robot('IVO');
    r.add(0, (b) => {
      b.rbox(0, 0.14, 0, 0.6, 0.55, 0.24, 0.1, INK, { rx: Math.PI / 2 });
      b.cyl(0, 0.55, 0, 0.13, 0.17, 0.65, 0x34323e);
      b.rbox(0, 1.06, 0, 0.42, 0.42, 0.26, 0.09, 0x3c3a47);
      b.rbox(0, 1.1, 0.14, 0.3, 0.2, 0.03, 0.02, 0xfdfaf2);
      b.cyl(0, 1.31, 0, 0.05, 0.06, 0.1, INK);
    });
    r.pnl = panel(
      canvasTex(256, 170, (g) => {
        g.fillStyle = '#b9eab4';
        g.fillRect(0, 0, 256, 170);
        g.fillStyle = '#2d8a4b';
        [90, 60, 110, 130, 80, 120, 50].forEach((h, i) => g.fillRect(22 + i * 32, 150 - h, 20, h));
      }),
      0.27,
      0.17,
      { unlit: 1 },
    );
    r.pnl.position.set(0, 1.1, 0.162);
    r.root.add(r.pnl);
    const h = r.add(
      'head',
      (b) => {
        b.sph(0, 0.12, 0, 0.18, 0xfbf4e2, { sx: 1.18, sy: 0.9 });
        b.sph(0, 0.12, 0.035, 0.163, 0xefe2c4, { sx: 1.12, sy: 0.8 });
        for (const s of [-1, 1]) {
          b.sph(s * 0.085, 0.12, 0.19, 0.025, INK, { sy: 1.25, sz: 0.4, seg: 10 });
          b.cyl(s * 0.2, 0.12, 0, 0.075, 0.075, 0.05, 0x34323e, { rz: Math.PI / 2 });
        }
        b.box(0, 0.19, 0.18, 0.14, 0.012, 0.02, INK, { rx: -0.3 });
        beret(b, 0.28, 0x23222b, 0.18);
      },
      0,
      1.36,
      0,
    );
    for (const s of [-1, 1])
      r.add(
        s < 0 ? 'aR' : 'aL',
        (b) => {
          b.sph(0, 0, 0, 0.075, 0xfbf4e2);
          b.cap(s * 0.02, -0.15, 0, 0.05, 0.18, 0x34323e);
          b.sph(s * 0.02, -0.3, 0, 0.055, 0xfbf4e2);
          b.cap(s * 0.02, -0.35, 0.12, 0.04, 0.16, 0x34323e, { rx: 1.3 });
          b.sph(s * 0.02, -0.37, 0.26, 0.05, 0xfbf4e2);
          for (const q of [-1, 0, 1]) b.cap(s * 0.02 + q * 0.022, -0.375, 0.31, 0.012, 0.05, INK, { rx: 1.5 });
        },
        s * 0.29,
        1.2,
        0,
      );
    r.anim = (t, dt, k) => {
      h.rotation.y = Math.sin(t * 0.5) * 0.2;
      h.rotation.x = k ? Math.sin(t * 6) * 0.05 : 0;
      r.parts.aR.rotation.x = k ? -0.4 + Math.sin(t * 5) * 0.35 : 0;
    };
    r.h = 1.95;
    return r;
  },
  tiago() {
    const r = new Robot('Sheriff TIAGo');
    r.add(0, (b) => {
      b.cyl(0, 0.14, 0, 0.3, 0.32, 0.24, 0xfbf8f0, { seg: 22 });
      b.cyl(0, 0.05, 0, 0.33, 0.33, 0.06, INK, { seg: 22 });
      b.rbox(0, 0.6, -0.02, 0.28, 0.75, 0.24, 0.07, 0xfbf8f0);
      b.rbox(0, 1.05, 0, 0.4, 0.3, 0.26, 0.08, 0xfbf8f0);
      b.box(0, 1.02, 0.135, 0.2, 0.06, 0.01, TEAL);
      b.cyl(0, 1.24, 0, 0.05, 0.06, 0.1, INK);
      b.tor(0.12, 1.13, 0.14, 0.035, 0.008, YEL);
      b.cyl(0, 0.68, 0.11, 0.15, 0.15, 0.05, 0x7a5534);
    });
    const h = r.add(
      'head',
      (b) => {
        b.rbox(0, 0.12, 0, 0.32, 0.27, 0.22, 0.06, 0xfbf8f0);
        const id = nextId();
        b.cyl(0, 0.275, 0, 0.34, 0.34, 0.025, 0x8a5d35, { seg: 22, id });
        b.cyl(0, 0.36, 0, 0.12, 0.15, 0.17, 0x8a5d35, { seg: 14 });
        b.cyl(0, 0.3, 0, 0.155, 0.155, 0.035, INK);
        for (let i = 0; i < 5; i++) {
          const a = i * 1.257;
          b.cone(Math.sin(a) * 0.025, 0.37 + Math.cos(a) * 0.025, 0.14, 0.014, 0.05, YEL, { seg: 3, rz: -a });
        }
      },
      0,
      1.3,
      0,
    );
    r.screen('sheriff', 0.26, 0.19, 0, 0.11, 0.125, 0, h);
    for (const s of [-1, 1])
      r.add(
        s < 0 ? 'aR' : 'aL',
        (b) => {
          b.sph(0, 0, 0, 0.07, 0xfbf8f0);
          b.cap(0, -0.14, 0, 0.05, 0.16, 0x34323e);
          b.sph(0, -0.27, 0, 0.05, 0xfbf8f0);
          b.cap(0, -0.31, 0.11, 0.042, 0.15, 0xfbf8f0, { rx: 1.25 });
          b.box(0, -0.34, 0.25, 0.07, 0.06, 0.08, INK);
        },
        s * 0.26,
        1.12,
        0,
      );
    r.anim = (t, dt, k) => {
      h.rotation.y = Math.sin(t * 0.6) * 0.15;
      h.rotation.z = Math.sin(t * 0.9) * 0.08;
      r.parts.aR.rotation.x = k ? -0.9 + Math.sin(t * 6) * 0.3 : -0.1;
      r.parts.aL.rotation.z = 0.25;
    };
    r.h = 2;
    return r;
  },
  tiago2() {
    const r = new Robot('TIAGo 2');
    r.add(0, (b) => {
      b.cyl(0, 0.14, 0, 0.28, 0.3, 0.24, 0x34323e, { seg: 22 });
      b.geo(
        lathe('t2', [
          [0.24, 0],
          [0.22, 0.2],
          [0.15, 0.5],
          [0.17, 0.8],
          [0.2, 0.92],
          [0.1, 1.02],
        ]),
        0,
        0.24,
        0,
        0xfbf1de,
      );
      b.cyl(0, 1.28, 0, 0.045, 0.06, 0.08, INK);
    });
    const h = r.add(
      'head',
      (b) => {
        b.rbox(0, 0.14, 0, 0.34, 0.28, 0.24, 0.07, 0xb9b7c4);
        b.rbox(0, 0.31, -0.02, 0.14, 0.05, 0.1, 0.02, INK);
        for (const s of [-1, 1]) b.cyl(s * 0.18, 0.13, -0.01, 0.075, 0.06, 0.04, 0xff8a3c, { rz: (s * -Math.PI) / 2 });
      },
      0,
      1.3,
      0,
    );
    r.screen('blue', 0.27, 0.2, 0, 0.135, 0.135, 0, h);
    for (const s of [-1, 1])
      r.add(
        s < 0 ? 'aR' : 'aL',
        (b) => {
          b.sph(0, 0, 0, 0.06, INK);
          b.cap(0, -0.15, 0, 0.045, 0.2, 0x2c2a35);
          b.cap(0, -0.33, 0.09, 0.04, 0.17, 0x2c2a35, { rx: 1 });
          b.sph(0, -0.4, 0.2, 0.045, GREY);
        },
        s * 0.22,
        1.1,
        0,
      );
    r.anim = (t, dt, k) => {
      h.rotation.z = Math.sin(t * 1.5) * 0.06;
      h.rotation.x = k ? Math.sin(t * 7) * 0.06 : 0;
      r.parts.aL.rotation.x = r.parts.aR.rotation.x = k ? -0.5 + Math.sin(t * 5) * 0.3 : 0;
    };
    r.h = 1.85;
    return r;
  },
  solo() {
    const r = new Robot('Solo12');
    const B = r.add(
      'body',
      (b) => {
        for (const x of [-1, 1]) {
          b.box(x * 0.13, 0, 0, 0.03, 0.07, 0.44, 0xc9c6cf);
          for (let i = -2; i <= 2; i++)
            b.rod([-0.13, 0, i * 0.1], [0.13, 0, (i + (x > 0 ? 1 : -1) * 0.5) * 0.1], 0.008, 0xc9c6cf);
        }
        b.box(0, 0.03, 0, 0.16, 0.06, 0.26, 0x8b8894);
        b.box(0, 0.07, 0.02, 0.1, 0.03, 0.12, 0xf08a35);
        for (const s of [-1, 1]) {
          b.rbox(s * 0.075, 0.09, 0.25, 0.12, 0.085, 0.02, 0.03, INK);
          b.rod([s * 0.14, 0.1, 0.25], [s * 0.15, 0.1, 0.05], 0.008, INK);
        }
        b.box(0, 0.1, 0.25, 0.06, 0.015, 0.02, INK);
        b.rod([0, 0.03, 0.22], [0, 0.08, 0.245], 0.02, GREY);
      },
      0,
      0.5,
      0,
    );
    const L = [];
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        const u = r.add(
          0,
          (b) => {
            b.cyl(0, 0, 0, 0.04, 0.04, 0.06, 0xf08a35, { rz: Math.PI / 2 });
            b.box(0, -0.12, 0, 0.025, 0.24, 0.035, 0xdedbe0);
          },
          x * 0.17,
          0,
          z * 0.2,
          B,
        );
        const lo = r.add(
          0,
          (b) => {
            b.cyl(0, 0, 0, 0.028, 0.028, 0.04, GREY, { rz: Math.PI / 2 });
            b.box(0, -0.12, 0, 0.02, 0.24, 0.025, 0xdedbe0);
            b.sph(0, -0.24, 0, 0.025, INK, { seg: 8 });
          },
          0,
          -0.24,
          0,
          u,
        );
        L.push([u, lo, x * z]);
      }
    r.anim = (t, dt, k) => {
      const c = 0.28 + Math.abs(Math.sin(t * (k ? 6 : 2))) * 0.18;
      B.position.y = 0.5 * Math.cos(c) + (k ? 0.03 : 0);
      L.forEach(([u, l]) => {
        u.rotation.x = c * 1.3;
        l.rotation.x = -c * 2.6;
      });
      B.rotation.x = -0.1;
    };
    r.h = 0.95;
    return r;
  },
  drone() {
    const r = new Robot('Drone');
    const B = r.add(
      'body',
      (b) => {
        b.cyl(0, 0, 0, 0.13, 0.13, 0.025, DGREY, { seg: 6 });
        b.cyl(0, 0.07, 0, 0.11, 0.11, 0.02, DGREY, { seg: 6 });
        b.box(0, 0.11, 0, 0.12, 0.07, 0.2, 0xf08a35);
        b.box(0, -0.06, 0.05, 0.09, 0.08, 0.09, INK);
        b.cyl(0, -0.06, 0.105, 0.028, 0.028, 0.02, 0xcfe0e6, { rx: Math.PI / 2 });
        for (let i = 0; i < 6; i++) {
          const a = i * 1.047 + 0.52;
          b.rod(
            [Math.sin(a) * 0.1, 0.03, Math.cos(a) * 0.1],
            [Math.sin(a) * 0.36, 0.05, Math.cos(a) * 0.36],
            0.014,
            0x55535e,
          );
          b.cyl(Math.sin(a) * 0.36, 0.08, Math.cos(a) * 0.36, 0.025, 0.025, 0.07, INK);
        }
        for (const s of [-1, 1]) {
          b.rod([s * 0.08, -0.02, 0], [s * 0.18, -0.22, 0], 0.01, INK);
          b.rod([s * 0.18, -0.22, -0.14], [s * 0.18, -0.22, 0.14], 0.01, INK);
        }
      },
      0,
      1.55,
      0,
    );
    r.rot = [];
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + 0.52;
      const m = r.add(
        0,
        (b) => {
          b.box(0, 0, 0, 0.26, 0.008, 0.03, i % 2 ? 0xf08a35 : INK, { rx: 0.2 });
        },
        Math.sin(a) * 0.36,
        0.125,
        Math.cos(a) * 0.36,
        B,
      );
      r.rot.push(m);
    }
    r.anim = (t, dt, k) => {
      B.position.y = 1.55 + Math.sin(t * 1.7) * 0.09;
      B.rotation.z = Math.sin(t * 1.3) * 0.08;
      B.rotation.x = k ? Math.sin(t * 6) * 0.12 : 0.04;
      r.rot.forEach((m, i) => (m.rotation.y += dt * 31 * (i % 2 ? 1 : -1)));
    };
    r.h = 2.05;
    return r;
  },
  nyam() {
    const r = new Robot('Nyam');
    r.add(0, (b) => {
      b.rbox(0, 0.42, 0, 0.74, 0.72, 0.5, 0.05, 0xefece4);
      for (const x of [-1, 1]) for (const z of [-1, 1]) b.sph(x * 0.3, 0.05, z * 0.18, 0.05, INK, { seg: 8 });
      b.box(0, 0.79, 0, 0.78, 0.03, 0.54, DGREY);
      for (const x of [-1, 1])
        for (const z of [-1, 1]) {
          b.cyl(x * 0.13 - 0.14, 0.82, z * 0.12, 0.1, 0.07, 0.04, 0xffffff, { seg: 18 });
          b.sph(x * 0.13 - 0.14, 0.83, z * 0.12, 0.05, pick([0xd89a45, 0xc9704c, 0xe8d08a]), { sy: 0.5, seg: 8 });
        }
      b.box(-0.3, 1, -0.2, 0.04, 0.45, 0.04, DGREY);
    });
    const h = r.add('head', (b) => b.rbox(0, 0, 0, 0.4, 0.28, 0.05, 0.03, DGREY), -0.22, 1.33, -0.18);
    r.screen('nyam', 0.36, 0.24, 0, 0, 0.028, 0, h);
    const a = r.add(
      'arm',
      (b) => {
        b.cyl(0, 0.05, 0, 0.06, 0.07, 0.12, 0xfbf8f0);
        b.sph(0, 0.14, 0, 0.065, 0xfbf8f0);
        b.cap(0, 0.32, 0, 0.045, 0.26, 0xfbf8f0);
        b.sph(0, 0.5, 0, 0.06, TEAL);
      },
      0.28,
      0.8,
      0,
    );
    const f = r.add(
      'fore',
      (b) => {
        b.cap(0, 0.14, 0, 0.038, 0.22, 0xfbf8f0);
        b.sph(0, 0.29, 0, 0.045, TEAL);
        b.rod([0, 0.3, 0], [0, 0.46, 0], 0.01, GREY);
        b.sph(0, 0.48, 0, 0.035, GREY, { sz: 0.4 });
      },
      0,
      0.5,
      0,
      a,
    );
    r.anim = (t, dt, k) => {
      const q = t * (k ? 3 : 1.2);
      a.rotation.z = 0.25 + Math.sin(q) * 0.25;
      f.rotation.z = 1.5 + Math.sin(q + 1) * 0.5;
      a.rotation.x = Math.cos(q) * 0.2;
      h.rotation.z = Math.sin(t * 1.4) * 0.05;
    };
    r.h = 1.75;
    return r;
  },
  reachy(o = {}) {
    const r = new Robot('Dr. Reachy Mini'),
      S = o.s || 1;
    const G = new T.Group();
    G.scale.setScalar(S);
    r.root.add(G);
    r.add(
      0,
      (b) => {
        b.geo(
          lathe('rm', [
            [0.0, 0],
            [0.085, 0],
            [0.1, 0.03],
            [0.1, 0.1],
            [0.088, 0.17],
            [0.05, 0.205],
            [0, 0.21],
          ]),
          0,
          0,
          0,
          0xfdfaf2,
        );
        b.cyl(0, 0.215, 0, 0.04, 0.05, 0.03, GREY);
        if (o.cape) {
          b.geo(
            cg('cape', () => new T.CylinderGeometry(0.1, 0.17, 0.22, 14, 1, true, 2.2, 5.0)),
            0,
            0.1,
            -0.005,
            0xa8242f,
          );
          b.geo(
            cg('capein', () => {
              const g = new T.CylinderGeometry(0.099, 0.168, 0.22, 14, 1, true, 2.2, 5.0);
              g.index.array.reverse();
              const n = g.attributes.normal;
              for (let i = 0; i < n.count * 3; i++) n.array[i] *= -1;
              return g;
            }),
            0,
            0.1,
            -0.005,
            0x5c1a2a,
          );
        }
      },
      0,
      0,
      0,
      G,
    );
    const h = r.add(
      'head',
      (b) => {
        b.rbox(0, 0.075, 0, 0.21, 0.13, 0.13, 0.05, 0xfdfaf2);
        for (const s of [-1, 1]) {
          b.cyl(s * 0.052, 0.078, 0.066, 0.036, 0.036, 0.022, INK, { rx: Math.PI / 2, seg: 18 });
          b.cyl(s * 0.052, 0.078, 0.079, 0.02, 0.02, 0.008, 0x4a4858, { rx: Math.PI / 2, seg: 14 });
          b.sph(s * 0.052 + 0.01, 0.092, 0.082, 0.007, 0xffffff, { seg: 6 });
        }
        b.box(0, 0.078, 0.072, 0.05, 0.01, 0.012, INK);
        if (o.director) beret(b, 0.155, 0x23222b, 0.085);
      },
      0,
      0.22,
      0,
      G,
    );
    if (o.cape)
      r.add(
        'brow',
        (b) => {
          for (const s of [-1, 1]) b.box(s * 0.05, 0.128, 0.07, 0.07, 0.013, 0.014, INK, { rz: s * 0.35 });
        },
        0,
        0,
        0,
        h,
      );
    for (const s of [-1, 1])
      r.add(
        s < 0 ? 'tR' : 'tL',
        (b) => {
          b.rod([0, 0, 0], [0, 0.16, 0], 0.004, INK, { seg: 5 });
          for (let i = 0; i < 4; i++) b.tor(0, 0.015 + i * 0.012, 0, 0.009, 0.003, INK, { rx: 1.5 });
          b.sph(0, 0.165, 0, 0.008, INK, { seg: 6 });
        },
        s * 0.07,
        0.135,
        -0.03,
        h,
      );
    r.anim = (t, dt, k) => {
      const m = r.mood || 0;
      h.rotation.y = Math.sin(t * 0.9) * 0.3;
      h.rotation.z = Math.sin(t * 1.7) * 0.12;
      h.position.y = 0.22 + Math.sin(t * 2.3) * 0.008 + (k ? Math.abs(Math.sin(t * 9)) * 0.012 : 0);
      h.rotation.x = m < 0 ? 0.35 : 0;
      r.parts.tL.rotation.z = (m < 0 ? -1.6 : -0.35) + Math.sin(t * (k ? 11 : 2)) * 0.25;
      r.parts.tR.rotation.z = (m < 0 ? 1.6 : 0.35) - Math.sin(t * (k ? 12 : 2.2)) * 0.25;
    };
    r.h = 0.45 * S;
    return r;
  },
  agustin(o = {}) {
    const r = new Robot('Agustín');
    const W = 0xfaf6ea;
    const B = r.add('body', (b) => {
      b.cap(0, 1.12, 0, 0.14, 0.3, W, { sx: 1 });
      b.cap(0, 0.88, 0, 0.13, 0.06, W);
      b.cyl(0, 1.47, 0, 0.05, 0.06, 0.12, W);
      for (const s of [-1, 1]) {
        b.cap(s * 0.08, 0.62, 0, 0.068, 0.34, W);
        b.cap(s * 0.08, 0.25, 0, 0.052, 0.34, W);
        b.sph(s * 0.08, 0.04, 0.05, 0.055, W, { sz: 1.9, sy: 0.7 });
      }
    });
    const h = r.add(
      'head',
      (b) => {
        b.sph(0, 0.13, 0, 0.125, W, { sy: 1.25, sz: 1.02 });
        for (const s of [-1, 1]) {
          b.box(s * 0.045, 0.185, 0.118, 0.05, 0.011, 0.02, INK, { rz: s * -0.35 });
          b.sph(s * 0.045, 0.145, 0.122, 0.013, INK, { seg: 8 });
        }
        if (o.gag) b.cyl(0, 0.045, 0, 0.115, 0.1, 0.075, 0x5fc4bb);
        else
          b.geo(
            cg('smile', () => new T.TorusGeometry(1, 0.16, 5, 12, Math.PI)),
            0,
            0.085,
            0.116,
            RED,
            { sx: 0.032, sy: 0.028, sz: 0.03, rz: Math.PI },
          );
        if (o.hat) {
          b.cone(0.02, 0.36, -0.01, 0.12, 0.26, RED, { rz: -0.2 });
          b.cyl(0, 0.245, 0, 0.13, 0.13, 0.045, 0xffffff);
          b.sph(0.06, 0.49, -0.01, 0.035, 0xffffff);
        }
      },
      0,
      1.5,
      0,
    );
    for (const s of [-1, 1])
      r.add(
        s < 0 ? 'aR' : 'aL',
        (b) => {
          b.sph(0, 0, 0, 0.06, W);
          b.cap(0, -0.14, 0, 0.045, 0.2, W);
          b.cap(0, -0.4, 0, 0.036, 0.22, W);
          b.sph(0, -0.56, 0, 0.045, W, { sy: 1.4, sz: 0.6 });
        },
        s * 0.19,
        1.36,
        0,
      );
    if (o.gag)
      r.add(0, (b) => {
        for (let i = 0; i < 7; i++)
          b.tor(0, 0.72 + i * 0.1 + rnd(-0.02, 0.02), 0, 0.24, 0.012, INK, { rx: Math.PI / 2 + rnd(-0.3, 0.3) });
      });
    r.anim = (t, dt, k) => {
      if (o.gag) {
        h.rotation.y = Math.sin(t * 5) * 0.22;
        h.rotation.z = Math.sin(t * 3.1) * 0.1;
      } else {
        h.rotation.z = Math.sin(t * 2) * 0.1;
        r.parts.aL.rotation.z = 2.4 + Math.sin(t * 7) * 0.35;
        r.parts.aR.rotation.z = -0.15;
      }
    };
    r.h = 1.9;
    return r;
  },
};

// ───────── people ─────────
const SK = [0xf3cfae, 0xe9b78f, 0xc98f62, 0xf6d8bd];
const LOOKS = {
  // cartoon costumes inspired by the film's extras
  guardA: {
    title: 'BANANA GUARD',
    shirt: 0xfdfaf2,
    pants: 0x2b2a35,
    hair: 0x4a3222,
    style: 'short',
    beard: 1,
    shades: 1,
    print: 1,
    belt: 1,
  },
  guardB: {
    title: 'BANANA GUARD',
    shirt: 0xfdfaf2,
    pants: 0x5a7296,
    hair: 0x221d20,
    style: 'curly',
    beard: 2,
    shades: 1,
    print: 1,
    belt: 1,
  },
  kungfu: {
    title: 'KUNG-FU POSTDOC',
    shirt: 0x2c2b36,
    pants: 0x7d7257,
    hair: 0x1f1b1e,
    style: 'short',
    shades: 1,
    skin: 2,
    print: 2,
  },
  red: { title: 'REGRETFUL FOUNDER', shirt: 0xa6423c, pants: 0x3b4a66, hair: 0x4d3a2c, style: 'curly', lanyard: 1 },
  hoodie: { title: 'FORMER CHILD', shirt: 0x6a6c72, pants: 0x3d5078, hair: 0x2a2220, style: 'bald', beard: 2 },
  purple: { title: 'NIGHT-SHIFT PHD', shirt: 0x5a3d86, pants: 0x3b3944, hair: 0x5a4130, style: 'long', beard: 1 },
  green: { title: 'TEAM "NO IDEA"', shirt: 0x4d74a8, pants: 0x3b3944, hair: 0x7cc0a0, style: 'long' },
  mic: { title: 'INTERVIEWER', shirt: 0xe07c2e, pants: 0x8fa6c0, hair: 0x7a5636, style: 'short', mic: 1 },
  cardigan: { title: 'NO COMMENTS', shirt: 0xb2353a, pants: 0x2f2d38, hair: 0x261c1c, style: 'long', lanyard: 1 },
  tennis: {
    title: 'PROFESSIONAL TENNIS PLAYER',
    shirt: 0x51688c,
    pants: 0xf5f1e6,
    hair: 0xa9a7a6,
    style: 'wavy',
    racket: 1,
    collar: 1,
  },
};
let printT;
const prints = () =>
  (printT ||= [
    0,
    canvasTex(128, 128, (g) => {
      g.fillStyle = '#fdfaf2';
      g.fillRect(0, 0, 128, 128);
      g.strokeStyle = INKC;
      g.fillStyle = '#ffcf33';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(22, 40);
      g.quadraticCurveTo(60, 92, 106, 34);
      g.quadraticCurveTo(70, 62, 22, 40);
      g.fill();
      g.stroke();
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(20, 92);
      for (let i = 0; i < 9; i++) g.lineTo(26 + i * 9, 92 + (i % 2 ? 14 : 0));
      g.moveTo(18, 90);
      g.lineTo(108, 90);
      g.stroke();
    }),
    canvasTex(128, 128, (g) => {
      g.fillStyle = '#2c2b36';
      g.fillRect(0, 0, 128, 128);
      g.strokeStyle = '#ffcf33';
      g.lineWidth = 8;
      g.beginPath();
      g.arc(64, 64, 34, 0.4, 3.4);
      g.stroke();
    }),
  ]);
class Person {
  constructor(look) {
    const L = (this.L = LOOKS[look]),
      sk = SK[L.skin ?? (Math.random() * 2) | 0];
    this.root = new T.Group();
    this.mat = inkMat();
    this.j = {};
    this.pose = {};
    const M = (fn) => {
      const b = new Batch();
      fn(b);
      return b.mesh(this.mat);
    };
    const J = (k, par, x, y, z, fn) => {
      const g = new T.Group();
      g.position.set(x, y, z);
      if (fn) g.add(M(fn));
      par.add(g);
      this.j[k] = g;
      this.pose[k] = [0, 0, 0];
      return g;
    };
    const tor = J('tor', this.root, 0, 0.86, 0, (b) => {
      const id = nextId();
      b.cap(0, 0.02, 0, 0.145, 0.06, L.pants);
      b.geo(
        lathe('tor', [
          [0.145, 0],
          [0.155, 0.1],
          [0.165, 0.3],
          [0.17, 0.45],
          [0.13, 0.55],
          [0.055, 0.6],
          [0, 0.6],
        ]),
        0,
        0.04,
        0,
        L.shirt,
        { sx: 1.22, sz: 0.86, id },
      );
      b.cyl(0, 0.66, 0, 0.05, 0.055, 0.1, sk);
      if (L.belt) {
        b.cyl(0, 0.06, 0, 0.165, 0.165, 0.035, INK, { sx: 1 });
        addBanana(b, 0.13, 0.08, 0.13, 0.55, { rz: 0.9 });
      }
      if (L.collar)
        for (const s of [-1, 1]) b.box(s * 0.05, 0.6, 0.075, 0.08, 0.03, 0.05, 0xffffff, { rz: s * 0.5, rx: 0.4 });
      if (L.lanyard) {
        for (const s of [-1, 1]) b.rod([s * 0.07, 0.6, 0.1], [0, 0.32, 0.155], 0.008, RED);
        b.box(0, 0.28, 0.155, 0.07, 0.09, 0.01, 0xe9f0f6);
      }
    });
    if (L.print) {
      const p = panel(prints()[L.print], 0.2, 0.2, { id: 0 });
      p.position.set(0, 0.4, 0.149);
      p.rotation.x = -0.05;
      tor.add(p);
    }
    J('head', tor, 0, 0.7, 0, (b) => {
      b.sph(0, 0.16, 0, 0.165, sk, { sx: 0.92, sy: 1.12, sz: 0.96 });
      for (const s of [-1, 1]) b.sph(s * 0.152, 0.15, 0, 0.035, sk, { sx: 0.5, seg: 8 });
      b.sph(0, 0.145, 0.158, 0.026, sk, { seg: 10, sy: 1.25 });
      const H = L.hair;
      if (L.style === 'short') {
        b.sph(0, 0.235, -0.02, 0.163, H, { sy: 0.75, sx: 0.98 });
        b.sph(0.05, 0.31, 0.06, 0.09, H, { sy: 0.5 });
        b.sph(-0.05, 0.3, 0.07, 0.07, H, { sy: 0.5 });
      }
      if (L.style === 'wavy') {
        b.sph(0, 0.235, -0.03, 0.172, H, { sy: 0.78 });
        for (let i = 0; i < 6; i++)
          b.sph(-0.1 + i * 0.04, 0.325 - Math.abs(i - 2.5) * 0.012, 0.06, 0.045, H, { sy: 0.8, seg: 8 });
      }
      if (L.style === 'curly')
        for (let i = 0; i < 26; i++) {
          const a = i * 2.4,
            v = i / 26;
          const y = 0.34 - v * 0.2,
            r = 0.06 + Math.sqrt(v) * 0.12;
          const z = Math.cos(a) * r - 0.02;
          if (z > 0.1 && y < 0.26) continue;
          b.sph(Math.sin(a) * r, y, z, 0.055, H, { seg: 7 });
        }
      if (L.style === 'long') {
        b.sph(0, 0.235, -0.02, 0.172, H, { sy: 0.8 });
        b.rbox(0, 0.06, -0.1, 0.32, 0.42, 0.13, 0.06, H);
        for (const s of [-1, 1]) b.cap(s * 0.15, 0.08, 0.02, 0.045, 0.26, H);
      }
      if (L.beard) {
        b.sph(0, 0.075, 0.035, 0.142, H, { sy: L.beard > 1 ? 0.78 : 0.5, sx: 0.95 });
        b.sph(0, 0.085, 0.163, 0.034, 0x8a3b35, { sy: 0.2, sz: 0.5, seg: 10 });
      } else b.sph(0.006, 0.078, 0.13, 0.032, 0x8a3b35, { sy: 0.18, sz: 0.5, rz: 0.12, seg: 10 });
      if (L.shades) {
        for (const s of [-1, 1]) {
          b.rbox(s * 0.068, 0.195, 0.15, 0.115, 0.075, 0.02, 0.025, INK);
          b.rod([s * 0.12, 0.2, 0.14], [s * 0.155, 0.2, 0], 0.008, INK);
        }
        b.box(0, 0.205, 0.16, 0.04, 0.014, 0.015, INK);
      } else
        for (const s of [-1, 1]) {
          b.sph(s * 0.06, 0.195, 0.138, 0.034, 0xffffff, { sz: 0.5, seg: 10 });
          b.sph(s * 0.056, 0.193, 0.157, 0.014, INK, { seg: 8 });
          b.box(s * 0.062, 0.25, 0.15, 0.075, 0.016, 0.02, H === 0xa9a7a6 ? 0x77757a : 0x2a2220, { rz: s * 0.35 });
        }
    });
    for (const s of [1, -1]) {
      const k = s > 0 ? 'L' : 'R';
      const a = J('a' + k, tor, s * 0.205, 0.5, 0, (b) => {
        b.cap(0, -0.1, 0, 0.054, 0.13, L.shirt);
        b.cap(0, -0.2, 0, 0.042, 0.12, L.print ? sk : L.shirt);
      });
      const f = J('f' + k, a, 0, -0.28, 0, (b) => {
        b.cap(0, -0.1, 0, 0.038, 0.15, L.print ? sk : L.shirt);
        b.sph(0, -0.25, 0, 0.052, sk, { seg: 10 });
      });
      if (s < 0) {
        if (L.mic)
          f.add(
            M((b) => {
              b.rod([0, -0.25, 0], [0, -0.25, 0.75], 0.012, 0xd9b46a);
              b.cyl(0, -0.25, 0.82, 0.03, 0.022, 0.12, DGREY, { rx: Math.PI / 2 });
              b.sph(0, -0.25, 0.9, 0.045, GREY, { seg: 10 });
            }),
          );
        else if (L.racket) {
          this.racket = M((b) => {
            b.rod([0, -0.25, 0], [0, -0.25, 0.3], 0.016, INK);
            b.tor(0, -0.25, 0.46, 0.15, 0.014, RED, { rx: Math.PI / 2, sx: 0.15 });
            for (let i = -3; i <= 3; i++) {
              b.rod([i * 0.04, -0.25, 0.33], [i * 0.04, -0.25, 0.59], 0.002, GREY, { seg: 3 });
              b.rod([-0.13, -0.25, 0.46 + i * 0.04], [0.13, -0.25, 0.46 + i * 0.04], 0.002, GREY, { seg: 3 });
            }
          });
          f.add(this.racket);
        } else if (look !== 'kungfu') {
          this.gun = M((b) => addBanana(b, 0, -0.26, 0.1, 0.95, { ry: -Math.PI / 2, rz: 0.2 }));
          f.add(this.gun);
        }
      }
    }
    for (const s of [1, -1]) {
      const k = s > 0 ? 'L' : 'R';
      const l = J('l' + k, this.root, s * 0.088, 0.86, 0, (b) => b.cap(0, -0.2, 0, 0.072, 0.28, L.pants));
      J('s' + k, l, 0, -0.42, 0, (b) => {
        b.cap(0, -0.17, 0, 0.056, 0.26, L.pants);
        b.sph(0, -0.385, 0.045, 0.06, L.style === 'bald' ? 0xffffff : 0x2c2a35, { sz: 1.85, sy: 0.75 });
      });
    }
    this.t = rnd(9);
    this.k = 10;
  }
  set(p) {
    for (const k in this.pose) {
      const q = p[k];
      this.pose[k] = q || [0, 0, 0];
    }
  }
  update(dt) {
    const a = 1 - Math.exp(-this.k * dt);
    for (const k in this.j) {
      const r = this.j[k].rotation,
        p = this.pose[k];
      r.x += (p[0] - r.x) * a;
      r.y += (p[1] - r.y) * a;
      r.z += (p[2] - r.z) * a;
    }
    this.t += dt;
  }
  stance(mode, sp = 0) {
    const t = this.t,
      w = Math.sin(t * 9),
      v = Math.cos(t * 9),
      m = clamp(sp / 2.2, 0, 1.6),
      p = {
        lL: [w * 0.65 * m, 0, 0],
        lR: [-w * 0.65 * m, 0, 0],
        sL: [Math.max(0, -v) * 0.9 * m, 0, 0],
        sR: [Math.max(0, v) * 0.9 * m, 0, 0],
      };
    const br = Math.sin(t * 2) * 0.03;
    if (mode === 'cross')
      Object.assign(p, {
        aL: [-0.75 + br, 0, -0.15],
        aR: [-0.75 + br, 0, 0.15],
        fL: [-0.5, 0, -1.75],
        fR: [-0.65, 0, 1.75],
        head: [0, Math.sin(t * 0.6) * 0.5, 0],
      });
    else if (mode === 'aim')
      Object.assign(p, {
        aR: [-1.5, 0, 0.1],
        fR: [-0.06, 0, 0],
        aL: [w * 0.3 * m, 0, 0.25],
        fL: [-0.6, 0, 0],
        tor: [0, 0.15, 0],
        head: [0, -0.15, 0],
      });
    else if (mode === 'run')
      Object.assign(p, {
        aL: [-w * 0.9 * m - 0.2, 0, 0.2],
        aR: [w * 0.9 * m - 0.2, 0, -0.2],
        fL: [-1.3, 0, 0],
        fR: [-1.3, 0, 0],
        tor: [0.18, 0, 0],
      });
    else if (mode === 'crane')
      Object.assign(p, {
        aL: [-0.3, 0, 2],
        aR: [-0.3, 0, -2],
        fL: [0, 0, 0.9],
        fR: [0, 0, -0.9],
        lL: [-1.2, 0, 0],
        sL: [1.5, 0, 0],
        tor: [0, 0, Math.sin(t * 3) * 0.05],
      });
    else if (mode === 'strike')
      Object.assign(p, {
        aR: [-1.7, 0, 0.2],
        fR: [0, 0, 0],
        aL: [0.6, 0, 0.3],
        fL: [-1.4, 0, 0],
        tor: [0.25, 0.5, 0],
        lR: [-0.8, 0, 0],
        sR: [0.6, 0, 0],
      });
    else if (mode === 'poke')
      Object.assign(p, {
        aR: [-1.3, 0, 0],
        fR: [-0.1 + Math.sin(t * 12) * 0.25, 0, 0],
        aL: [-0.3, 0, 0.2],
        fL: [-0.8, 0, 0],
        tor: [0.1, 0, 0],
      });
    else if (mode === 'ready')
      Object.assign(p, {
        aR: [-0.9, 0, -0.2 + Math.sin(t * 3) * 0.2],
        fR: [-0.7, 0, 0],
        aL: [-0.5, 0, 0.3],
        fL: [-1, 0, 0],
        lL: [-0.4, 0, 0.15],
        sL: [0.6, 0, 0],
        lR: [-0.3, 0, -0.15],
        sR: [0.6, 0, 0],
        tor: [0.2, Math.sin(t * 2) * 0.2, 0],
      });
    else if (mode === 'swing')
      Object.assign(p, {
        aR: [-1.6, 1.2, 0.9],
        fR: [-0.2, 0, 0],
        aL: [-0.6, 0, 0.5],
        fL: [-0.6, 0, 0],
        tor: [0.1, 0.9, 0],
      });
    else if (mode === 'shrug')
      Object.assign(p, {
        aL: [-0.3, 0, 0.7],
        aR: [-0.3, 0, -0.7],
        fL: [-1.3, 0, 0.8],
        fR: [-1.3, 0, -0.8],
        head: [0, 0, 0.2],
      });
    else
      Object.assign(p, {
        aL: [br, 0, 0.08],
        aR: [br, 0, -0.08],
        fL: [-0.15, 0, 0],
        fR: [-0.15, 0, 0],
        head: [0, Math.sin(t * 0.5) * 0.4, 0],
      });
    this.set(p);
  }
}
function makeM() {
  // Carme Torras, alias M
  const r = new Robot('M');
  const pat = canvasTex(
    256,
    256,
    (g) => {
      g.fillStyle = '#f6ecd8';
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#26273c';
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 9; x++) {
          if ((x * 7 + y * 5) % 4 === 0) continue;
          g.save();
          g.translate(x * 30 + (y % 2) * 12, y * 33 + 14);
          g.rotate(((x * 3 + y * 5) % 3) * 0.22 - 0.22);
          g.fillRect(-8, -13, 17, 25);
          g.restore();
        }
    },
    { repeat: 1 },
  );
  const tm = (geo, x, y, z, sx, sy, sz, rz = 0, rx = 0, par = r.root) => {
    const m = new T.Mesh(geo, inkMat({ map: pat }));
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.set(rx, 0, rz);
    par.add(m);
    return m;
  };
  tm(
    lathe('tor', [
      [0.145, 0],
      [0.155, 0.1],
      [0.165, 0.3],
      [0.17, 0.45],
      [0.13, 0.55],
      [0.055, 0.6],
      [0, 0.6],
    ]),
    0,
    0.62,
    0,
    1.12,
    1,
    0.85,
  );
  const capG = cg('cpM', () => new T.CapsuleGeometry(1, 3, 4, 10));
  const arms = [];
  for (const s of [-1, 1]) {
    const a = new T.Group();
    a.position.set(s * 0.2, 1.1, 0);
    r.root.add(a);
    tm(capG, 0, -0.13, 0.02, 0.058, 0.055, 0.058, 0, 0, a);
    tm(capG, 0, -0.27, 0.13, 0.048, 0.05, 0.048, 0, 1.25, a);
    const h = batch((b) => b.sph(0, 0, 0, 0.05, 0xf3cfae));
    h.position.set(0, -0.31, 0.27);
    a.add(h);
    arms.push(a);
  }
  const h = r.add(
    'head',
    (b) => {
      const s0 = 0xf3cfae,
        H = 0x5a3d2c;
      b.cyl(0, -0.02, 0, 0.045, 0.05, 0.1, s0);
      b.sph(0, 0.15, 0, 0.145, s0, { sx: 0.92, sy: 1.12, sz: 0.95 });
      b.sph(0, 0.22, -0.025, 0.155, H, { sy: 0.78 });
      for (const s of [-1, 1]) {
        b.cap(s * 0.135, 0.12, -0.02, 0.045, 0.14, H);
        b.tor(s * 0.055, 0.16, 0.142, 0.036, 0.0035, 0x8d8b95);
        b.sph(s * 0.055, 0.165, 0.13, 0.015, INK, { seg: 8 });
        b.box(s * 0.055, 0.222, 0.132, 0.06, 0.01, 0.02, H, { rz: s * -0.1 });
      }
      b.rbox(0, 0.12, -0.09, 0.26, 0.22, 0.1, 0.05, H);
      b.sph(-0.02, 0.262, 0.075, 0.105, H, { sy: 0.42, sx: 1.12, sz: 0.75, rz: 0.12 });
      b.box(0, 0.165, 0.146, 0.03, 0.004, 0.008, 0x8d8b95);
      b.sph(0, 0.13, 0.145, 0.022, s0, { seg: 8 });
      b.box(0, 0.075, 0.13, 0.055, 0.012, 0.02, 0xa84a45);
    },
    0,
    1.28,
    0,
  );
  r.anim = (t, dt, k) => {
    h.rotation.y = Math.sin(t * 0.6) * 0.12;
    h.rotation.x = k ? Math.sin(t * 8) * 0.04 : 0;
    arms[0].rotation.x = -0.15 - (k ? 0.3 + Math.sin(t * 4) * 0.3 : 0);
    arms[1].rotation.x = -0.15 - (k ? 0.25 + Math.sin(t * 3.3 + 1) * 0.25 : 0);
  };
  r.h = 1.6;
  return r;
}
