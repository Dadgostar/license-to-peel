// ───────── input ─────────
const lock = () => {
  const c = canvas;
  try {
    const p = c.requestPointerLock && c.requestPointerLock();
    p && p.catch && p.catch(() => {});
  } catch (e) {}
};
addEventListener('keydown', (e) => {
  if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow') || (e.ctrlKey && 'sdwe'.includes(e.key)))
    e.preventDefault();
  if (e.repeat && S.mode !== 'play') return;
  const c = e.code;
  if (overKey) {
    overKey(c, e.key);
    return;
  }
  if (S.mode === 'dialog') {
    dlgKey(c);
    return;
  }
  if (S.mode === 'dead') {
    if (performance.now() > S.deadT) respawn();
    return;
  }
  if (S.mode === 'pause') {
    if (c === 'KeyP' || c === 'Escape') resume();
    return;
  }
  if (S.mode !== 'play') return;
  if (S.stop > 0 && !e.repeat) {
    S.stopMash++;
    SFX.type();
    if (S.stopMash > 5) {
      S.stop = 0;
      SFX.reboot();
      hud();
    }
  }
  keysDown[c] = true;
  if (e.repeat) return;
  if (c === 'KeyE') interact();
  if (c === 'KeyR') reload();
  if (c === 'KeyG') throwCroq();
  if (c === 'KeyF' || c === 'KeyQ') deadline();
  if (c === 'Digit1') selectW(0);
  if (c === 'Digit2') selectW(1);
  if (c === 'Digit3') selectW(2);
  if (c === 'KeyP') pause();
  if (c === 'KeyM') {
    A.music = !A.music;
    toast(A.music ? 'Music on' : 'Music off');
  }
});
addEventListener('keyup', (e) => (keysDown[e.code] = false));
addEventListener('blur', () => {
  for (const k in keysDown) keysDown[k] = false;
  mouseDown = false;
});
let drag = false;
addEventListener('mousedown', (e) => {
  if (e.target.closest && e.target.closest('button,input,.paper,.menu')) return;
  if (S.mode === 'title' || S.mode === 'end') return;
  if (document.pointerLockElement !== canvas) {
    lock();
    drag = true;
  }
  if (overKey) {
    overKey('Click', '');
    return;
  }
  if (S.mode === 'dialog') {
    const b = e.target.closest && e.target.closest('[data-i]');
    dlgKey('Click');
    return;
  }
  if (S.mode === 'dead') {
    if (performance.now() > S.deadT) respawn();
    return;
  }
  if (S.mode === 'pause') return;
  if (e.button === 0) mouseDown = true;
  if (e.button === 2) throwCroq();
});
addEventListener('mouseup', () => {
  mouseDown = false;
  drag = false;
});
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('mousemove', (e) => {
  if (S.mode !== 'play' || !(document.pointerLockElement === canvas || drag)) return;
  const k = 0.0021 * S.sens;
  if (Math.abs(e.movementX) > 350 || Math.abs(e.movementY) > 350) return;
  pl.yaw -= e.movementX * k;
  pl.pitch = clamp(pl.pitch - e.movementY * k, -1.45, 1.45);
});
addEventListener(
  'wheel',
  (e) => {
    if (S.mode === 'dialog' && DLG.opts) return dlgKey(e.deltaY > 0 ? 'ArrowDown' : 'ArrowUp');
    if (S.mode !== 'play') return;
    for (let i = 1; i < 3; i++) {
      const n = (S.w + (e.deltaY > 0 ? i : 3 - i)) % 3;
      if (S.has[n]) {
        selectW(n);
        break;
      }
    }
  },
  { passive: true },
);
$('dopts').addEventListener('click', (e) => {
  const b = e.target.closest('[data-i]');
  if (b && DLG.opts) choose(+b.dataset.i);
});
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement !== canvas) {
    if (overKey) {
      overKey('Quit', '');
    } else if (S.mode === 'play' && !window.__TEST) pause();
  }
});
function pause() {
  if (S.mode !== 'play') return;
  S.mode = 'pause';
  mouseDown = false;
  $('pause').className = 'menu on';
  document.exitPointerLock && document.exitPointerLock();
  if (A.ctx) A.ctx.suspend();
}
function resume() {
  $('pause').className = 'menu';
  S.mode = 'play';
  if (A.ctx) A.ctx.resume();
  lock();
}
function deadline() {
  if (S.ext < 100 || S.slow > 0) return;
  S.ext = 0;
  S.slow = 6;
  SFX.slow(1);
  banner('DEADLINE EXTENDED', 'time slows down · everyone relaxes · except you');
  hud();
}
let near = null;
function findSpot() {
  near = null;
  let b = 1e9;
  const f = fwd();
  for (const s of WORLD.spots) {
    if (s.room !== S.room || s.off) continue;
    const dx = s.pos.x - pl.p.x,
      dz = s.pos.z - pl.p.z,
      d = Math.hypot(dx, dz);
    if (d > s.r) continue;
    const dot = (dx * f.x + dz * f.z) / (d + 0.01);
    if (d > 0.7 && dot < 0.35) continue;
    const q = d - dot;
    if (q < b) {
      b = q;
      near = s;
    }
  }
  let t = near ? `[E] ${typeof near.label === 'function' ? near.label() : near.label}` : '';
  for (const d of WORLD.doors)
    if (d.locked && d.room && Math.hypot(d.pos.x - pl.p.x, d.pos.z - pl.p.z) < 2.1) {
      if (d.key && S.keys.has(d.key) && !d.shut) {
        d.unlock();
        SFX.beep();
        toast(`${KEYS[d.key][0]} accepted`);
      } else if (!near)
        t =
          d === DOORS.hq
            ? 'Talk to M first'
            : d.shut
              ? 'Locked. No way back.'
              : d.key === 'shower'
                ? 'This shower wall sounds hollow. There is a tiny keyhole.'
                : `Locked · needs ${KEYS[d.key][0]} · ask a robot`;
    }
  if (!t && !document.pointerLockElement && !window.__TEST && !drag) t = 'Click to aim';
  setText($('prompt'), S.mode === 'play' ? t : '');
}
function interact() {
  if (S.coolE > performance.now() || !near || S.knockT > WT) return;
  near.fn();
}
// ───────── main loop ─────────
let marker,
  tl = 0,
  tSec = 0;
