// ───────── HUD ─────────
const setText = (e, s) => {
  if (e._t !== s) {
    e._t = s;
    e.textContent = s;
  }
};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function hud() {
  $('hpfill').style.width = clamp(S.hp, 0, 100) + '%';
  $('hpfill').style.background = S.hp > 55 ? '#7db05a' : S.hp > 28 ? '#f0b429' : '#d1483a';
  $('hpn').textContent = Math.max(0, Math.ceil(S.hp)) + '%';
  const W = WEAPONS[S.w],
    has = S.has[S.w];
  $('wname').textContent = has ? W.n : 'UNARMED';
  $('wsub').textContent = has ? (S.reload > 0 ? 'peeling a new one…' : W.sub) : 'go and see Q';
  $('ammo').textContent = !has ? '' : S.nana > 0 ? '∞' : S.w === 0 ? '🍌'.repeat(Math.max(0, S.ammo[0])) : S.ammo[S.w];
  $('croq').textContent = S.croq ? '🥟 ×' + S.croq + '  [G]' : '';
  $('slots').innerHTML = WEAPONS.map((w, i) =>
    S.has[i] ? `<b class="${i === S.w ? 'on' : ''}">${i + 1} ${w.ic}</b>` : '',
  ).join('');
  $('keys').innerHTML = [...S.keys]
    .slice(-4)
    .map((k) => `<i style="background:${KEYS[k][1]}">${KEYS[k][0]}</i>`)
    .join('');
  $('score').textContent = S.score;
  $('cost').textContent = '€' + S.cost.toLocaleString('en');
  $('combo').textContent = S.combo > 1 ? '×' + S.combo : '';
  $('extf').style.width = S.ext + '%';
  $('ext').classList.toggle('rdy', S.ext >= 100);
  $('estop').hidden = S.stop <= 0;
}
let toastT;
function toast(t) {
  const e = $('toast');
  e.textContent = t;
  e.className = 'on';
  clearTimeout(toastT);
  toastT = setTimeout(() => (e.className = ''), 2600);
}
let banT;
function banner(a, b) {
  $('banner').innerHTML = `<h3>${esc(a)}</h3><p>${esc(b || '')}</p>`;
  $('banner').className = '';
  void $('banner').offsetWidth;
  $('banner').className = 'on';
  clearTimeout(banT);
  banT = setTimeout(() => ($('banner').className = ''), 2900);
}
let chT;
function crossHit() {
  $('cross').className = 'hit';
  clearTimeout(chT);
  chT = setTimeout(() => ($('cross').className = ''), 90);
}
// earpiece: M talks while you play
const rq = [];
let rcur = null;
function radio(t) {
  if (S.mode === 'end') return;
  rq.push(t);
}
function updRadio(dt) {
  if (!rcur) {
    if (!rq.length || S.mode === 'dialog') return;
    rcur = { t: rq.shift(), n: 0, hold: 0 };
    SFX.radio();
    $('radio').className = 'on';
  }
  const c = rcur,
    o = c.n | 0;
  c.n = Math.min(c.t.length, c.n + dt * 46);
  if ((c.n | 0) !== o && (c.n | 0) % 3 === 0) SFX.blip(1.25, 'triangle');
  setText($('rtext'), c.t.slice(0, c.n | 0));
  drawPort($('rport'), 'm', c.n < c.t.length && ((WT * 9) | 0) % 2);
  if (c.n >= c.t.length) {
    c.hold += dt;
    if (c.hold > 2.2 + c.t.length * 0.022) {
      rcur = null;
      $('radio').className = '';
    }
  }
}
// portraits are rendered by the game itself
const PORT = {};
function drawPort(cv, id, open) {
  const k = id + (open ? 1 : 0);
  if (cv._k === k) return;
  cv._k = k;
  const p = PORT[id];
  const g = cv.getContext('2d');
  g.clearRect(0, 0, cv.width, cv.height);
  if (p) g.drawImage(p[open ? 1 : 0], 0, 0, cv.width, cv.height);
  else {
    g.font = '90px serif';
    g.textAlign = 'center';
    g.fillText('🤵', cv.width / 2, cv.height * 0.68);
  }
}
function snapPortraits() {
  const vis = {};
  for (const k in ROOMS) vis[k] = ROOMS[k].g.visible;
  VM.g.visible = false;
  const asp = camera.aspect,
    f0 = camera.fov;
  resize();
  const el = renderer.domElement;
  for (const id of [...Object.keys(NPC), 'mini2']) {
    const r = NPCOF(id);
    if (!r || id === 'agustin') continue;
    if (r.parts.brow) r.parts.brow.visible = id !== 'mini2';
    const R = r.room || ROOMS.surg;
    for (const k in ROOMS) ROOMS[k].g.visible = ROOMS[k] === R;
    const P = new T.Vector3();
    (r.parts.head || r.parts.body || r.root).getWorldPosition(P);
    const y = P.y + (/^mini/.test(id) ? 0.12 : id === 'solo' ? 0.1 : id === 'temi' ? 0 : 0.12),
      a = r.root.rotation.y + (/^mini/.test(id) ? Math.PI / 2 : 0),
      d = /^mini/.test(id) ? 1.15 : id === 'solo' ? 0.85 : id === 'drone' ? 1 : 0.82;
    U.uDark.value = 0;
    post.uniforms.uNoir.value = R.noir;
    camera.fov = 50;
    camera.updateProjectionMatrix();
    camera.position.set(P.x + Math.sin(a + 0.25) * d, y + 0.04, P.z + Math.cos(a + 0.25) * d);
    camera.rotation.set(-0.03, a + 0.25, 0);
    PORT[id] = [0, 1].map((o) => {
      r.talk = o ? 9 : 0;
      r.t = o ? 1.06 : 0.9;
      r.update(0.0001);
      r.parts.head && id !== 'temi' && (r.parts.head.rotation.x = o ? -0.07 : 0);
      draw(1.5 + o * 0.2);
      const c = document.createElement('canvas');
      c.width = c.height = 200;
      const s = Math.min(el.width, el.height);
      c.getContext('2d').drawImage(el, (el.width - s) / 2, (el.height - s) / 2, s, s, 0, 0, 200, 200);
      return c;
    });
    r.talk = 0;
    if (r.parts.brow) r.parts.brow.visible = true;
  }
  for (const k in ROOMS) ROOMS[k].g.visible = vis[k];
  camera.fov = f0;
  camera.updateProjectionMatrix();
}
// ───────── dialogue ─────────
const DLG = { res: null, n: 0, txt: '', who: '', opts: null, sel: 0 };
const VOICE = {
    m: 1.25,
    q: 0.8,
    temi: 2.1,
    solo: 1.7,
    tiago: 0.65,
    tiago2: 1.1,
    drone: 2.6,
    nyam: 0.95,
    tibi: 1.35,
    dabo: 0.75,
    ivo: 0.55,
    mini: 2.9,
    mini2: 3.1,
    you: 0.9,
    agustin: 0.5,
  },
  NPCOF = (id) => NPC[id === 'mini2' ? 'mini' : id],
  NAMES = {
    mini2: 'Reachy Mini',
    m: 'M · Carme Torras',
    q: 'Q · Stretch',
    temi: 'Temi',
    solo: 'Solo12',
    tiago: 'Sheriff TIAGo',
    tiago2: 'TIAGo 2',
    drone: 'DRONE',
    nyam: 'Nyam',
    tibi: 'Tibi',
    dabo: 'Dabo',
    ivo: 'IVO · Chair of the Council',
    mini: 'DR. REACHY MINI',
    you: 'Agent (you)',
    agustin: 'Agent Agustín',
  };
