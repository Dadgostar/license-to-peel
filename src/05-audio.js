// ───────── sound: everything is synthesised, no samples ─────────
const A = { ctx: null, vol: 0.8, music: 1, mood: 'title', step: 0, next: 0, slow: 1 };
function audioInit() {
  if (A.ctx) {
    A.ctx.resume();
    return;
  }
  try {
    const C = (A.ctx = new (window.AudioContext || webkitAudioContext)());
    A.out = C.createGain();
    A.out.gain.value = A.vol;
    const k = C.createDynamicsCompressor();
    k.threshold.value = -16;
    A.out.connect(k);
    k.connect(C.destination);
    A.mus = C.createGain();
    A.mus.gain.value = 0.42;
    A.lp = C.createBiquadFilter();
    A.lp.type = 'lowpass';
    A.lp.frequency.value = 16000;
    A.mus.connect(A.lp);
    A.lp.connect(A.out);
    const n = C.sampleRate * 1.5;
    A.nb = C.createBuffer(1, n, C.sampleRate);
    const d = A.nb.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    A.next = C.currentTime + 0.1;
    setInterval(musicTick, 45);
  } catch (e) {
    A.ctx = null;
  }
}
function tone(type, f0, f1, dur, vol = 0.3, o = {}) {
  const C = A.ctx;
  if (!C) return;
  const t = o.t || C.currentTime + (o.d || 0),
    s = C.createOscillator(),
    g = C.createGain();
  s.type = type;
  s.frequency.setValueAtTime(Math.max(1, f0), t);
  if (f1 !== f0) s.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + (o.a ?? 0.004));
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  if (o.vib) {
    const l = C.createOscillator(),
      lg = C.createGain();
    l.frequency.value = o.vib;
    lg.gain.value = f0 * 0.02;
    l.connect(lg);
    lg.connect(s.frequency);
    l.start(t);
    l.stop(t + dur);
  }
  s.connect(g);
  let e = g;
  if (o.lp) {
    const f = C.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = o.lp;
    g.connect(f);
    e = f;
  }
  e.connect(o.to || A.out);
  s.start(t);
  s.stop(t + dur + 0.02);
}
function hiss(dur, vol, type, f0, f1, o = {}) {
  const C = A.ctx;
  if (!C) return;
  const t = o.t || C.currentTime + (o.d || 0),
    s = C.createBufferSource(),
    g = C.createGain(),
    f = C.createBiquadFilter();
  s.buffer = A.nb;
  s.loop = true;
  f.type = type;
  f.Q.value = o.q || 1;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + (o.a ?? 0.003));
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  s.connect(f);
  f.connect(g);
  g.connect(o.to || A.out);
  s.start(t, Math.random());
  s.stop(t + dur + 0.02);
}
const SFX = {
  shoot() {
    tone('sine', 640, 130, 0.1, 0.4);
    tone('square', 320, 90, 0.05, 0.12);
    hiss(0.06, 0.25, 'highpass', 2500, 900);
  },
  smg() {
    tone('triangle', rnd(700, 860), 180, 0.06, 0.28);
    hiss(0.04, 0.2, 'bandpass', 3000, 1200);
  },
  shotgun() {
    hiss(0.32, 0.7, 'lowpass', 2600, 180);
    tone('sawtooth', 160, 42, 0.2, 0.4);
    hiss(0.18, 0.2, 'highpass', 5000, 3000, { d: 0.12 });
  },
  reload() {
    hiss(0.16, 0.2, 'bandpass', 900, 3200, { q: 3 });
    hiss(0.14, 0.2, 'bandpass', 1200, 4200, { d: 0.2, q: 3 });
    tone('triangle', 260, 520, 0.07, 0.25, { d: 0.62 });
    tone('triangle', 520, 780, 0.06, 0.25, { d: 0.7 });
  },
  empty() {
    tone('square', 190, 150, 0.05, 0.12);
  },
  hit() {
    hiss(0.08, 0.35, 'lowpass', 1500, 300);
    tone('sine', 260, 90, 0.08, 0.25);
  },
  head() {
    tone('triangle', 1250, 1250, 0.22, 0.22);
    tone('triangle', 1870, 1870, 0.16, 0.14);
    hiss(0.08, 0.35, 'lowpass', 1800, 300);
  },
  ko() {
    tone('sine', rnd(900, 1300), 160, 0.42, 0.24, { vib: 14 });
    tone('sine', 120, 45, 0.18, 0.5, { d: 0.4 });
    hiss(0.1, 0.3, 'lowpass', 500, 100, { d: 0.4 });
  },
  slip() {
    tone('sine', 300, 1500, 0.3, 0.28);
    tone('sine', 1500, 130, 0.4, 0.25, { d: 0.3 });
    tone('sine', 100, 40, 0.2, 0.5, { d: 0.66 });
  },
  boom() {
    hiss(0.75, 0.9, 'lowpass', 1600, 60);
    tone('sine', 150, 28, 0.6, 0.8);
  },
  glass() {
    for (let i = 0; i < 9; i++)
      tone('triangle', rnd(1900, 5200), rnd(1500, 3000), rnd(0.08, 0.4), 0.09, { d: i * 0.022 });
    hiss(0.3, 0.35, 'highpass', 3500, 6000);
  },
  crash() {
    hiss(0.25, 0.45, 'bandpass', 900, 200);
    tone('square', 210, 60, 0.16, 0.2);
    for (let i = 0; i < 4; i++) tone('triangle', rnd(700, 1900), 400, 0.1, 0.08, { d: 0.03 * i });
  },
  hurt() {
    tone('sawtooth', 210, 80, 0.18, 0.28, { lp: 900 });
    tone('square', 1300, 350, 0.09, 0.08);
  },
  step(r) {
    hiss(0.05, r ? 0.075 : 0.05, 'lowpass', 700, 180);
  },
  jump() {
    tone('sine', 190, 380, 0.12, 0.12);
  },
  door(o) {
    hiss(0.24, 0.16, 'bandpass', o ? 500 : 1500, o ? 1500 : 500);
    tone('triangle', o ? 420 : 560, o ? 560 : 420, 0.12, 0.09);
  },
  beep() {
    tone('square', 1150, 1150, 0.07, 0.1);
    tone('square', 1540, 1540, 0.13, 0.1, { d: 0.09 });
  },
  deny() {
    tone('square', 190, 170, 0.14, 0.14);
    tone('square', 150, 130, 0.2, 0.14, { d: 0.16 });
  },
  key() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => tone('triangle', f, f, 0.25, 0.2, { d: i * 0.07 }));
  },
  pick() {
    tone('triangle', 660, 990, 0.1, 0.2);
    tone('triangle', 990, 1320, 0.12, 0.2, { d: 0.08 });
  },
  coffee() {
    hiss(0.5, 0.16, 'bandpass', 700, 2600, { q: 4 });
    tone('triangle', 440, 880, 0.2, 0.18, { d: 0.42 });
  },
  knock() {
    for (let i = 0; i < 3; i++) {
      tone('sine', 210, 85, 0.09, 0.7, { d: i * 0.2 });
      hiss(0.04, 0.4, 'lowpass', 900, 200, { d: i * 0.2 });
    }
  },
  radio() {
    hiss(0.11, 0.12, 'bandpass', 2200, 1500, { q: 2 });
    tone('square', 980, 980, 0.05, 0.06, { d: 0.1 });
  },
  stamp() {
    tone('sine', 130, 48, 0.16, 0.8);
    hiss(0.08, 0.5, 'lowpass', 900, 150);
  },
  blip(p = 1, o) {
    tone(o || 'square', 210 * p * rnd(0.9, 1.15), 250 * p * rnd(0.8, 1.2), 0.055, 0.07, { lp: 2400 });
  },
  estop() {
    for (let i = 0; i < 3; i++) tone('square', 420, 400, 0.13, 0.2, { d: i * 0.2 });
    tone('sawtooth', 320, 40, 0.7, 0.25, { d: 0.1, lp: 800 });
  },
  reboot() {
    [262, 330, 392, 523].forEach((f, i) => tone('square', f, f, 0.12, 0.1, { d: i * 0.08 }));
  },
  power() {
    [262, 392, 523, 659, 784, 1046].forEach((f, i) =>
      tone('sawtooth', f, f * 1.01, 0.28, 0.12, { d: i * 0.05, lp: 3000 }),
    );
  },
  slow(i) {
    tone('sine', i ? 900 : 120, i ? 110 : 800, 0.7, 0.3);
  },
  throw() {
    hiss(0.18, 0.18, 'bandpass', 500, 1600, { q: 2 });
  },
  tennis() {
    tone('sine', 480, 300, 0.07, 0.45);
    hiss(0.03, 0.3, 'highpass', 2500, 2000);
  },
  slam() {
    tone('sine', 95, 26, 0.7, 1);
    hiss(0.5, 0.6, 'lowpass', 700, 60);
  },
  zap() {
    tone('sawtooth', 900, 160, 0.16, 0.14, { lp: 3500 });
  },
  warn() {
    tone('square', 620, 620, 0.09, 0.09);
    tone('square', 620, 620, 0.09, 0.09, { d: 0.16 });
  },
  type() {
    hiss(0.025, 0.12, 'highpass', 2600, 2000);
  },
  win() {
    [523, 523, 659, 784, 659, 784, 1046].forEach((f, i) => {
      tone('triangle', f, f, 0.34, 0.22, { d: i * 0.16 });
      tone('sawtooth', f / 2, f / 2, 0.3, 0.07, { d: i * 0.16, lp: 1500 });
    });
  },
  ding() {
    tone('sine', 880, 880, 0.7, 0.25);
    tone('sine', 1109, 1109, 0.7, 0.16, { d: 0.22 });
  },
  duck() {
    tone('sawtooth', 340, 210, 0.13, 0.16, { lp: 1300 });
  },
};
// original spy-surf groove in D minor: walking bass, brushes, twang lead, brass stabs
const N = (n) => 440 * Math.pow(2, (n - 69) / 12),
  BASS = [
    [38, 38, 41, 43, 45, 43, 41, 40],
    [34, 34, 38, 41, 43, 41, 38, 36],
    [31, 31, 34, 38, 40, 38, 34, 33],
    [33, 33, 37, 40, 43, 40, 37, 33],
  ],
  LEAD = [
    [0, 0, 74, 0, 77, 0, 76, 74, 0, 0, 69, 0, 72, 0, 0, 0],
    [0, 0, 70, 0, 74, 0, 72, 70, 0, 0, 65, 0, 69, 0, 0, 0],
    [67, 0, 0, 70, 0, 0, 74, 0, 72, 0, 70, 0, 67, 0, 65, 0],
    [64, 0, 0, 67, 0, 0, 73, 0, 76, 0, 73, 0, 69, 0, 0, 0],
  ],
  CH = [
    [62, 65, 69],
    [62, 65, 70],
    [62, 67, 70],
    [61, 64, 69],
  ],
  MUZAK = [72, 76, 79, 76, 81, 79, 76, 72, 74, 77, 81, 77, 79, 76, 74, 71];