function frame(ms) {
  requestAnimationFrame(frame);
  const rdt = Math.min(0.05, (ms - tl) / 1000 || 0.016);
  adaptRes(ms - tl);
  tl = ms;
  step(rdt);
  draw(tSec);
}
function step(rdt) {
  tSec += rdt;
  const m = S.mode,
    R = S.room;
  let dt = rdt;
  if (S.slow > 0 && m === 'play') {
    S.slow -= rdt;
    dt *= 0.32;
    if (S.slow <= 0) SFX.slow(0);
  }
  A.slow = m === 'dead' ? 0.4 : S.slow > 0 && m === 'play' ? 0.6 : 1;
  if (m === 'pause') dt = 0;
  if (m === 'title') {
    const t = tSec;
    camera.position.set(3 + Math.sin(t * 0.22) * 0.7, 1.5, -26.6 + Math.sin(t * 0.17) * 0.6);
    camera.rotation.set(-0.02, Math.sin(t * 0.22) * 0.13, Math.sin(t * 0.3) * 0.012);
    for (const e of R.enemies) e.update(rdt);
  }
  if (m === 'end') {
    const t = tSec;
    S.endT = (S.endT || 0) + rdt;
    const z = clamp((S.endT - 6.6) / 1.6, 0, 1),
      e = z * z * (3 - 2 * z);
    camera.position.set(62.1 + Math.sin(t * 0.25) * lerp(0.5, 0.25, e), 1.55, lerp(-3.3, -5.5, e));
    camera.rotation.set(lerp(-0.02, -0.04, e), Math.PI - e * 0.06 + Math.sin(t * 0.25) * lerp(0.09, 0.03, e), 0);
    camera.fov = lerp(62, 82, e);
    camera.updateProjectionMatrix();
    for (const r of S.cast || []) r.update(rdt);
    if (Math.random() < 0.5)
      part(
        0,
        V(rnd(56, 68), 3.1, rnd(-2, 3)),
        rv(0.5),
        [0.07, 0.05, 0.006],
        pick([RED, YEL, TEAL, 0xff5fa2, 0x6f9a66]),
        4,
        { g: 0.9, drag: 1.2 },
      );
    updParts(rdt);
  }
  if (m === 'play' || m === 'dialog' || m === 'dead' || m === 'cut') {
    WT += dt;
    if (m !== 'dead') S.time += rdt;
    if (m === 'play') {
      S.cool -= rdt;
      if (S.reload > 0) {
        S.reload -= rdt;
        if (S.reload <= 0) {
          S.ammo[0] = 6;
          hud();
        }
      }
      if (S.stop > 0) {
        S.stop -= rdt;
        if (S.stop <= 0) {
          SFX.reboot();
          hud();
        }
      }
      if (S.comboT > 0 && (S.comboT -= dt) <= 0) {
        S.combo = 0;
        hud();
      }
      if (S.nana > 0 && (S.nana -= rdt) <= 0) {
        S.nana = 0;
        hud();
      }
      if (mouseDown) fire();
      movePlayer(S.slow > 0 ? rdt * 0.72 : rdt);
      findSpot();
      updPickups(dt);
    }
    if (m === 'play' || m === 'cut')
      for (const Q of [S.room, ...S.room.near.map((k) => ROOMS[k])])
        for (const e of Q.enemies) if (e.rest !== 99) e.update(dt);
    if (m === 'dialog') for (const e of S.room.enemies) if (!e.alive) e.update(dt);
    if (m === 'play') {
      updShots(dt);
      if (BOSS.arms && S.room.id === 'surg') BOSS.update(dt);
      BOSS.updDrops(dt);
    }
    const lookP = { x: pl.p.x, z: pl.p.z };
    for (const id in NPC) {
      const r = NPC[id];
      if (!r) continue;
      const q = r.room || ROOMS.surg;
      if (q === S.room || S.room.near.includes(q.id))
        r.update(dt, Math.hypot(r.root.position.x - pl.p.x, r.root.position.z - pl.p.z) < 9 ? lookP : null);
    }
    if (S.room.council) for (const r of S.room.council) r.update(dt);
    if (m === 'dialog' && S.look) {
      const r = S.look,
        P = new T.Vector3();
      (r.parts.head || r.parts.body || r.root).getWorldPosition(P);
      const dx = P.x - pl.p.x,
        dz = P.z - pl.p.z,
        dy = P.y + 0.02 - 1.6 - pl.p.y;
      let e = Math.atan2(-dx, -dz) - pl.yaw;
      e = Math.atan2(Math.sin(e), Math.cos(e));
      pl.yaw += e * Math.min(1, rdt * 6);
      pl.pitch = damp(pl.pitch, Math.atan2(dy, Math.hypot(dx, dz)), 6, rdt);
      pl.v.set(0, 0, 0);
    }
    updParts(dt);
    updPops(dt);
    for (const d of WORLD.doors) d.update(dt, pl.p);
    updCamera(dt, rdt);
    updRadio(rdt);
    updDlg(rdt);
    if (m === 'dead') (camera.rotation.z = damp(camera.rotation.z, 1.1, 60, rdt)), (camera.position.y = 0.5);
    if (!marker) {
      marker = batch((b) => {
        b.cone(0, 0, 0, 0.13, 0.24, YEL, { rx: Math.PI, seg: 4 });
        b.box(0, 0.2, 0, 0.07, 0.18, 0.07, YEL);
      });
      scene.add(marker);
    }
    if ((S.objT = (S.objT || 0) - rdt) < 0) {
      S.objT = 0.25;
      const o = objective();
      S.mk = o[1];
      if (o[0] !== S.obj) {
        S.obj = o[0];
        $('obj').textContent = o[0];
        $('obj').className = '';
        void $('obj').offsetWidth;
        $('obj').className = 'new';
      }
    }
    marker.visible = !!S.mk && m === 'play' && Math.hypot(S.mk.x - pl.p.x, S.mk.z - pl.p.z) > 1.5;
    if (S.mk) {
      marker.position.copy(S.mk);
      marker.position.y = Math.min(S.mk.y, S.room.h - 0.3) + Math.sin(WT * 4) * 0.07;
      marker.rotation.y = WT * 2.5;
    }
  }
  const pu = post.uniforms,
    k = 5;
  if (R) {
    U.uDark.value = damp(U.uDark.value, R.dark, k, rdt);
    pu.uNoir.value = damp(pu.uNoir.value, R.noir, k, rdt);
    pu.uNight.value = damp(pu.uNight.value, R.night, k, rdt);
    const L0 = U.uPL.value[0],
      C0 = U.uPLc.value[0];
    R.id === 'council' || (R.id === 'apt' && pl.p.x < 44)
      ? (L0.set(37.5, 2, -1.5, 5.6), C0.set(1, 0.8, 0.5))
      : R.id === 'apt'
        ? (L0.set(50, 1.9, -1.2, 5), C0.set(1, 1, 1))
        : R.id === 'ext'
          ? (L0.set(0, 2.7, -7.6, 7), C0.set(1, 0.85, 0.5))
          : L0.set(0, -99, 0, 1);
  }
  S.hurt = damp(S.hurt, S.hp < 28 && m === 'play' ? 0.3 + Math.sin(tSec * 6) * 0.1 : 0, 2.6, rdt);
  pu.uHurt.value = S.hurt;
  pu.uSlow.value = damp(pu.uSlow.value, S.slow > 0 && m === 'play' ? 1 : 0, 6, rdt);
  pu.uNana.value = damp(pu.uNana.value, S.nana > 0 && m !== 'end' ? 1 : 0, 4, rdt);
  A.mood =
    A.force ||
    (m === 'title'
      ? 'title'
      : m === 'end'
        ? 'end'
        : BOSS.on
          ? 'boss'
          : R && R.enemies.some((e) => e.alive && e.state !== 'idle' && !e.gone)
            ? 'fight'
            : R && R.noir
              ? 'noir'
              : 'calm');
}
// ───────── boot ─────────
async function boot() {
  await Promise.all([document.fonts.load('40px "Patrick Hand"'), document.fonts.load('40px Bangers')]);
  await new Promise((r) => setTimeout(r, 30));
  makeTextures();
  buildWorld();
  initFx();
  initVM();
  DOORS.hq.locked = true;
  BOSS.build();
  spawn('cor');
  resize();
  snapPortraits();
  S.room = null;
  enter('cor');
  hud();
  camera.position.set(3, 1.5, -26);
  camera.rotation.set(0, 0, 0);
  if (!window.__TEST) guessRes();
  $('load').remove();
  const sv = (() => {
    try {
      return JSON.parse(localStorage.getItem('ltp'));
    } catch (e) {
      return null;
    }
  })();
  let ch = 0;
  const C = $('chap');
  C.innerHTML = CHAP.map((c, i) => `<option value="${i}">${i + 1}. ${c[0]}</option>`).join('');
  const go = (i) => {
    audioInit();
    lock();
    S.mode = 'cut';
    comic(
      i
        ? 'Previously, at the institute...'
        : 'The Institut de Robòtica i Informàtica Industrial: the foremost robotics research centre in the greater La Maternitat i Sant Ramon area...',
      () => {
        startAt(i);
        S.mode = 'cut';
      },
    );
  };
  $('start').onclick = () => go(0);
  $('gochap').onclick = () => go(+C.value);
  if (sv && sv.c > 0) {
    $('cont').hidden = false;
    $('cont').textContent = `Continue: ${CHAP[sv.c][0]}`;
    $('cont').onclick = () => go(sv.c);
    C.value = sv.c;
  }
  const pd = () =>
    ($('diff').innerHTML = DIFF.map(
      (d, i) => `<button class="${i === S.diff ? 'on' : ''}" data-d="${i}">${d.n}</button>`,
    ).join(''));
  pd();
  $('diff').onclick = (e) => {
    const b = e.target.closest('[data-d]');
    if (b) {
      S.diff = +b.dataset.d;
      pd();
    }
  };
  $('resume').onclick = resume;
  $('quit').onclick = () => location.reload();
  $('vol').oninput = (e) => {
    A.vol = +e.target.value;
    if (A.out) A.out.gain.value = A.vol;
  };
  $('sens').oninput = (e) => (S.sens = +e.target.value);
  $('musb').onclick = () => {
    A.music = !A.music;
    $('musb').textContent = 'Music: ' + (A.music ? 'on' : 'off');
  };
  $('title').className = 'menu on';
  window.READY = 1;
  if (!window.__TEST) requestAnimationFrame(frame);
}
boot().catch((e) => {
  const l = $('load');
  if (l) l.textContent = 'Could not start: ' + e.message + '. This game needs WebGL 2 (recent Chrome or Firefox).';
  console.error(e);
});