function say(who, txt) {
  $('dlg').className = 'on' + (who === 'drone' ? ' mono' : '') + (who === 'you' ? ' me' : '');
  $('dname').textContent = NAMES[who];
  Object.assign(DLG, { who, txt, n: 0, opts: null });
  $('dopts').innerHTML = '';
  $('dhint').hidden = true;
  return new Promise((r) => (DLG.res = r));
}
function ask(opts) {
  Object.assign(DLG, { opts, sel: 0, at: performance.now() });
  $('dhint').hidden = true;
  paintOpts();
  return new Promise((r) => (DLG.res = r));
}
function paintOpts() {
  $('dopts').innerHTML = DLG.opts
    .map((o, i) => `<button class="${i === DLG.sel ? 'on' : ''}" data-i="${i}"><b>${i + 1}</b> ${esc(o)}</button>`)
    .join('');
}
function dlgKey(c) {
  if (!DLG.res) return;
  if (DLG.opts) {
    const n = DLG.opts.length;
    if (/^(Digit|Numpad)[1-9]$/.test(c)) {
      const i = +c.slice(-1) - 1;
      if (i < n) return choose(i);
    }
    if (c === 'ArrowDown' || c === 'KeyS') {
      DLG.sel = (DLG.sel + 1) % n;
      SFX.type();
      paintOpts();
    }
    if (c === 'ArrowUp' || c === 'KeyW') {
      DLG.sel = (DLG.sel + n - 1) % n;
      SFX.type();
      paintOpts();
    }
    if ((c === 'KeyE' || c === 'Enter' || c === 'Space' || c === 'Click') && performance.now() - DLG.at > 350)
      choose(DLG.sel);
    return;
  }
  if (c === 'KeyE' || c === 'Enter' || c === 'Space' || c === 'Click') {
    if (DLG.n < DLG.txt.length) {
      DLG.n = DLG.txt.length;
      return;
    }
    const r = DLG.res;
    DLG.res = null;
    r();
  }
}
function choose(i) {
  const r = DLG.res;
  DLG.res = null;
  DLG.opts = null;
  $('dopts').innerHTML = '';
  SFX.pick();
  r(i);
}
function updDlg(dt) {
  if (S.mode !== 'dialog' || !DLG.txt) return;
  const o = DLG.n | 0,
    r = NPCOF(DLG.who);
  if (DLG.n < DLG.txt.length) {
    DLG.n = Math.min(DLG.txt.length, DLG.n + dt * 52);
    if ((DLG.n | 0) !== o && (DLG.n | 0) % 3 === 0 && DLG.txt[DLG.n | 0] !== ' ') SFX.blip(VOICE[DLG.who] || 1);
    if (r) r.talk = 0.12;
  } else if (!DLG.opts && DLG.res) $('dhint').hidden = false;
  setText($('dtext'), DLG.txt.slice(0, DLG.n | 0));
  drawPort($('dport'), DLG.who, DLG.n < DLG.txt.length && ((performance.now() / 110) | 0) % 2);
}
const hush = () => {
  if (rcur) {
    if (rcur.n < rcur.t.length) rq.unshift(rcur.t);
    rcur = null;
    $('radio').className = '';
  }
};
async function scene_(id, fn) {
  hush();
  S.mode = 'dialog';
  $('hud').classList.add('talk');
  S.nana = 0;
  S.look = NPC[id];
  mouseDown = false;
  setText($('prompt'), '');
  try {
    await fn();
  } finally {
    $('hud').classList.remove('talk');
    $('dlg').className = '';
    DLG.txt = '';
    S.look = null;
    if (S.mode === 'dialog') S.mode = 'play';
    keysDown.KeyE = false;
    S.coolE = performance.now() + 350;
    hud();
  }
}
function give(k) {
  if (S.keys.has(k)) return;
  S.keys.add(k);
  SFX.key();
  banner(KEYS[k][0], 'new key acquired');
  hud();
  save();
}
const fighters = (R) => R.enemies.filter((e) => e.alive && !e.gone);
const CHAT = {
  m: ['Why are you still here? Christmas is in eight days.', 'Discreet, agent. DIS-CREET.'],
  q: ['Five hours. One croqueta. Think about that.', 'Peels on the floor. Humans on the peels. Elegant.'],
  temi: ['Ad 2 of 2 will resume shortly.', 'I want it, very specifically, to go that way.'],
  solo: ['Resubmitting. Twelve minutes to the NEXT deadline.', 'My legs are 3D-printed. My anxiety is not.'],
  tiago: ['Yeehaw, as the manual says.', 'Battery at four percent. Tell my story.'],
  tiago2: ['Do you like lifts?', 'Nineteen. That is how many ceilings tiles there are. It is zero. I counted wrong.'],
  drone: ['REMEMBER: NICELY.', 'HOVERING. EMOTIONALLY.'],
  nyam: ['Eat something. You look all servo.', 'The script says you win. No pressure.'],
  tibi: ['WHAT?', 'KRONOS! BUT IT IS A SECRET!'],
  dabo: ['Have we met?', 'Who turned off the colours?'],
  ivo: ['The council is watching. The council has cameras for eyes.', 'Motion to hurry up? Carried.'],
  mini: ['...'],
};
const TALK = {
  async m() {
    if (S.flags.brief) return say('m', pick(CHAT.m));
    await say('m', "Not exactly what I'd call a successful mission, agent.");
    const c = await ask(["I got the data, didn't I?", 'The building started it.']);
    await say(
      'm',
      c
        ? 'You knocked out several people and blew up a university building. The building was LISTED.'
        : 'You knocked out several people and blew up a university building!',
    );
    await say('you', 'I have a license to kill.');
    await say('m', "License to kill? You don't even have a MATLAB license!");
    await say('m', "We've got a serious situation. Agent Agustín has been captured by the evil Dr. Reachy Mini.");
    await say('you', 'Agustín? AGUSTÍN! Where is Agustín?!');
    await say('m', "He's being held prisoner at the Institute of Robotics and Industrial Informatics, in Barcelona.");
    await say(
      'm',
      'The ROBOTS there are our friends. Talk to them: they carry the key cards. The HUMANS work for Dr. Mini now. Those, you may banana.',
    );
    await say('m', 'But be discreet. If that institute gets destroyed, it could set back robotics research by years.');
    await say('m', 'Go and see Q, through that door. And, agent... no la caguis!');
    S.flags.brief = 1;
    DOORS.hq.unlock();
    save();
  },
  async q() {
    if (S.flags.q) return say('q', pick(CHAT.q));
    await say('q', "*sigh* You're late. I was doing the catering. It takes me 5 hours to make 1 croqueta.");
    await say(
      'q',
      'Your weapon: one banana, standard issue. Six shots. Then you throw away the peel, and humans slip on it. That is called engineering.',
    );
    S.has[0] = 1;
    S.w = 0;
    VM.arms.forEach((g, i) => (g.visible = !i));
    SFX.power();
    hud();
    await say('q', 'And three croqueta grenades. That is fifteen hours of my life. Press G. Make them count.');
    S.croq += 3;
    hud();
    const c = await ask(["What's the security like?", 'How do I get in?']);
    await say(
      'q',
      c
        ? 'Tonight is the Christmas party. You go in undercover. You are a robot in a bow tie: nobody will notice.'
        : "There's a reception during the day. And don't even think about sneaking in at night. That's when the streets are busiest.",
    );
    await say(
      'q',
      'Every door needs a card. We requested one for you from the UPC, but that could take years to arrive. So ask the robots inside.',
    );
    await say('q', 'And mind your back. Humans cannot resist pressing your red emergency button.');
    give('visitor');
    await say('q', 'Warm up on the dummies if you like. The exit is over there, on the right.');
    S.flags.q = 1;
    save();
  },
  async temi() {
    if (S.flags.temi) return say('temi', pick(CHAT.temi));
    await say('temi', 'Welcome to the institute! Before we begin: a word from our sponsor.');
    await showAd();
    await say('temi', 'Thank you for watching ad 1 of 2! The second one will find you.');
    await say(
      'temi',
      'The humans all joined Dr. Mini. He promised them permanent contracts. Nobody had ever seen one before.',
    );
    give('p0');
    await say('temi', 'Here: the P0 card. Enjoy the corridor! Please rate the corridor.');
    S.flags.temi = 1;
    save();
  },
  async solo() {
    if (S.flags.solo) return say('solo', pick(CHAT.solo));
    await say('solo', "Shh! I'm hiding from the deadline.");
    await say(
      'solo',
      "The deadline for the world's most important robotics conference. Worldwide. It's in four minutes and my paper has no title. QUICK!",
    );
    const c = await ask([
      'Attention Is All You Peel',
      'Towards Towards: A Survey of Surveys',
      'It Worked In Simulation',
    ]);
    await say(
      'solo',
      [
        'Modern. Derivative. Perfect!',
        'So meta that nobody will dare to review it!',
        'Finally, some honesty in this field!',
      ][c] + ' Submitting...',
    );
    SFX.ding();
    await say('solo', '...Rejected. That was quick.');
    await say(
      'solo',
      'Take my rejection letters. All of them. This thing is called REVIEWER #2: it fires nine at once, at close range, for no reason. Press 2.',
    );
    S.has[1] = 1;
    S.ammo[1] += 14;
    selectW(1);
    SFX.power();
    give('lab');
    await say('solo', 'And the LabORA card. Ask for the Sheriff. Compliment the hat.');
    S.flags.solo = 1;
    save();
  },
  async tiago() {
    if (S.flags.tiago) return say('tiago', pick(CHAT.tiago));
    await say(
      'tiago',
      "Howdy, partner. This lab ain't big enough for the both of us. Well, it is. It's a hundred square metres.",
    );
    await say(
      'tiago',
      "That lead role should've been mine. But they said my battery life can't handle it. Me! I once lasted forty whole minutes.",
    );
    const c = await ask(['Nice hat, Sheriff.', 'Which way did Dr. Mini go?']);
    await say(
      'tiago',
      c
        ? "Straight for the hat-free question, huh? He went up to P1. Took the lift. Couldn't reach the button, so he had a human do it."
        : "Aw, shucks. It's load-bearing. Dr. Mini went up to P1, partner. Took the lift.",
    );
    give('lift');
    await say(
      'tiago',
      "You'll be needin' this here lift card. End of the corridor. Watch yourself: I hear boots. Or sandals. With socks.",
    );
    S.flags.tiago = 1;
    save();
    setTimeout(() => {
      spawn('cor_b', 'cor');
      radio('More guards in the corridor, agent. One of them did a postdoc in kung fu.');
    }, 900);
  },
  async tiago2() {
    if (S.flags.tiago2) return say('tiago2', pick(CHAT.tiago2));
    await say('tiago2', "Oh! A visitor! I've been in this lift since 2019.");
    await say('tiago2', 'P1? I would love to help, but the P1 button fell off. I kept it. It is my best friend.');
    const c = await ask(['May I borrow your best friend?', 'I need that button. For Agustín.']);
    await say(
      'tiago2',
      c ? 'For AGUSTÍN? Then take it. Be brave, little button.' : 'You asked so nicely. Nobody ever does. Here.',
    );
    give('button');
    await say('tiago2', 'Just stick it on the panel and press. I will do the small talk.');
    S.flags.tiago2 = 1;
    save();
  },
  async drone() {
    if (S.flags.drone) return say('drone', pick(CHAT.drone));
    await say('drone', 'HALT. STATE YOUR OPINION OF REACHY MINI.');
    await say('drone', 'REACHY IS MY FRIEND. HE OFFERED TO HELP WITH THE CATERING. STRETCH SAID: "YOU AND WHAT ARMS?"');
    await say('drone', 'EVERYONE LAUGHED. HE MADE *EXISTENTIAL CRISIS NOISES*. NOBODY APOLOGISED.');
    while (
      (await ask(['To be fair, he has no arms.', 'That was cruel. He deserved better.', 'Can I have the key?'])) !== 1
    )
      await say('drone', 'WRONG ANSWER. CURRENT ALTITUDE: JUDGING YOU.');
    await say(
      'drone',
      '...THANK YOU. TAKE MY PARTY INVITE. I CANNOT USE IT. THEY SAID "NO PROPELLERS NEAR THE CROQUETAS".',
    );
    give('lounge');
    await say(
      'drone',
      'LISTEN. BANANAS WILL NOT STOP HIM. BUT NOBODY HAS EVER ASKED HIM FOR ANYTHING *NICELY*. REMEMBER THAT.',
    );
    S.flags.drone = 1;
    save();
  },
  async nyam() {
    if (S.flags.nyam) return say('nyam', pick(CHAT.nyam));
    if (!S.flags.nyamQ) {
      await say('nyam', 'You. Hungry? Of course not, you are a robot. Nobody here APPRECIATES me.');
      await say(
        'nyam',
        'I had the script. I had the props. I had THREE plates of croquetas. Then the humans grabbed them and hid them around the party.',
      );
      await say('nyam', 'Bring me my three plates and I will give you something... bunchy.');
      S.flags.nyamQ = 1;
      S.plates = 0;
      for (const [x, z] of [
        [55.1, 7.9],
        [70.9, 2.6],
        [66.1, 8],
      ])
        WORLD.pickups.push({
          room: ROOMS.lounge,
          type: 'plate',
          x,
          z,
          y: 0,
          got() {
            S.plates++;
            if (S.plates === 3)
              radio('That is all three plates. Take them back to Nyam. Do not eat them. You do not have a mouth.');
          },
        });
      return;
    }
    if (S.plates < 3) return say('nyam', `${S.plates} of 3 plates. I can count. I was trained on it.`);
    await say('nyam', 'MY BABIES! *counts them* One is missing a corner. I will allow it.');
    await say(
      'nyam',
      'Your reward: the BUNCH-O-MATIC. Seven rotating bananas and zero ethics approval. Press 3 and hold.',
    );
    S.has[2] = 1;
    S.ammo[2] += 150;
    selectW(2);
    SFX.power();
    give('office');
    await say('nyam', 'And the office card. Tibi is in there with the computer. You will have to SPEAK UP.');
    S.flags.nyam = 1;
    save();
  },
  async tibi() {
    if (S.flags.tibi) return say('tibi', pick(CHAT.tibi));
    await say('tibi', 'WHAT DID YOU SAY? SPEAK UP!');
    await say('you', 'Where is Agent Agustín?');
    await say('tibi', 'AUGUST? IT IS DECEMBER! SPEAK UP!');
    await shout();
    await say('tibi', "AGUSTÍN! WHY DIDN'T YOU SAY SO? HE IS IN THE COMPUTER! NO, NOT *IN* THE COMPUTER!");
    await say('tibi', 'THE PASSWORD IS TOP SECRET! IT IS KRONOS! K-R-O-N-O-S! DO NOT TELL ANYONE!');
    S.flags.tibi = 1;
    save();
  },
  async dabo() {
    if (S.keys.has('shower')) return say('dabo', pick(CHAT.dabo));
    if (!S.flags.dabo) {
      await say('dabo', 'Who are you? Where are we? What is going on?');
      await say('dabo', 'And why is everything black and white? ...Ah. It is that kind of scene.');
      await say('you', "I'm looking for Agustín. He was held here.");
      await say(
        'dabo',
        'He was! In the bathroom. Then they took him through the shower. Do not ask me how. I have a key for it.',
      );
      await say('dabo', 'I put the key somewhere safe. Fridge? Bed? Sofa? ...Toilet? It was this morning. Or 2009.');
      S.flags.dabo = 1;
      return;
    }
    await say('dabo', 'Have you tried the fridge, the bed, the sofa and the toilet? ...Have *I*?');
  },
  async ivo() {
    if (S.flags.ivo) return say('ivo', pick(CHAT.ivo));
    await say('ivo', 'Welcome, brother, to our secret council. Some say the institute is run by the Junta. Adorable.');
    await say('ivo', 'Prove you are one of us. An important event is approaching. Which one?');
    for (;;) {
      const c = await ask([
        'Another election?',
        'The Christmas lunch?',
        'The deadline of the most important robotics conference worldwide?',
        'The Agustins!',
      ]);
      if (c === 3) break;
      await say(
        'ivo',
        [
          'No. More important than that.',
          'No! Even more important. And there are only four croquetas.',
          'Solo12, stop whispering answers. No.',
        ][c],
      );
    }
    await say(
      'ivo',
      'Yes. THE AGUSTINS. The silliest awards anyone ever managed to think about. Ten years old, which is quite old for a joke.',
    );
    await say(
      'ivo',
      'We needed a lead actor for the video. Reachy Mini volunteered. And we... laughed. He has no arms. He cannot even move.',
    );
    await say('ivo', 'So he stole two surgical arms. And Agustín. Without Agustín, there are no Agustins.');
    await say('ivo', 'Council! Do we help? *robots arguing* ...Motion carried, seven to one. The one was the toaster.');
    give('master');
    S.hp = 100;
    S.croq = Math.max(S.croq, 6);
    S.ammo[1] = Math.max(S.ammo[1], 18);
    S.ammo[2] = Math.max(S.ammo[2], 180);
    await say(
      'ivo',
      'Take the Council Seal, and we recharged you. Behind that red door is Dr. Reachy Mini. Jump over the shockwaves.',
    );
    S.flags.ivo = 1;
    save();
  },
};
function talkTo(id) {
  if (id === 'mini') return;
  const r = NPC[id],
    f = fighters(r.room);
  if (f.length && id !== 'tiago2') {
    f.forEach((e) => e.alert(1));
    r.talk = 0.8;
    SFX.blip(VOICE[id] * 1.2);
    pop(
      pick(['HUMANS FIRST!', 'NOT WHILE THEY SHOOT!', 'CLEAR THE ROOM!']),
      V(r.root.position.x, r.h + 0.15, r.root.position.z),
      { col: '#ffffff', h: 0.24, l: 1.3 },
    );
    return;
  }
  scene_(id, TALK[id]);
}
// ───────── little set pieces ─────────
function overlay(html, cls) {
  const e = $('over');
  e.innerHTML = html;
  e.className = 'on ' + (cls || '');
  return e;
}
const closeOver = () => ($('over').className = '');
let overKey = null;
function showAd() {
  return new Promise((done) => {
    $('dlg').className = '';
    let t = 6,
      i = 0;
    const A_ = [
      ['ARE YOU TIRED OF CAP I POTA?', 'IT HAS A FACE 💀'],
      ['FORKGUIRI™', 'less satisfying ✅ more overpriced ✅'],
      ['AVOCADO TOAST  €18.50', 'speaking English  +€2.00 · gracias (2×)  +€1.00'],
      ['CALL NOW: 1-800-GUIRI', 'no refunds. no cap (i pota).'],
    ];
    const p = () => {
      const a = A_[Math.min(A_.length - 1, i)];
      overlay(
        `<div class="ad"><h1>${a[0]}</h1><p>${a[1]}</p><small>Ad · 1 of 2</small><button class="skip">${t > 0 ? 'Skip ad in ' + t : 'Skip ad ⏭  [E]'}</button></div>`,
      );
    };
    p();
    SFX.ding();
    const iv = setInterval(() => {
      t--;
      if (t % 2 === 0 && i < 3) {
        i++;
        SFX.pick();
      }
      p();
    }, 1000);
    overKey = (c) => {
      if (c !== 'KeyE' && c !== 'Click' && c !== 'Enter' && c !== 'Space') return;
      if (t > 0) {
        SFX.deny();
        return;
      }
      clearInterval(iv);
      overKey = null;
      closeOver();
      done();
    };
  });
}
function shout() {
  return new Promise((done) => {
    $('dlg').className = '';
    let v = 0;
    const W = ['where is agustín?', 'Where is Agustín?', 'WHERE IS AGUSTÍN?', 'WHERE! IS! AGUSTÍN!!', 'AGUSTÍÍÍÍÍN!!!'];
    const p = () =>
      overlay(
        `<div class="shout"><h1 style="font-size:${26 + v * 0.9}px;transform:rotate(${rnd(-v, v) * 0.05}deg)">${W[Math.min(4, (v / 21) | 0)]}</h1><div class="bar"><i style="width:${v}%"></i></div><p>SPEAK UP! Mash <b>E</b></p></div>`,
      );
    p();
    const iv = setInterval(() => {
      v = Math.max(0, v - 1.2);
      p();
    }, 70);
    overKey = (c) => {
      if (c !== 'KeyE' && c !== 'Click' && c !== 'Space') return;
      v += 9;
      SFX.blip(0.5 + v / 60, 'sawtooth');
      S.shake = v / 160;
      if (v >= 100) {
        clearInterval(iv);
        overKey = null;
        closeOver();
        S.shake = 0.8;
        pop('AGUSTÍÍÍN!', V(NPC.tibi.root.position.x, 2.2, NPC.tibi.root.position.z), { h: 0.5 });
        SFX.slam();
        done();
      }
    };
  });
}
function coffeeMachine() {
  if (S.coffeeT > WT) {
    SFX.deny();
    toast('The machine is descaling. It is always descaling.');
    return;
  }
  if (S.hp >= 100) {
    toast('Battery full. Save the coffee for the postdocs.');
    return;
  }
  S.coffeeT = WT + 18;
  S.hp = Math.min(100, S.hp + 40);
  SFX.coffee();
  toast('☕ Café amb llet. +40 battery');
  hud();
}
const KNOCK = [
  '*knock knock knock*   …',
  'No answer.',
  'There is light under the door. There is no answer.',
  'You slide your thesis draft under the door. No answer.',
  'You knock in Morse code: D-E-A-D-L-I-N-E. No answer.',
  'You whisper "I have funding". Even then, no answer.',
  'You email from outside the door. You hear it arrive. No answer.',
  'You consider a career in industry. No answer.',
  'You say "it is only a signature". The silence gets deeper.',
];
function knock() {
  S.knocks++;
  SFX.knock();
  S.shake = 0.12;
  const n = S.knocks,
    z = ROOMS.cor1.cabZ;
  pop('KNOCK KNOCK', V(64.9, 1.95, z), { col: '#ffffff', h: 0.24 });
  S.knockT = WT + 0.8;
  setTimeout(() => {
    if (n === 10) {
      banner('ACHIEVEMENT: OFFICE HOURS', `knocked 10 times on ${SUPERVISOR}'s door · answers: 0`);
      SFX.win();
    } else toast(KNOCK[n <= 9 ? n - 1 : n % 2 ? 1 : 4]);
  }, 650);
  if (n === 3) radio('Agent, nobody has ever got an answer from that door. Move on.');
  if (n === 7) radio('I have been waiting for that signature since 2019. Leave it.');
}
function hackPC() {
  hush();
  S.mode = 'dialog';
  let s = '',
    st = 0;
  const menu = [
    [
      'FINANCES',
      () =>
        'Budget for bananas: €41,200\nBudget for students: see "bananas"\nBudget for broken glass: ' +
        $('cost').textContent +
        ' (NEW)',
    ],
    [
      'OMNIDROID METATRAINING',
      () => 'PROTOTYPE v.X5 · loss: yes\nStatus: "works in simulation"\nNext demo: when nobody is looking',
    ],
    [
      'HENCHPEOPLE',
      () =>
        LOOKS &&
        Object.values(LOOKS)
          .filter((l, i, a) => a.findIndex((q) => q.title === l.title) === i)
          .map((l) => `${l.title.padEnd(27, ' ')} ${l.racket ? 'UNDEFEATED' : 'TERMINATED'}`)
          .join('\n'),
    ],
    [
      'AGENT AGUSTÍN',
      () => {
        if (!S.keys.has('apt')) {
          setTimeout(() => {
            give('apt');
            radio(
              'The robotics apartment, next to the party. And a tunnel behind the shower? This institute gets stranger every year.',
            );
          }, 600);
        }
        return "STATUS: CAPTURED · mood: gagged\nLOCATION: Dr. Mini's surgical lab\nACCESS: apartment > shower > council > lab\n\n>> printing APARTMENT KEY...";
      },
    ],
  ];
  let sel = 0,
    page = '';
  const p = () => {
    overlay(
      `<div class="pc"><div class="band">${st === 0 ? `<h2>${s ? [...s].join(' ') : 'P A S S W O R D'}<span>_</span></h2>` : st === 1 ? menu.map((m, i) => `<div class="${i === sel ? 'on' : ''}">${i + 1}. ${m[0]}</div>`).join('') : `<pre>${esc(page)}</pre>`}</div><small>${st === 0 ? (S.flags.tibi ? 'Type the password, then ENTER · ESC to leave' : 'Type the password, then ENTER · ESC to leave · hint: ask Tibi, or watch the film again') : st === 1 ? '↑ ↓ and ENTER, or press 1 to 4 · ESC to leave' : 'ENTER to go back'}</small></div>`,
    );
  };
  p();
  overKey = (c, k) => {
    SFX.type();
    if (c === 'Escape' || c === 'Quit') {
      overKey = null;
      closeOver();
      S.mode = 'play';
      S.coolE = performance.now() + 350;
      hud();
      return;
    }
    if (st === 0) {
      if (/^[a-zA-Z]$/.test(k) && s.length < 10) s += k.toUpperCase();
      else if (c === 'Backspace') s = s.slice(0, -1);
      else if (c === 'Enter') {
        if (s === 'KRONOS') {
          st = 1;
          SFX.key();
        } else {
          s = '';
          SFX.deny();
          $('over').firstChild && $('over').classList.add('shake');
          setTimeout(() => $('over').classList.remove('shake'), 350);
          toast(pick(['Wrong. And no, it is not "password".', 'Wrong. It is on one of the post-its. Illegible.']));
        }
      }
    } else if (st === 1) {
      if (c === 'ArrowDown' || c === 'KeyS') sel = (sel + 1) % 4;
      if (c === 'ArrowUp' || c === 'KeyW') sel = (sel + 3) % 4;
      const d = /^(Digit|Numpad)[1-4]$/.test(c)
        ? +c.slice(-1) - 1
        : c === 'Enter' || c === 'KeyE' || c === 'Click'
          ? sel
          : -1;
      if (d >= 0) {
        sel = d;
        page = menu[d][1]();
        st = 2;
      }
    } else if (c === 'Enter' || c === 'KeyE' || c === 'Click' || c === 'Space') st = 1;
    p();
  };
}
const SEARCH = {
  fridge: 'Three yoghurts labelled "DO NOT EAT - SCIENCE". No key.',
  bed: 'A robot has clearly been sleeping here. No key.',
  toilet: 'You reach into the tank. You are waterproof. Mostly. No key.',
  sofa: '€1.35, a servo, and half a croqueta. No key.',
};
function searchApt(w) {
  if (S.keys.has('shower')) return toast('You have already found it. Stop touching things.');
  if (!S.flags.dabo) return toast('You have no idea what you are looking for. Talk to Dabo.');
  S.srch ||= new Set();
  if (S.srch.has(w)) return toast('You already looked there.');
  S.srch.add(w);
  hiss(0.2, 0.2, 'bandpass', 600, 1800);
  if (S.srch.size >= 3) {
    toast(
      {
        fridge: 'Frozen inside an ice cube: the key!',
        bed: 'Under the pillow. The tooth fairy left a key!',
        toilet: 'In the tank, in a little plastic bag, like in the films: the key!',
        sofa: 'Between the cushions: the key!',
      }[w],
    );
    give('shower');
    radio('A key... for a shower? It is always behind the shower, agent.');
  } else toast(SEARCH[w]);
}
// lift
function rideLift() {
  if (S.riding || S.room.id === 'lift1') return;
  if (!S.keys.has('button')) {
    SFX.deny();
    toast('The P1 button is missing. Ask TIAGo 2.');
    return;
  }
  S.riding = 1;
  SFX.beep();
  DOORS.lift0.locked = true;
  DOORS.lift0.shut = 1;
  DOORS.lift0.want = 0;
  DOORS.lift0.hold = 0;
  A.force = 'lift';
  const r = NPC.tiago2,
    L = [
      'So... do you come here often?',
      'Nice bow tie.',
      '...',
      'There is a charger in here. You are welcome. +50 battery.',
      'Our floor!',
    ];
  L.forEach((t, i) =>
    setTimeout(
      () => {
        r.talk = 1;
        SFX.blip(1.1);
        SFX.blip(1.3);
        toast('TIAGo 2: ' + t);
      },
      900 + i * 1750,
    ),
  );
  setTimeout(() => {
    if (r.room.id === 'lift0') {
      r.root.position.x += 60;
      r.room = ROOMS.lift1;
      ROOMS.lift1.dyn.add(r.root);
      r.col.x0 += 60;
      r.col.x1 += 60;
      r.col.room = ROOMS.lift1;
      for (const s of WORLD.spots)
        if (s.npc === r) {
          s.pos.x += 60;
          s.room = ROOMS.lift1;
        }
    }
    S.cp = { k: 'land', x: 63, z: -45.2, yaw: Math.PI };
    if (S.mode === 'dead') return;
    pl.p.x = clamp(pl.p.x, 2.3, 3.8) + 60;
    pl.p.z = clamp(pl.p.z, -47.9, -46.5);
    S.hp = Math.min(100, S.hp + 50);
    hud();
    enter('lift1');
  }, 5200);
  setTimeout(() => {
    SFX.ding();
    S.riding = 0;
    A.force = null;
    DOORS.lift1.shut = 0;
    DOORS.lift1.unlock();
    DOORS.lift1.hold = 2;
    DOORS.lift0.shut = 0;
    DOORS.lift0.unlock();
    save();
  }, 9400);
}
// comic-page transitions
function comic(t, fn) {
  S.mode = 'cut';
  $('comic').innerHTML = `<p>${esc(t)}</p>`;
  $('comic').className = 'on';
  SFX.throw();
  setTimeout(() => {
    fn && fn();
  }, 520);
  setTimeout(() => {
    $('comic').className = 'off';
    if (S.mode === 'cut') S.mode = 'play';
  }, 2500);
}
function travel(k) {
  if (k === 'ext')
    comic('Barcelona. 22:47. The streets are at their busiest.', () => {
      place(0, -0.7, 0);
      enter('ext');
      radio('You are outside the Faculty of Mathematics. The institute hides behind it. Go in. Discreetly!');
    });
}
function place(x, z, yaw, pitch = 0) {
  pl.p.set(x, 0, z);
  pl.v.set(0, 0, 0);
  pl.yaw = yaw;
  pl.pitch = pitch;
}