function musicTick() {
  const C = A.ctx;
  if (!C || !A.music || C.state !== 'running') {
    if (C) A.next = C.currentTime + 0.1;
    return;
  }
  A.lp.frequency.value = A.slow < 1 ? 620 : 16000;
  while (A.next < C.currentTime + 0.14) {
    const m = A.mood,
      bpm = { title: 112, calm: 100, fight: 138, boss: 152, lift: 96, noir: 76, end: 120, none: 100 }[m] || 110,
      s16 = 60 / bpm / 4 / Math.max(0.55, A.slow),
      s = A.step++,
      t = A.next + (s % 2 ? s16 * 0.22 : 0),
      q = s % 16,
      bar = (s >> 4) % 4,
      to = A.mus;
    A.next += s16;
    const O = { t, to };
    if (m === 'none') continue;
    if (m === 'lift') {
      if (s % 2 === 0) tone('sine', N(MUZAK[(s >> 1) % 16]), N(MUZAK[(s >> 1) % 16]), 0.34, 0.24, O);
      if (q % 4 === 0)
        tone(
          'triangle',
          N([48, 53, 50, 55][bar] + (q % 8 ? 7 : 0)),
          N([48, 53, 50, 55][bar] + (q % 8 ? 7 : 0)),
          0.3,
          0.3,
          O,
        );
      if (q % 4 === 2) hiss(0.05, 0.07, 'highpass', 6000, 6000, O);
      continue;
    }
    if (m === 'noir') {
      if (q % 4 === 0) {
        const b = BASS[bar][q >> 1];
        tone('triangle', N(b), N(b), 0.6, 0.55, O);
      }
      if (q % 4 === 2 || q === 13) hiss(0.2, 0.05, 'bandpass', 5200, 3500, O);
      const l = LEAD[bar][q];
      if (l && (s >> 6) % 2) tone('sawtooth', N(l - 12), N(l - 12), 0.7, 0.1, { ...O, vib: 5.5, a: 0.06, lp: 1100 });
      if (q === 0) CH[bar].forEach((n) => tone('sine', N(n), N(n), 1.8, 0.08, O));
      continue;
    }
    const hot = m === 'fight' || m === 'boss' || m === 'end' || m === 'title';
    if (s % 2 === 0) {
      const b = BASS[bar][q >> 1];
      tone('triangle', N(b), N(b), 0.22, 0.62, O);
      tone('sawtooth', N(b), N(b), 0.12, 0.13, { ...O, lp: 700 });
    }
    hiss(0.03, q % 4 === 2 ? 0.12 : 0.05, 'highpass', 7500, 7500, O);
    if (hot) {
      if (q === 0 || q === 8 || (m === 'boss' && q % 4 === 0) || q === 11) tone('sine', 130, 42, 0.16, 0.8, O);
      if (q === 4 || q === 12) {
        hiss(0.13, 0.34, 'bandpass', 1900, 1200, O);
      }
    } else if (q === 4 || q === 12) hiss(0.05, 0.12, 'bandpass', 2600, 2000, O);
    const l = LEAD[bar][q];
    if (l && hot && (s >> 6) % 3 !== 2) {
      tone('sawtooth', N(l), N(l) * 0.994, 0.26, 0.13, { ...O, lp: 2600, vib: 6 });
      tone('square', N(l - 12), N(l - 12), 0.2, 0.05, { ...O, lp: 1400 });
    }
    if (hot && (q === 3 || q === 6 || (m === 'boss' && q === 14)))
      CH[bar].forEach((n) => tone('sawtooth', N(n), N(n), 0.11, 0.055, { ...O, lp: 2100 }));
    if (!hot && q === 0)
      CH[bar].forEach((n, i) => tone('sine', N(n + 12), N(n + 12), 0.9, 0.045, { ...O, t: t + i * 0.03 }));
  }
}