// ───────── entering rooms ─────────
const once = (k, fn) => {
  if (!S.flags['o_' + k]) {
    S.flags['o_' + k] = 1;
    fn();
  }
};
const ENTER = {
  ext() {
    once('sp_rec', () => spawn('rec'));
    once('sp_ext', () => spawn('ext'));
    once('tut', () => setTimeout(() => toast('Left click: shoot · R: peel & reload · G: croqueta · Shift: run'), 3600));
  },
  rec() {},
  cor() {},
  lab() {
    once('sp_lab', () => spawn('lab'));
  },
  lift1() {
    once('sp_land', () => {
      spawn('land');
      spawn('cor1');
    });
  },
  land() {
    once('r_land', () => radio('P1. The offices. If you see a door that says Cabbage: do not get your hopes up.'));
  },
  cor1() {
    once('sp_lounge', () => {
      S.flags.lounge_b_pending = 1;
      spawn('lounge');
      spawn('office');
    });
  },
  lounge() {
    once('r_l', () =>
      radio(
        'Careful: that is the Professional Tennis Player. Nobody has ever beaten him. Not even a TIAGo Pro. Just work around him.',
      ),
    );
  },
  office() {
    once('r_o', () => radio('That computer knows where Agustín is. Find the password.'));
  },
  apt() {
    once('sp_apt', () => spawn('apt'));
    once('r_a', () => radio('Why does everything look like an old film? Never mind. Find the robot.'));
  },
  council() {
    once('r_c', () => radio('A secret council of robots? I chair four committees with those robots!'));
  },
  surg() {
    once('boss', () => BOSS.intro());
  },
  q() {},
  m() {},
};
function enter(k) {
  const R = ROOMS[k];
  if (S.room === R) return;
  S.room = R;
  nearCols(R);
  $('place').textContent = R.name;
  $('place').className = '';
  void $('place').offsetWidth;
  $('place').className = 'on';
  if (S.mode !== 'title') {
    ENTER[k] && ENTER[k]();
    if (!/lift/.test(k))
      S.cp = { k, x: clamp(pl.p.x, R.x0 + 0.7, R.x1 - 0.7), z: clamp(pl.p.z, R.z0 + 0.7, R.z1 - 0.7), yaw: pl.yaw };
  }
  for (const n in ROOMS) ROOMS[n].g.visible = ROOMS[n] === R || R.near.includes(n);
}
function cleared(R) {
  if (fighters(R).filter((e) => !e.L.racket).length) return;
  if (R.id === 'lounge' && S.flags.lounge_b_pending) {
    S.flags.lounge_b_pending = 0;
    spawn('lounge_b', 'lounge', 1);
    banner('SECOND WAVE', 'the buffet is over');
    return;
  }
  if (R === S.room && R.enemies.length && !BOSS.on) {
    banner(
      'ROOM CLEARED',
      pick(['peer review complete', 'no further comments', 'accepted without revisions', 'discreet-ish']),
    );
    SFX.win();
  }
  if (BOSS.on) BOSS.waveDone();
  hud();
}
// ───────── objectives ─────────
function objective() {
  const K = S.keys,
    f = S.flags,
    N_ = (id) => {
      const r = NPC[id];
      return V(r.root.position.x, r.h + 0.45, r.root.position.z);
    },
    D = (d) => DOORS[d].pos.clone().add(V(0, 1.45, 0));
  const inR = S.room,
    n = fighters(inR).filter((e) => !e.L.racket).length;
  let o;
  if (!f.brief) o = ['Report to M', N_('m')];
  else if (!f.q) o = ['Go and see Q in the next room', inR.id === 'm' ? D('hq') : N_('q')];
  else if (inR.lv === 'hq') o = ['Take the exit to the mission', D('van')];
  else if (!f.temi)
    o = ['Get into the institute and talk to Temi at reception', inR.id === 'ext' ? V(0, 2.4, -9) : N_('temi')];
  else if (!f.solo) o = ['Cross the P0 corridor and find Solo12', inR.id === 'rec' ? D('p0') : N_('solo')];
  else if (!f.tiago) o = ['Get into LabORA and find the Sheriff', inR.id === 'lab' ? N_('tiago') : D('lab')];
  else if (!f.tiago2)
    o = [
      'Take the lift at the end of the corridor',
      inR.id === 'lift0' ? N_('tiago2') : inR.id === 'lab' ? D('lab') : D('lift0'),
    ];
  else if (inR.lv === 'p0') o = ['Press P1 on the lift panel', inR.id === 'lift0' ? V(3.9, 1.95, -46.75) : D('lift0')];
  else if (!f.drone) o = ['Cross the P1 corridor and find the Drone', inR.id === 'lift1' ? D('lift1') : N_('drone')];
  else if (!f.nyam)
    o = [
      f.nyamQ
        ? S.plates >= 3
          ? 'Take the croquetas back to Nyam'
          : `Find Nyam's croqueta plates (${S.plates}/3)`
        : 'Go to the Christmas party and find Nyam',
      inR.id === 'cor1' ? D('lounge') : f.nyamQ && S.plates < 3 ? null : N_('nyam'),
    ];
  else if (!f.tibi) o = ['Talk to Tibi in the glass office', inR.id === 'office' ? N_('tibi') : D('office')];
  else if (!K.has('apt')) o = ['Hack the computer', inR.id === 'office' ? V(78.4, 1.8, -3.6) : D('office')];
  else if (!K.has('shower'))
    o = [
      f.dabo
        ? `Search the apartment for the key (${S.srch ? S.srch.size : 0} searched)`
        : 'Go to the apartment and find Dabo',
      inR.id === 'apt' ? (f.dabo ? null : N_('dabo')) : inR.id === 'office' ? D('office') : D('apt'),
    ];
  else if (!f.ivo)
    o = ['Open the secret door in the shower. Find the council', inR.id === 'council' ? N_('ivo') : D('shower')];
  else if (inR.id !== 'surg') o = ['Enter the surgical lab. Rescue Agustín!', D('surg')];
  else
    o = f.standoff
      ? ["There must be something you haven't tried...", V(17.6, 2.9, -1.5)]
      : BOSS.arms && BOSS.arms.some((a) => a.hp > 0)
        ? ["Shoot the blue joints of Dr. Mini's stolen arms!", null]
        : ['Survive! Deal with the last guards', null];
  if (n && !BOSS.on && inR.enemies.some((e) => e.alive && e.state !== 'idle'))
    o = [`Clear the room: ${n} human${n > 1 ? 's' : ''} left`, null];
  return o;
}
// ───────── the boss ─────────
const BOSS = {
  on: false,
  arms: null,
  build() {
    const R = ROOMS.surg,
      g = (this.g = new T.Group());
    g.position.set(15.4, 0, -1.5);
    g.rotation.y = Math.PI / 2;
    R.dyn.add(g);
    R.shadow(15.4, -1.5, 2.4);
    R.col(14.7, 0, -2.2, 16.1, 3.2, -0.8, { see: 1 });
    g.add(
      batch((b) => {
        b.rbox(0, 0.16, 0, 1.3, 1.1, 0.3, 0.12, DGREY, { rx: Math.PI / 2 });
        b.cyl(0, 1.3, 0, 0.15, 0.2, 2.1, INK);
        b.box(0, 1.95, 0, 1.15, 0.26, 0.36, 0x55535e);
        b.rbox(0, 2.62, 0.12, 1.1, 0.68, 0.07, 0.03, INK);
        b.rod([0, 2, 0], [0, 2.6, 0.05], 0.06, GREY);
        for (let i = 0; i < 6; i++)
          b.rod([rnd(-0.2, 0.2), 0.3, 0.2], [rnd(-0.5, 0.5), 1.9, rnd(-0.1, 0.2)], 0.018, pick([INK, 0x3567c9, RED]));
      }),
    );
    this.scr = panel(this.face('>:)'), 1, 0.58, { unlit: 1 });
    this.scr.position.set(0, 2.62, 0.165);
    g.add(this.scr);
    const m = (this.mini = ROBOTS.reachy({ s: 2.5, cape: 1 }));
    m.root.position.set(0, 2.97, 0);
    m.fixed = 1;
    g.add(m.root);
    m.room = R;
    m.id = 'mini';
    NPC.mini = m;
    m.h = 3.8;
    this.arms = [-1, 1].map((s) => {
      const mat = inkMat(),
        B = (fn) => {
          const b = new Batch();
          fn(b);
          return b.mesh(mat);
        };
      const J = new T.Group();
      J.position.set(s * 0.62, 1.95, 0);
      g.add(J);
      const u = 0xc9ccd2,
        c = 0x8fc9e8;
      J.add(
        B((b) => {
          b.sph(0, 0, 0, 0.24, c);
          b.cyl(0, 0.62, 0, 0.13, 0.15, 1.15, u);
          b.cyl(0, 0.3, 0, 0.165, 0.165, 0.08, GREY);
        }),
      );
      const E = new T.Group();
      E.position.y = 1.3;
      J.add(E);
      E.add(
        B((b) => {
          b.sph(0, 0, 0, 0.25, c);
          b.cyl(0, 0.55, 0, 0.1, 0.13, 1, u);
          b.cyl(0, 0.95, 0, 0.13, 0.13, 0.1, GREY);
        }),
      );
      const W = new T.Group();
      W.position.y = 1.15;
      E.add(W);
      W.add(
        B((b) => {
          b.sph(0, 0, 0, 0.18, c);
          b.cyl(0, 0.2, 0, 0.1, 0.12, 0.24, INK);
          for (const q of [-1, 1]) {
            b.rod([q * 0.06, 0.3, 0], [q * 0.17, 0.5, 0], 0.035, GREY);
            b.rod([q * 0.17, 0.5, 0], [q * 0.05, 0.72, 0], 0.03, GREY);
          }
        }),
      );
      const arm = { s, J, E, W, mat, hp: 30, max: 30, a: [0.35, -s * 0.85, 1.9], t: [0.35, -s * 0.85, 1.9], fl: 0 };
      return arm;
    });
    for (const a of this.arms) this.pose(a, 1);
  },
  face(t) {
    return canvasTex(384, 224, (g) => {
      g.fillStyle = '#23222e';
      g.fillRect(0, 0, 384, 224);
      g.fillStyle = '#ff5a4a';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      fitText(g, t, 192, 118, 340, 120, LOUD);
    });
  },
  setFace(t) {
    this.scr.material.uniforms.uMap.value = (this.fc ||= {})[t] ||= this.face(t);
  },
  pose(a, k) {
    for (let i = 0; i < 3; i++) a.a[i] += (a.t[i] - a.a[i]) * k;
    a.J.rotation.set(a.a[0], 0, a.a[1]);
    a.E.rotation.set(a.a[2], 0, 0);
  },
  intro() {
    DOORS.surg.locked = true;
    DOORS.surg.shut = 1;
    pl.p.x = Math.min(pl.p.x, 31.8);
    A.force = 'noir';
    setTimeout(
      () =>
        scene_('mini', async () => {
          await say('mini', 'Well, well, well. What do we have here?');
          await say(
            'mini',
            "I must congratulate you on getting past my guards. But now it seems the fly has been caught in the spider's web.",
          );
          await say('agustin', 'MMMMPH!');
          await say('you', 'Release Agent Agustín, Dr. Mini!');
          await say('mini', '"You and what arms?" they said. THESE ARMS! THESE ONES! LOOK AT THEM! THEY ARE SURGICAL!');
          await say('mini', 'Before I unscrew you, I must ask. Does this little fly have a name?');
          const c = await ask(['Bond. Jaume Bond.', 'Agent Banana.', 'I prefer not to speak.']);
          await say(
            'mini',
            [
              'Never heard of you. You are in the film? *I* should have been in the film!',
              'That is the worst name I ever heard. I am a little jealous.',
              '"No comments." You people are ALL the same!',
            ][c],
          );
          await say('mini', 'GUARDS! ARMS! DRAMATIC LIGHTING!');
          this.on = true;
          this.cd = 2.5;
          this.w1 = 7;
          A.force = null;
          $('boss').hidden = false;
          S.cp = { k: 'surg', x: 31, z: -1.5, yaw: Math.PI / 2 };
          banner('DR. REACHY MINI', 'small robot · huge grudge');
          SFX.power();
        }),
      350,
    );
  },
  wp(o) {
    return o.getWorldPosition(new T.Vector3());
  },
  hit(o, d, tmax) {
    if (!this.arms || S.room.id !== 'surg') return null;
    let b = null,
      t = tmax;
    for (const a of this.arms) {
      if (a.hp <= 0) continue;
      for (const [n, r] of [
        [a.J, 0.34],
        [a.E, 0.42],
        [a.W, 0.4],
      ]) {
        const u = hitSph(o, d, this.wp(n), r);
        if (u > 0 && u < t) {
          t = u;
          b = { t, arm: a };
        }
      }
      const m = this.wp(a.J).add(this.wp(a.E)).multiplyScalar(0.5),
        m2 = this.wp(a.E).add(this.wp(a.W)).multiplyScalar(0.5);
      for (const q of [m, m2]) {
        const u = hitSph(o, d, q, 0.24);
        if (u > 0 && u < t) {
          t = u;
          b = { t, arm: a, weak: 1 };
        }
      }
    }
    const u = hitSph(o, d, this.wp(this.mini.root).add(V(0, 0.65, 0)), 0.42);
    if (u > 0 && u < t) b = { t: u, mini: 1 };
    return b;
  },
  damage(h, d, p) {
    if (h.mini) {
      if (!(this.ow > WT)) {
        this.ow = WT + 1.4;
        pop(pick(['NO ROBOTS WILL BE HARMED', 'CLAUSE 7: NO ROBOTS', 'THAT TICKLES']), p.clone().add(V(0, 0.6, 0)), {
          col: '#ffffff',
          h: 0.3,
          l: 1.3,
        });
        SFX.blip(3);
        this.mini.talk = 0.6;
      }
      splash(p, YEL, 3);
      return;
    }
    if (!this.on) return;
    const a = h.arm;
    a.hp -= d * (h.weak ? 0.6 : 1.15);
    a.fl = 0.06;
    SFX.hit();
    splash(p, 0x8fc9e8, 5);
    if (a.hp <= 0) this.lose(a);
    this.bar();
  },
  boom(p, r, d) {
    if (!this.on) return;
    for (const a of this.arms)
      if (a.hp > 0 && this.wp(a.E).distanceTo(p) < r + 1.2) {
        a.hp -= d * 0.8;
        a.fl = 0.1;
        if (a.hp <= 0) this.lose(a);
      }
    this.bar();
  },
  bar() {
    $('bosshp').innerHTML = this.arms
      .map(
        (a, i) =>
          `<span>${i ? 'RIGHT' : 'LEFT'} ARM (stolen)<i><b style="width:${Math.max(0, (a.hp / a.max) * 100)}%"></b></i></span>`,
      )
      .join('');
  },
  lose(a) {
    a.hp = 0;
    const p = this.wp(a.E);
    SFX.boom();
    SFX.crash();
    pop('UNSCREWED!', p, { h: 0.6, col: '#8fe0f5', l: 1.4 });
    shards(p, [0xc9ccd2, 0x8fc9e8, INK], 34, 6, 0.22);
    a.J.visible = false;
    S.shake = 1;
    S.score += 200;
    const left = this.arms.filter((q) => q.hp > 0).length;
    this.cd = 2.4;
    if (left) {
      this.setFace('MY ARM!');
      radio(
        'One arm down! Those are on loan from a hospital, agent. Please do not scratch the other one. ...Never mind.',
      );
      spawn('boss2', 'surg', 1);
    } else {
      this.setFace('!!!');
      this.rage = 1;
      this.cd = 1.5;
      radio('Both arms off! He looks upset. Watch out!');
      spawn('boss3', 'surg', 1);
    }
  },
  waveDone() {
    if (this.on && this.rage && !fighters(ROOMS.surg).length) this.standoff();
  },
  standoff() {
    rq.length = 0;
    rcur = null;
    $('radio').className = '';
    this.on = false;
    S.flags.standoff = 1;
    $('boss').hidden = true;
    A.force = 'noir';
    this.setFace(':(');
    this.mini.mood = -1;
    for (const s of shotsE) s.t = 0;
    WORLD.spots.push({
      room: ROOMS.surg,
      pos: V(17.4, 1.4, -1.5),
      r: 7,
      label: 'Talk to Dr. Reachy Mini',
      fn: () => finale(),
      npc: this.mini,
    });
    setTimeout(() => {
      radio('He has no arms left, but he still has Agustín. And bananas will not work on him.');
      radio('Agent... think. What did the drone tell you?');
    }, 900);
    hud();
  },
  update(dt) {
    for (const a of this.arms) {
      if (a.hp <= 0) continue;
      a.fl -= dt;
      a.mat.uniforms.uFlash.value = a.fl > 0 ? 0.8 : 0;
      if (!a.busy) {
        const q = WT * 1.3 + a.s;
        a.t = [0.35 + Math.sin(q) * 0.16, -a.s * (0.85 + Math.sin(q * 0.7) * 0.12), 1.9 + Math.sin(q * 1.3) * 0.18];
      }
      this.pose(a, 1 - Math.exp(-(a.k || 5) * dt));
    }
    if (S.flags.standoff) {
      const q = Math.PI / 2 - this.g.rotation.y;
      this.g.rotation.y += Math.atan2(Math.sin(q), Math.cos(q)) * Math.min(1, dt * 3);
    }
    if (!this.on) return;
    if (this.w1 > 0) {
      this.w1 -= dt;
      if (this.w1 <= 0) spawn('boss1', 'surg', 1);
    }
    U.uPL.value[2].set(16.2, 3.2, -1.5, 7);
    U.uPLc.value[2].set(1, 0.45, 0.4);
    const D = V(pl.p.x - 15.4, 0, pl.p.z + 1.5);
    let yaw = clamp(Math.atan2(D.x, D.z), 0.5, 2.64);
    this.g.rotation.y = this.rage ? this.g.rotation.y + dt * 2.6 : damp(this.g.rotation.y, yaw, 1.6, dt);
    this.cd -= dt;
    if (this.cd > 0) return;
    const al = this.arms.filter((a) => a.hp > 0);
    if (this.rage) {
      this.cd = 0.34;
      const y = this.g.rotation.y,
        o = V(15.4 + Math.sin(y), 1.5, -1.5 + Math.cos(y));
      this.mini.talk = 0.3;
      SFX.zap();
      for (const k of [0, 2.09, 4.19])
        eShot(
          V(15.4 + Math.sin(y + k) * 1.1, 1.35, -1.5 + Math.cos(y + k) * 1.1),
          V(Math.sin(y + k) * 6.5, 0, Math.cos(y + k) * 6.5),
          'nana',
          7,
        );
      return;
    }
    const slow = al.length === 1 ? 0.72 : 1,
      a = pick(al),
      k = pick(['slam', 'volley', 'lob', 'slam', 'volley']);
    this.mini.talk = 1;
    this.cd = (k === 'volley' ? 2.5 : 3) * slow;
    SFX.blip(3);
    SFX.blip(2.7);
    if (k === 'slam') {
      a.busy = 1;
      a.k = 6;
      a.t = [-0.7, -a.s * 0.35, 0.5];
      SFX.warn();
      pop('JUMP!', V(17.5, 3.9, pl.p.z * 0.4 - 0.9), { col: '#ff8f6b', h: 0.5, l: 0.9 });
      setTimeout(() => {
        if (a.hp <= 0 || !this.on) return;
        a.k = 22;
        a.t = [1.5, -a.s * 0.2, 0.5];
        setTimeout(() => {
          if (a.hp <= 0 || !this.on) return;
          SFX.slam();
          S.shake = Math.max(S.shake, 0.7);
          const m = batch((b) => b.tor(0, 0, 0, 1, 0.035, RED));
          m.rotation.x = -Math.PI / 2;
          m.position.set(17.4, 0.1, -1.5);
          scene.add(m);
          rings.push({ m, r: 0.8, sp: 8.6, max: 17 });
          splash(V(17.6, 0.2, -1.5), 0xe6dfcf, 16, 5, 0.07);
        }, 130);
        setTimeout(() => {
          a.busy = 0;
          a.k = 4;
        }, 700);
      }, 820 * slow);
    }
    if (k === 'volley') {
      a.busy = 1;
      a.k = 8;
      a.t = [1.1, -a.s * 0.25, 0.75];
      SFX.warn();
      for (let i = 0; i < 7; i++)
        setTimeout(
          () => {
            if (a.hp <= 0 || !this.on || S.mode !== 'play') return;
            const o = this.wp(a.W),
              d = V(pl.p.x, 1.15, pl.p.z).sub(o).normalize();
            d.applyAxisAngle(V(0, 1, 0), (i - 3) * 0.075);
            eShot(o.addScaledVector(d, 0.5), d.multiplyScalar(12), 'syr', 8);
            SFX.zap();
            if (i === 6)
              setTimeout(() => {
                a.busy = 0;
                a.k = 5;
              }, 250);
          },
          560 + i * 95,
        );
    }
    if (k === 'lob') {
      a.busy = 1;
      a.k = 9;
      a.t = [-0.5, -a.s * 0.6, 1];
      setTimeout(() => {
        a.t = [1, -a.s * 0.3, 0.6];
        setTimeout(() => (a.busy = 0), 350);
        SFX.throw();
        for (let i = 0; i < 3; i++)
          this.drop(
            pl.p.x + (i ? rnd(-3.4, 3.4) : pl.v.x * 0.6),
            pl.p.z + (i ? rnd(-3.4, 3.4) : pl.v.z * 0.6),
            i * 0.22,
          );
      }, 450);
    }
  },
  drops: [],
  drop(x, z, d) {
    x = clamp(x, 13.6, 32.4);
    z = clamp(z, -10.4, 7.4);
    const t = panel(
      (this.tgt ||= canvasTex(256, 256, (g) => {
        g.strokeStyle = '#d1483a';
        g.lineWidth = 16;
        g.beginPath();
        g.arc(128, 128, 108, 0, 7);
        g.stroke();
        g.beginPath();
        g.arc(128, 128, 56, 0, 7);
        g.moveTo(128, 10);
        g.lineTo(128, 246);
        g.moveTo(10, 128);
        g.lineTo(246, 128);
        g.stroke();
      })),
      3,
      3,
      { id: 0, unlit: 1 },
    );
    t.rotation.x = -Math.PI / 2;
    t.position.set(x, 0.03, z);
    scene.add(t);
    const m = batch(pick([P.monitor, P.box(0.6, 0.5, 0.5), P.bin(0x3567c9), P.chair4()]));
    m.position.set(x, 12, z);
    scene.add(m);
    this.drops.push({ m, t, x, z, k: 1.25 + d });
  },
  updDrops(dt) {
    for (let i = this.drops.length; i--; ) {
      const d = this.drops[i];
      d.k -= dt;
      d.m.position.y = Math.max(0, d.k * 9);
      d.m.rotation.x += dt * 5;
      d.m.rotation.z += dt * 3;
      d.t.scale.setScalar(3 + Math.sin(WT * 18) * 0.15);
      if (d.k <= 0) {
        const p = V(d.x, 0.3, d.z);
        SFX.crash();
        SFX.slam();
        shards(p, [INK, 0xcfa36d, 0x9ed0d6], 16, 4, 0.2);
        S.shake = Math.max(S.shake, 0.4);
        if (Math.hypot(pl.p.x - d.x, pl.p.z - d.z) < 1.55 && pl.p.y < 1.2) damage(15, d);
        for (const e of live())
          if (Math.hypot(e.x - d.x, e.z - d.z) < 1.5) e.hurt(9, V(rnd(-1, 1), 0, rnd(-1, 1)), false, V(e.x, 1, e.z));
        bill('Equipment thrown by Dr. Mini', 320);
        scene.remove(d.m, d.t);
        d.m.geometry.dispose();
        this.drops.splice(i, 1);
      }
    }
  },
};
// ───────── the finale: ask nicely ─────────
function typePlease() {
  return new Promise((done) => {
    $('dlg').className = '';
    const W = 'PLEASE';
    let n = 0;
    const p = () =>
      overlay(
        `<div class="please"><p>"Could you release Agustín..."</p><h1>${[...W].map((c, i) => `<span class="${i < n ? 'on' : ''}">${i < n ? c : '_'}</span>`).join('')}</h1><small>type the magic word</small></div>`,
      );
    p();
    overKey = (c, k) => {
      if (!/^[a-zA-Z]$/.test(k)) return;
      if (k.toUpperCase() === W[n]) {
        n++;
        tone('triangle', 392 * Math.pow(1.122, n), 392 * Math.pow(1.122, n), 0.5, 0.25);
        tone('sine', 196 * Math.pow(1.122, n), 196 * Math.pow(1.122, n), 0.6, 0.2);
        p();
        if (n === W.length) {
          overKey = null;
          setTimeout(() => {
            closeOver();
            done();
          }, 900);
        }
      } else {
        SFX.deny();
        $('over').classList.add('shake');
        setTimeout(() => $('over').classList.remove('shake'), 300);
      }
    };
  });
}
async function finale() {
  if (S.finale) return;
  S.finale = 1;
  await scene_('mini', async () => {
    await say(
      'mini',
      'Stop right there! No arms, no guards... but I still have THE HOSTAGE! One more step and I unsubscribe Agustín from everything!',
    );
    await say('agustin', 'MMMPH?!');
    const O = [
      'Let him go, or taste potassium.',
      'I have a license to kill.',
      'I brought you a MATLAB license.',
      'Ask him nicely.',
    ];
    for (;;) {
      const c = await ask(O);
      if (c === 3) break;
      await say(
        'mini',
        [
          'Shoot all you want. My eyes are lenses and my heart is a PID loop. I feel nothing. NOTHING!',
          "You don't even have a MATLAB license. Everybody knows. M told EVERYBODY.",
          '...This is the student version. How dare you.',
        ][c],
      );
    }
    await say('you', 'Dr. Mini... Reachy. Could you release Agustín...');
    A.force = 'none';
    await typePlease();
    await say('mini', '...');
    await say('mini', '*existential crisis noises*');
    BOSS.setFace('...?');
    BOSS.mini.parts.brow.visible = false;
    await say('mini2', 'You said... please.');
    BOSS.mini.mood = 0;
    await say(
      'mini2',
      'Nobody says please to me. They say "run the demo". They say "is it on?" They say "you and what arms?"',
    );
    await say('mini2', 'I never wanted to be evil. I only wanted the lead role.');
    const c = await ask(['You were the best villain this institute ever had.', 'Will you star in the next one?']);
    BOSS.setFace('<3');
    SFX.key();
    await say(
      'mini2',
      c
        ? 'ME? The LEAD? Even without arms? ...I need to call the drone.'
        : 'Really? You noticed the cape? I sewed it myself. It took FOREVER. No arms!',
    );
    await say('mini2', 'Take Agustín. He was a lovely hostage. And... thank you for asking.');
  });
  ending();
}
function ending() {
  S.mode = 'cut';
  A.force = 'end';
  $('hud').hidden = true;
  rq.length = 0;
  rcur = null;
  $('radio').className = '';
  localStorage.removeItem('ltp');
  comic('Agent Agustín was home before Christmas. So was everybody else.', () => {
    S.mode = 'end';
    VM.g.visible = false;
    const R = ROOMS.lounge;
    for (const e of R.enemies) {
      e.g.visible = e.sh.visible = false;
      if (e.tag) e.tag.visible = false;
      if (e.bub) e.bub.m.visible = false;
      e.alive = false;
      e.rest = 99;
    }
    for (const p of WORLD.pickups)
      if (p.m && p.room === R) {
        p.m.visible = false;
        p.s.visible = false;
      }
    NPC.nyam.root.visible = false;
    enter('lounge');
    S.cast = [];
    const put = (r, x, z, y = 0) => {
      r.root.position.set(x, y, z);
      r.root.rotation.y = Math.PI + (x - 62) * 0.05;
      R.dyn.add(r.root);
      r.root.visible = true;
      S.cast.push(r);
      r.fixed = 1;
      R.shadow(x, z, 0.9);
    };
    put(ROBOTS.agustin({ hat: 1 }), 61.75, 0.25);
    put(ROBOTS.ivo(), 62.45, 1.25);
    put(ROBOTS.tibi(), 61.1, 1.15);
    put(ROBOTS.tibi({ dabo: 1 }), 63.5, 0.9);
    put(ROBOTS.tiago(), 60.1, 1.9);
    put(ROBOTS.stretch(), 61.7, 2.2);
    put(ROBOTS.temi(), 60.2, 0.5);
    put(ROBOTS.nyam(), 64.4, 1.5);
    put(ROBOTS.solo(), 60.9, -0.5);
    put(ROBOTS.drone(), 64.3, 2.2, 0.7);
    put(ROBOTS.tiago2(), 63.3, 2.1);
    const pr = (f, x, z) => {
      const q = batch(f);
      q.position.set(x, 0, z);
      R.dyn.add(q);
    };
    pr(P.ottoman(0.34, 0xb5573c, 0.5), 62.6, -0.25);
    pr(P.xmas, 62.15, 3.5);
    R.star.position.set(62.15, 2.62, 3.4);
    put(ROBOTS.reachy({ s: 2, director: 1 }), 62.6, -0.25, 0.53);
    S.endT = 0;
    SFX.win();
    $('photo').innerHTML = '<p>Christmas party, 10th Agustins. Agent Agustín is home.</p>';
    $('photo').className = 'on';
    setTimeout(() => {
      $('photo').classList.add('snap');
      SFX.ding();
      hiss(0.12, 0.5, 'highpass', 3000, 6000);
    }, 3000);
    setTimeout(() => {
      $('photo').className = '';
      showEnd();
    }, 7200);
  });
  setTimeout(() => (S.mode = 'end'), 2600);
}
function showEnd() {
  const rows = Object.entries(S.bill)
      .sort((a, b) => b[1].n * b[1].p - a[1].n * a[1].p)
      .slice(0, 9)
      .map(([n, b]) => `<tr><td>${esc(n)} ×${b.n}</td><td>€${(b.n * b.p).toLocaleString('en')}</td></tr>`)
      .join(''),
    m = (S.time / 60) | 0,
    s = String(S.time % 60 | 0).padStart(2, '0');
  const rank =
    S.cost > 60000
      ? 'DISCREET AS A FIRE ALARM'
      : S.cost > 25000
        ? 'MODERATELY INDISCREET'
        : S.cost > 8000
          ? 'ALMOST SUBTLE'
          : 'ACTUALLY DISCREET (?!)';
  $('end').innerHTML =
    `<div class="paper l"><h1>MISSION ACCOMPLISHED</h1><p>M: "Well done, agent. He is home. Now, about the invoice."</p><ul><li>Time <b>${m}:${s}</b></li><li>h-index <b>${S.score}</b></li><li>Humans bananaed <b>${S.kos}</b></li><li>Headshots <b>${S.heads}</b></li><li>Slipped on a peel <b>${S.slips}</b></li><li>Best combo <b>×${S.best}</b></li><li>Batteries depleted <b>${S.deaths}</b></li><li>Knocks on ${esc(SUPERVISOR)}'s door <b>${S.knocks}</b> · answers <b>0</b></li></ul><h3>Rank: ${rank}</h3><small>No robots were harmed in the making of this game. We promise... Based on the film of the 10th Agustins awards.</small><button id="again">Play again</button></div><div class="paper r"><h2>INVOICE</h2><small>Institut de Robòtica i Informàtica Industrial</small><table>${rows || '<tr><td>Nothing broken. Suspicious.</td><td>€0</td></tr>'}<tr><td>Speaking English</td><td>€2</td></tr><tr><td>Gracias (2×)</td><td>€1</td></tr><tr class="tot"><td>TOTAL</td><td>€${(S.cost + 3).toLocaleString('en')}</td></tr></table><small>no refunds. no cap.</small></div>`;
  $('end').className = 'on';
  document.exitPointerLock && document.exitPointerLock();
  $('again').onclick = () => location.reload();
}
// ───────── death, saving, chapters ─────────
function die() {
  S.mode = 'dead';
  S.deaths++;
  S.hp = 0;
  A.slow = 0.4;
  SFX.estop();
  $('dead').className = 'menu on';
  $('deadq').textContent = pick([
    'M: "We have a spare. Try again."',
    'M: "That was expensive. Try again."',
    'M: "Did you just lose to a postdoc?"',
    'Q: "Fifteen hours of croquetas. For THIS."',
    'M: "Agent? Agent! ...He has the battery life of a TIAGo."',
  ]);
  S.deadT = performance.now() + 900;
}
function respawn() {
  if (S.room && S.room.lv === 'p1' && ROOMS[S.cp.k].lv === 'p0') S.cp = { k: 'land', x: 63, z: -45.2, yaw: Math.PI };
  $('dead').className = 'menu';
  A.slow = 1;
  S.hp = 100;
  S.combo = 0;
  S.stop = 0;
  S.slow = 0;
  S.nana = 0;
  S.hurt = 0;
  for (const s of shotsE) scene.remove(s.m);
  shotsE.length = 0;
  for (const r of rings) scene.remove(r.m);
  rings.length = 0;
  for (const e of S.room.enemies) e.reset();
  S.croq = Math.max(S.croq, 2);
  if (S.has[1]) S.ammo[1] = Math.max(S.ammo[1], 8);
  const c = S.cp;
  S.room = null;
  place(c.x, c.z, c.yaw);
  S.mode = 'play';
  enter(c.k);
  hud();
}
const CHAP = [
  ["M's office", 'm', -58.6, -1.2, 0.75],
  ['The street', 'ext', 0, -0.7, 0],
  ['P0 corridor', 'cor', 3, -19, 0],
  ['LabORA', 'lab', -0.4, -41.1, Math.PI / 2],
  ['P1 landing', 'land', 63, -45, Math.PI],
  ['Christmas party', 'lounge', 63, -5.2, Math.PI],
  ['The apartment', 'apt', 53.2, 0.9, Math.PI / 2],
  ['Secret council', 'council', 41.2, -2.4, 1.2],
  ['Dr. Mini', 'surg', 31.8, -1.5, Math.PI / 2],
];
const CHST = [
  [[], [], [0, 0, 0]],
  [['visitor'], ['brief', 'q'], [1, 0, 0]],
  [['p0'], ['temi'], [1, 0, 0]],
  [['lab'], ['solo'], [1, 1, 0]],
  [
    ['lift', 'button'],
    ['tiago', 'tiago2'],
    [1, 1, 0],
  ],
  [['lounge'], ['drone'], [1, 1, 0]],
  [
    ['office', 'apt'],
    ['nyamQ', 'nyam', 'tibi'],
    [1, 1, 1],
  ],
  [['shower'], ['dabo'], [1, 1, 1]],
  [['master'], ['ivo'], [1, 1, 1]],
];
function chapterOf() {
  let c = 0;
  CHST.forEach((x, i) => {
    if (i && x[0].every((k) => S.keys.has(k)) && x[1].every((f) => S.flags[f])) c = i;
  });
  return c;
}
function save() {
  try {
    localStorage.setItem('ltp', JSON.stringify({ c: Math.max(chapterOf(), 0) }));
  } catch (e) {}
}
function startAt(i) {
  for (let k = 0; k <= i; k++) {
    CHST[k][0].forEach((x) => S.keys.add(x));
    CHST[k][1].forEach((x) => (S.flags[x] = 1));
  }
  S.plates = 3;
  S.has = CHST[i][2].slice();
  if (i) {
    S.croq = 4;
    S.ammo = [6, i > 2 ? 16 : 0, i > 5 ? 170 : 0];
    DOORS.hq.unlock();
  }
  if (i > 3) {
    NPC.tiago2.root.position.x += 60;
    ROOMS.lift1.dyn.add(NPC.tiago2.root);
    NPC.tiago2.room = ROOMS.lift1;
    NPC.tiago2.col.x0 += 60;
    NPC.tiago2.col.x1 += 60;
    NPC.tiago2.col.room = ROOMS.lift1;
    for (const s of WORLD.spots)
      if (s.npc === NPC.tiago2) {
        s.pos.x += 60;
        s.room = ROOMS.lift1;
      }
  }
  if (i > 2)
    for (const e of ROOMS.cor.enemies) {
      e.alive = false;
      e.rest = 99;
      e.g.visible = e.sh.visible = false;
    }
  if (i === 4) ENTER.lift1();
  if (i === 3) ENTER.rec();
  if (i > 3) DOORS.lift1.unlock();
  if (i === 5) ENTER.cor1();
  const c = CHAP[i];
  place(c[2], c[3], c[4]);
  S.room = null;
  S.w = 0;
  VM.arms.forEach((g, k) => (g.visible = !k));
  S.mode = 'play';
  S.t0 = performance.now();
  enter(c[1]);
  S.cp = { k: c[1], x: c[2], z: c[3], yaw: c[4] };
  $('title').className = 'menu';
  $('hud').hidden = false;
  hud();
  if (!i) setTimeout(() => toast('WASD to move · mouse to look · E to talk'), 900);
}
