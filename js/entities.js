'use strict';
/* =========================================================
   Speler, vijanden, voorwerpen en effecten
   ========================================================= */
const GM = {}; // gedeelde spelstatus (wordt in game.js gevuld)

/* ---------- tegels en botsingen ---------- */
function tileAt(lv, tx, ty) {
  if (tx < 0 || tx >= lv.w) return TL.WALL;
  if (ty < 0 || ty >= ROWS) return TL.E;
  return lv.t[ty * lv.w + tx];
}
const isSolid = (lv, tx, ty) => SOLID.has(tileAt(lv, tx, ty));
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

function collideX(b, lv) {
  const y0 = Math.floor(b.y / TS), y1 = Math.floor((b.y + b.h - 1) / TS);
  if (b.vx > 0) {
    const tx = Math.floor((b.x + b.w - 1) / TS);
    for (let ty = y0; ty <= y1; ty++) if (isSolid(lv, tx, ty)) { b.x = tx * TS - b.w; return 1; }
  } else if (b.vx < 0) {
    const tx = Math.floor(b.x / TS);
    for (let ty = y0; ty <= y1; ty++) if (isSolid(lv, tx, ty)) { b.x = (tx + 1) * TS; return -1; }
  }
  return 0;
}
function collideY(b, lv, prevBottom, noOneWay) {
  const x0 = Math.floor(b.x / TS), x1 = Math.floor((b.x + b.w - 1) / TS);
  if (b.vy > 0) {
    // de tegel onder de voeten: wie een fractie in de grond zakt, staat meteen weer
    // (met '- 1' viel Hans om de beurt een frame 'door de lucht': trillen en stofwolkjes)
    const ty = Math.floor((b.y + b.h) / TS);
    for (let tx = x0; tx <= x1; tx++) {
      const t = tileAt(lv, tx, ty);
      if (SOLID.has(t) || (!noOneWay && ONEWAY.has(t) && prevBottom <= ty * TS + 1)) {
        b.y = ty * TS - b.h; b.vy = 0;
        return { floor: true, tile: t };
      }
    }
  } else if (b.vy < 0) {
    const ty = Math.floor(b.y / TS);
    let best = null, bd = 1e9;
    for (let tx = x0; tx <= x1; tx++) if (isSolid(lv, tx, ty)) {
      const d = Math.abs(tx * TS + 8 - (b.x + b.w / 2));
      if (d < bd) { bd = d; best = tx; }
    }
    if (best !== null) { b.y = (ty + 1) * TS; b.vy = 0; return { ceil: true, tx: best, ty }; }
  }
  return null;
}
function groundAhead(b, lv, dir) {
  const tx = Math.floor((dir > 0 ? b.x + b.w + 1 : b.x - 2) / TS);
  const ty = Math.floor((b.y + b.h + 2) / TS);
  const t = tileAt(lv, tx, ty);
  return SOLID.has(t) || ONEWAY.has(t);
}

/* ---------- effecten ---------- */
function part(o) { GM.parts.push(Object.assign({ vx: 0, vy: 0, g: 0, life: 40, t: 0 }, o)); }
function popup(x, y, text, col = '#ffffff') { GM.popups.push({ x, y, text: String(text), col, t: 0 }); }
function puff(x, y, n = 6, col = '#f4f8ff') { for (let i = 0; i < n; i++) part({ type: 'dot', x, y, vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 1.8, g: 0.06, life: 26 + Math.random() * 10, col, size: 2 }); }
function sparkle(x, y, n = 8) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2; part({ type: 'spark', x, y, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6, life: 22, col: ['#ffe680', '#ffffff', '#ffd23a'][i % 3] }); } }
function bubble(text, ent, dur = 180, dy = -10) { GM.bubbles.push({ text, ent, t: 0, dur, dy }); }
function addScore(n, x, y) { GM.score += n; if (x !== undefined) popup(x, y, n); }

/* ---------- speler ---------- */
function makePlayer(x, y) {
  return {
    x, y, w: 12, h: 28, vx: 0, vy: 0, face: 1, onGround: false, coyote: 0, jumpBuf: 0, runT: 0,
    inv: 0, hearts: GM.maxHearts, horn: false, hornCD: 0, blowT: 0, choco: 0, anim: 'idle0', animT: 0,
    ride: null, groundTile: 0, combo: 0, lastSafe: { x, y }, dead: false, skid: false, auto: false, hurtT: 0,
  };
}

function hurtPlayer(src) {
  const P = GM.P;
  if (P.inv > 0 || P.choco > 0 || P.dead || GM.state !== 'play') return;
  P.hurtT = 18;
  P.vy = -3; P.vx = (src && src.x + (src.w || 0) / 2 > P.x + P.w / 2) ? -1.8 : 1.8;
  if (P.horn) { P.horn = false; P.inv = 100; SND.sfx('hurt'); popup(P.x, P.y - 4, 'HOORN KWIJT', '#ffd8a0'); return; }
  P.hearts--;
  SND.sfx('hurt');
  if (P.hearts <= 0) { GM.killPlayer('hit'); return; }
  P.inv = 100;
}

function playerUpdate() {
  const P = GM.P, lv = GM.lv, H_ = IN.held, Pr = IN.pressed;
  if (P.dead) return;
  const lock = GM.cutscene || P.auto;
  let left = !lock && H_.left, right = !lock && H_.right;
  if (P.auto) { const d = P.autoTarget - (P.x + P.w / 2); if (d > 3) right = true; else if (d < -3) left = true; else if (!P.arrived) { P.arrived = true; if (GM.onArrive) GM.onArrive(); } }
  const ice = P.onGround && SLIPPERY.has(P.groundTile);
  const dir = right && !left ? 1 : (left && !right ? -1 : 0);
  if (dir !== 0) P.runT++; else P.runT = 0;
  let maxV = 1.6 + Math.min(1, Math.max(0, (P.runT - 18) / 40)) * 0.95;
  if (P.auto) maxV = 1.3;
  const accel = P.onGround ? (ice ? 0.065 : 0.13) : 0.09;
  const fric = P.onGround ? (ice ? 0.022 : 0.13) : 0.035;
  P.skid = false;
  if (P.hurtT > 0) P.hurtT--;
  else if (dir !== 0) {
    if (P.onGround && Math.sign(P.vx) === -dir && Math.abs(P.vx) > 1.1) { P.skid = true; P.vx += dir * accel * (ice ? 0.6 : 1.6); }
    else P.vx += dir * accel;
    P.face = dir;
  } else {
    if (P.vx > 0) P.vx = Math.max(0, P.vx - fric); else P.vx = Math.min(0, P.vx + fric);
  }
  if (Math.abs(P.vx) > maxV) P.vx -= Math.sign(P.vx) * Math.min(Math.abs(P.vx) - maxV, ice ? 0.02 : 0.25);
  // wind
  for (const z of lv.wind) if (P.x > z.x0 && P.x < z.x1) {
    const gust = (Math.sin(GM.t * 0.02) + 1) / 2;
    P.vx += z.force * (0.35 + gust * 0.65);
    GM.windNow = z.force * (0.35 + gust * 0.65);
    if (GM.t % 90 === 0) SND.sfx('wind');
  }
  // springen
  if (Pr.jump || Pr.up) P.jumpBuf = 8; else if (P.jumpBuf > 0) P.jumpBuf--;
  if (P.onGround) P.coyote = 7; else if (P.coyote > 0) P.coyote--;
  if (P.jumpBuf > 0 && P.coyote > 0 && !lock) {
    P.vy = -(5.4 + Math.min(2.6, Math.abs(P.vx)) * 0.25);
    P.jumpBuf = 0; P.coyote = 0; P.onGround = false; P.ride = null;
    SND.sfx('jump');
    puff(P.x + P.w / 2, P.y + P.h, 3);
  }
  const holding = !lock && (H_.jump || H_.up);
  P.vy += (P.vy < 0 && holding) ? 0.2 : 0.42;
  if (P.vy > 6) P.vy = 6;
  // midwinterhoorn
  if (P.hornCD > 0) P.hornCD--;
  if (P.blowT > 0) P.blowT--;
  if (!lock && Pr.horn && P.horn && P.hornCD <= 0) blowHorn();
  else if (!lock && Pr.horn && !P.horn && GM.t - (GM.noHornMsg || -999) > 240) { GM.noHornMsg = GM.t; popup(P.x - 20, P.y - 6, 'GEEN HOORN', '#c8d4f0'); }

  // bewegen
  const ride = P.ride;
  if (ride) { P.x += ride.dx || 0; P.y += ride.dy || 0; }
  const prevBottom = P.y + P.h;
  P.x += P.vx;
  if (collideX(P, lv)) P.vx = 0;
  P.y += P.vy;
  const wasGround = P.onGround;
  P.onGround = false; P.ride = null;
  const c = collideY(P, lv, prevBottom);
  if (c && c.floor) { P.onGround = true; P.groundTile = c.tile; P.combo = 0; }
  if (c && c.ceil) headBump(c.tx, c.ty);
  // platforms (ijsschotsen, trekker)
  for (const e of GM.ents) {
    if (!e.platform || e.dead) continue;
    const top = e.y + (e.platTop || 0);
    if (P.vy >= 0 && prevBottom <= top + 2 + Math.max(0, e.dy || 0) && P.y + P.h >= top && P.x + P.w > e.x + 2 && P.x < e.x + e.w - 2) {
      P.y = top - P.h; P.vy = 0; P.onGround = true; P.ride = e; P.groundTile = e.slippery ? TL.ICE : TL.GROUND; P.combo = 0;
    }
  }
  if (P.onGround && !wasGround) puff(P.x + P.w / 2, P.y + P.h, 2);
  if (P.onGround && !P.ride) {
    const tl = tileAt(lv, Math.floor((P.x + P.w / 2) / TS), Math.floor((P.y + P.h + 1) / TS));
    const okL = isSolid(lv, Math.floor((P.x - 6) / TS), Math.floor((P.y + P.h + 1) / TS));
    const okR = isSolid(lv, Math.floor((P.x + P.w + 6) / TS), Math.floor((P.y + P.h + 1) / TS));
    if (SOLID.has(tl) && okL && okR) P.lastSafe = { x: P.x, y: P.y };
  }
  if (P.x < GM.minX) { P.x = GM.minX; P.vx = Math.max(0, P.vx); }
  // gevaar-tegels
  const midX = Math.floor((P.x + P.w / 2) / TS);
  for (let ty = Math.floor(P.y / TS); ty <= Math.floor((P.y + P.h - 1) / TS); ty++) {
    const t = tileAt(lv, midX, ty);
    if (t === TL.HOLLY && P.y + P.h > ty * TS + 6) hurtPlayer({ x: midX * TS, w: TS });
    if (t === TL.WATER && P.y + P.h > ty * TS + 6) { splash(P.x + P.w / 2, ty * TS); GM.fall(); return; }
  }
  if (P.y > H + 20) { GM.fall(); return; }
  if (P.inv > 0) P.inv--;
  if (P.choco > 0) { P.choco--; if (P.choco === 0) SND.tempoMul = GM.hurry ? 1.15 : 1; if (GM.t % 3 === 0) part({ type: 'spark', x: P.x + Math.random() * P.w, y: P.y + Math.random() * P.h, vy: -0.5, life: 18, col: ['#ffe680', '#ff8a96', '#8af0ff'][GM.t % 3] }); }
  // animatie
  P.animT++;
  if (P.blowT > 0) P.anim = 'blow';
  else if (P.hurtT > 0) P.anim = 'hurt';
  else if (!P.onGround) P.anim = P.vy < 0 ? 'jump' : 'fall';
  else if (P.skid) P.anim = 'skid';
  else if (ice && Math.abs(P.vx) > 0.4) P.anim = (Math.floor(GM.t / 22) % 2) ? 'skate1' : 'skate0';
  else if (Math.abs(P.vx) > 0.15) { const sp = Math.max(4, 10 - Math.abs(P.vx) * 2.4); P.anim = 'walk' + (Math.floor(P.animT / sp) % 4); }
  else P.anim = (Math.floor(GM.t / 40) % 2) ? 'idle1' : 'idle0';
}

function splash(x, y) {
  SND.sfx('splash');
  for (let i = 0; i < 12; i++) part({ type: 'dot', x, y, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 3.5, g: 0.18, life: 30, col: i % 2 ? '#8ac0f0' : '#e0f0ff', size: 2 });
}

function blowHorn() {
  const P = GM.P;
  P.blowT = 34; P.hornCD = 48;
  SND.sfx('horn');
  const cx = P.x + P.w / 2 + P.face * 14, cy = P.y + 10;
  GM.waves.push({ x: cx, y: cy, r: 4, t: 0 });
  for (let i = 0; i < 4; i++) part({ type: 'note', x: cx + P.face * 8, y: cy, vx: P.face * (0.6 + i * 0.3), vy: -0.6 - i * 0.25, life: 50 });
  for (const e of GM.ents) {
    if (e.dead || !e.onHorn) continue;
    const dx = e.x + e.w / 2 - cx, dy = e.y + e.h / 2 - cy;
    if (Math.hypot(dx, dy) < (e.type === 'boss' ? 140 : 100)) e.onHorn(e);
  }
}

function headBump(tx, ty) {
  const lv = GM.lv, idx = ty * lv.w + tx, t = lv.t[idx];
  // vijanden en voorwerpen die op het blok staan krijgen een duw
  for (const e of GM.ents) {
    if (e.dead) continue;
    if (e.x + e.w > tx * TS && e.x < tx * TS + TS && Math.abs(e.y + e.h - ty * TS) < 3) { if (e.onBump) e.onBump(e); }
  }
  GM.bumps.push({ tx, ty, t: 0 });
  if (t === TL.GIFT) {
    const c = lv.gifts[idx];
    if (c === 'multi') {
      lv.multi = lv.multi || {};
      lv.multi[idx] = (lv.multi[idx] || 0) + 1;
      spawnPop(tx, ty, 'star');
      if (lv.multi[idx] >= 5) lv.t[idx] = TL.USED;
    } else {
      lv.t[idx] = TL.USED;
      spawnPop(tx, ty, c);
    }
    SND.sfx('bump');
  } else if (t === TL.BRICK) {
    lv.t[idx] = TL.E;
    SND.sfx('break');
    for (let i = 0; i < 4; i++) part({ type: 'debris', x: tx * TS + 4 + (i % 2) * 8, y: ty * TS + 4 + (i >> 1) * 8, vx: (i % 2 ? 1 : -1) * (1 + Math.random()), vy: -3 - (i >> 1) * 1.2 + Math.random(), g: 0.25, life: 60, col: '#b04c34' });
    addScore(50);
  } else SND.sfx('bump');
}

function spawnPop(tx, ty, what) {
  const x = tx * TS, y = ty * TS;
  if (what === 'star') {
    GM.ents.push({ type: 'starpop', x: x + 2, y: y - 12, w: 12, h: 12, vy: -4, t: 0, update: starPopUpdate, draw: starPopDraw });
    collectStar(x + 4, y - 16, true);
    return;
  }
  let kind = what;
  if (what === 'power') kind = GM.P.horn ? 'knieper' : 'horn';
  GM.ents.push(makeItem(kind, x, y));
}

/* ---------- verzamelobjecten ---------- */
function collectStar(x, y, silentPopup) {
  GM.stars++; GM.levelStars++;
  addScore(100);
  SND.sfx('star');
  if (!silentPopup) sparkle(x, y, 5);
  if (GM.stars % 50 === 0) extraLife(x, y);
}
function extraLife(x, y) {
  if (GM.diff === 'makkelijk') { GM.P.hearts = Math.min(GM.maxHearts, GM.P.hearts + 1); popup(x, y - 10, '+HART', '#ff8a96'); SND.sfx('oneup'); addScore(1000); return; }
  GM.lives++; SND.sfx('oneup'); popup(x, y - 10, '1 LEVEN EXTRA', '#8aff9a');
}

function starPopUpdate(e) { e.t++; e.y += e.vy; e.vy += 0.3; if (e.t > 22) { e.dead = true; sparkle(e.x + 6, e.y + 6, 4); } }
function starPopDraw(e, c, cx) { c.drawImage(S.star[Math.floor(e.t / 3) % 4], Math.round(e.x - cx), Math.round(e.y)); }

const ITEM_INFO = {
  horn: { spr: () => S.horn, w: 20, h: 9, msg: 'MIDWINTERHOORN!' },
  knieper: { spr: () => S.knieper, w: 14, h: 8, msg: 'KNIEPERTJE: +1 HART' },
  weg: { spr: () => S.weg, w: 18, h: 11, msg: 'KRENTENWEGGE!' },
  bell: { spr: () => S.bell, w: 14, h: 14, msg: 'EXTRA TIJD +20' },
  mug: { spr: () => S.mug, w: 14, h: 13, msg: 'WARME CHOCOMEL!' },
};
function makeItem(kind, bx, by) {
  const inf = ITEM_INFO[kind];
  return {
    type: 'item', kind, x: bx + (16 - inf.w) / 2, y: by, w: inf.w, h: inf.h, rise: inf.h + 1, t: 0,
    update(e) {
      e.t++;
      if (e.rise > 0) { e.y -= 1; e.rise--; if (e.rise === 0) { e.vx = GM.P.x + 6 < e.x + e.w / 2 ? 0.55 : -0.55; e.vy = 0; } return; }
      e.vy = Math.min(5, e.vy + 0.3);
      const prev = e.y + e.h;
      e.x += e.vx;
      if (collideX(e, GM.lv)) e.vx = -e.vx;
      e.y += e.vy;
      collideY(e, GM.lv, prev);
      if (e.y > H + 20) e.dead = true;
      if (overlap(e, GM.P) && !GM.P.dead) takeItem(e);
    },
    draw(e, c, cx) {
      const bob = e.rise > 0 ? 0 : Math.round(Math.sin(e.t * 0.08) * 1);
      c.drawImage(inf.spr(), Math.round(e.x - cx), Math.round(e.y + bob));
      if (e.kind === 'mug' && e.t % 20 < 10) { G.px(c, e.x - cx + 5, e.y - 2 + bob, '#ffffff'); G.px(c, e.x - cx + 7, e.y - 4 + bob, '#ffffff'); }
    }
  };
}
function takeItem(e) {
  const P = GM.P;
  e.dead = true;
  const inf = ITEM_INFO[e.kind];
  popup(e.x - 10, e.y - 8, inf.msg, '#ffe9a8');
  sparkle(e.x + e.w / 2, e.y + e.h / 2, 10);
  addScore(500);
  if (e.kind === 'horn') {
    P.horn = true; SND.sfx('power');
    if (!GM.hornHint) { GM.hornHint = true; bubble(IN.touch ? 'Druk op B om op de hoorn te blazen!' : 'Druk op X om op de hoorn te blazen!', P, 220, -14); }
  } else if (e.kind === 'knieper') { P.hearts = Math.min(GM.maxHearts, P.hearts + 1); SND.sfx('power'); }
  else if (e.kind === 'weg') {
    if (GM.diff === 'makkelijk') { P.hearts = GM.maxHearts; SND.sfx('oneup'); } else { GM.lives++; SND.sfx('oneup'); }
    bubble('Net als vroeger bij vader in de bakkerij in Vriezenveen!', P, 220, -14);
  } else if (e.kind === 'bell') { GM.timeLeft += 20; SND.sfx('clock'); }
  else if (e.kind === 'mug') { P.choco = 9 * 60; SND.sfx('power'); SND.tempoMul = 1.3; bubble('Warme chocomel! Even onoverwinnelijk!', P, 120, -14); }
}

/* ---------- vijanden ---------- */
const DIFF = () => GM.diff === 'makkelijk' ? 0.72 : 1;

function walkerPhysics(e, turnAtLedge = true) {
  const lv = GM.lv;
  e.vy = Math.min(6, e.vy + 0.35);
  const prev = e.y + e.h;
  e.x += e.vx;
  if (collideX(e, lv)) { e.dir *= -1; e.vx = -e.vx; }
  e.y += e.vy;
  const c = collideY(e, lv, prev);
  e.onGround = !!(c && c.floor);
  if (e.onGround && turnAtLedge && !groundAhead(e, lv, e.dir)) { e.dir *= -1; e.vx = -e.vx; }
  if (e.y > H + 40) e.dead = true;
}

function defeatFly(e, pts = 200) {
  e.state = 'fly'; e.harm = false; e.stomp = false; e.vy = -4; e.vx = (e.x > GM.P.x ? 1 : -1) * 1.6;
  addScore(pts, e.x, e.y - 6);
  SND.sfx('poof');
}

function makeGoose(x, y) {
  return {
    type: 'goose', x, y, w: 14, h: 14, vx: -0.45 * DIFF(), vy: 0, dir: -1, harm: true, stomp: true, state: 'walk', t: 0, charge: 0,
    update(e) {
      e.t++;
      if (e.state === 'flat') { if (++e.ft > 30) e.dead = true; return; }
      if (e.state === 'fly') { e.x += e.vx; e.y += e.vy; e.vy -= 0.05; if (e.t % 4 === 0) part({ type: 'feather', x: e.x + 7, y: e.y + 7, vx: (Math.random() - 0.5), vy: 0.4, life: 50 }); if (e.y < -40) e.dead = true; return; }
      const P = GM.P;
      const speed = 0.45 * DIFF();
      if (GM.diff !== 'makkelijk' && e.charge <= 0 && Math.abs(P.x - e.x) < 90 && Math.abs(P.y + P.h - (e.y + e.h)) < 10 && Math.sign(P.x - e.x) === e.dir && e.t % 60 === 0) { e.charge = 70; SND.sfx('honk'); }
      if (e.charge > 0) { e.charge--; e.vx = e.dir * speed * 2.6; } else e.vx = e.dir * speed;
      walkerPhysics(e);
    },
    onStomp(e) { e.state = 'flat'; e.ft = 0; e.harm = false; e.stomp = false; SND.sfx('stomp'); for (let i = 0; i < 5; i++) part({ type: 'feather', x: e.x + 7, y: e.y + 8, vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 2, g: 0.04, life: 60 }); SND.sfx('honk'); },
    onHorn(e) { if (e.state === 'walk') { SND.sfx('honk'); defeatFly(e, 200); } },
    onBump(e) { if (e.state === 'walk') defeatFly(e, 200); },
    draw(e, c, cx) {
      const f = e.dir < 0 ? 0 : 1;
      let img;
      if (e.state === 'flat') img = S.gooseFlat[f];
      else if (e.charge > 0 && e.t % 16 < 8) img = S.gooseHonk[f];
      else img = S.goose[Math.floor(e.t / 10) % 2][f];
      c.drawImage(img, Math.round(e.x - 2 - cx), Math.round(e.y - 2));
    }
  };
}

function makeHedge(x, y) {
  return {
    type: 'hedge', x, y, w: 14, h: 10, vx: -0.3 * DIFF(), vy: 0, dir: -1, harm: true, stomp: false, spiky: true, state: 'walk', t: 0,
    update(e) {
      e.t++;
      if (e.state === 'roll') { e.x += e.vx; e.y += e.vy; e.vy += 0.3; if (e.y > H + 30 || e.t > 200) e.dead = true; return; }
      e.vx = e.dir * 0.3 * DIFF();
      walkerPhysics(e);
    },
    onHorn(e) { e.state = 'roll'; e.harm = false; e.vx = (e.x > GM.P.x ? 1 : -1) * 3; e.vy = -3; e.t = 0; addScore(200, e.x, e.y - 6); SND.sfx('poof'); },
    onBump(e) { e.onHorn(e); },
    draw(e, c, cx) {
      if (e.state === 'roll') {
        c.save(); c.translate(Math.round(e.x + 7 - cx), Math.round(e.y + 5)); c.rotate(e.t * 0.4 * Math.sign(e.vx)); c.drawImage(S.hedgeBall, -8, -6); c.restore(); return;
      }
      c.drawImage(S.hedge[Math.floor(e.t / 14) % 2][e.dir < 0 ? 0 : 1], Math.round(e.x - 1 - cx), Math.round(e.y - 2));
    }
  };
}

function makeSnowman(x, y) {
  return {
    type: 'snowman', x, y, w: 14, h: 24, vx: 0, vy: 0, dir: -1, harm: true, stomp: true, hp: 2, state: 'idle', t: Math.floor(Math.random() * 60), throwT: 0,
    update(e) {
      e.t++;
      if (e.state === 'pile') { if (++e.ft > 40) e.dead = true; return; }
      const P = GM.P;
      e.dir = P.x < e.x ? -1 : 1;
      const dx = P.x - e.x;
      const every = GM.diff === 'makkelijk' ? 230 : 150;
      if (Math.abs(dx) < 220 && e.t % every === 0) e.throwT = 18;
      if (e.throwT > 0) {
        e.throwT--;
        if (e.throwT === 1) {
          const vx = Math.sign(dx) * Math.min(2.6, Math.max(0.9, Math.abs(dx) / 55)) * DIFF();
          GM.ents.push(makeSnowball(e.x + 7 + e.dir * 6, e.y + 4, vx, -3.3));
          SND.sfx('throw');
        }
      }
      walkerPhysics(e, false);
      e.vx = 0;
    },
    onStomp(e) {
      e.hp--;
      SND.sfx('stomp');
      puff(e.x + 7, e.y + 4, 8);
      if (e.hp === 1) { part({ type: 'hat', x: e.x + 3, y: e.y - 2, vx: -e.dir * 1.2, vy: -3, g: 0.2, life: 70 }); addScore(100, e.x, e.y - 6); }
      else { e.state = 'pile'; e.ft = 0; e.harm = false; e.stomp = false; addScore(200, e.x, e.y - 6); }
    },
    onHorn(e) { e.state = 'pile'; e.ft = 0; e.harm = false; e.stomp = false; puff(e.x + 7, e.y + 8, 14); addScore(200, e.x, e.y - 6); SND.sfx('poof'); },
    draw(e, c, cx) {
      if (e.state === 'pile') {
        const h = Math.max(2, 10 - e.ft / 5);
        G.ellipse(c, Math.round(e.x + 7 - cx), Math.round(e.y + e.h - h / 2), 9, h / 2 + 1, '#e4ecf8');
        G.px(c, Math.round(e.x + 3 - cx), Math.round(e.y + e.h - h), '#f07a1c');
        return;
      }
      const st = e.throwT > 0 ? 1 : (e.hp === 1 ? 2 : 0);
      c.drawImage(S.snowman[st][e.dir < 0 ? 0 : 1], Math.round(e.x - 3 - cx), Math.round(e.y - 4));
    }
  };
}

function makeSnowball(x, y, vx, vy) {
  return {
    type: 'snowball', x: x - 3, y: y - 3, w: 7, h: 7, vx, vy, harm: true, stomp: false, t: 0,
    update(e) {
      e.t++; e.vy += 0.12; e.x += e.vx; e.y += e.vy;
      const tx = Math.floor((e.x + 3) / TS), ty = Math.floor((e.y + 3) / TS);
      if (isSolid(GM.lv, tx, ty) || e.y > H + 10 || e.t > 300) { e.dead = true; puff(e.x + 3, e.y + 3, 5); }
    },
    onHorn(e) { e.dead = true; puff(e.x + 3, e.y + 3, 6); },
    onTouch(e) { e.dead = true; puff(e.x + 3, e.y + 3, 6); },
    draw(e, c, cx) { c.drawImage(S.snowball, Math.round(e.x - cx), Math.round(e.y)); }
  };
}

function makeCrow(x, y) {
  return {
    type: 'crow', x, y, baseY: y, w: 14, h: 10, vx: -0.7 * DIFF(), vy: 0, dir: -1, harm: true, stomp: true, state: 'fly', t: Math.floor(Math.random() * 100), home: x,
    update(e) {
      e.t++;
      if (e.state === 'fall') { e.vy += 0.3; e.y += e.vy; e.x += e.vx * 0.3; if (e.y > H + 20) e.dead = true; return; }
      if (e.state === 'away') { e.x += e.vx; e.y -= 1.5; if (e.y < -30) e.dead = true; return; }
      e.x += e.dir * 0.7 * DIFF();
      if (e.x < e.home - 70) e.dir = 1; if (e.x > e.home + 40) e.dir = -1;
      e.y = e.baseY + Math.sin(e.t * 0.05) * 14;
    },
    onStomp(e) { e.state = 'fall'; e.vy = -1; e.harm = false; e.stomp = false; SND.sfx('stomp'); for (let i = 0; i < 3; i++) part({ type: 'dot', x: e.x + 7, y: e.y + 5, vx: (Math.random() - 0.5) * 2, vy: -Math.random(), g: 0.05, life: 40, col: '#262636', size: 2 }); },
    onHorn(e) { e.state = 'away'; e.vx = (e.x > GM.P.x ? 2 : -2); e.harm = false; e.stomp = false; addScore(200, e.x, e.y); },
    draw(e, c, cx) {
      const f = e.dir < 0 ? 0 : 1;
      const img = e.state === 'fall' ? S.crow[0][f] : S.crow[Math.floor(e.t / 8) % 2][f];
      if (e.state === 'fall') { c.save(); c.translate(Math.round(e.x + 8 - cx), Math.round(e.y + 6)); c.scale(1, -1); c.drawImage(img, -8, -6); c.restore(); }
      else c.drawImage(img, Math.round(e.x - 1 - cx), Math.round(e.y - 1));
    }
  };
}

function makeSheep(x, y, range) {
  return {
    type: 'sheep', x, y, w: 22, h: 14, vx: 0.22, vy: 0, dir: 1, harm: false, stomp: false, bouncy: true, solidSide: true, t: 0, squash: 0, x0: x - range * TS, x1: x + range * TS,
    update(e) {
      e.t++;
      if (e.squash > 0) e.squash--;
      if (e.t % 200 < 140) { e.vx = e.dir * 0.22; } else e.vx = 0;
      if (e.x < e.x0) e.dir = 1; if (e.x > e.x1) e.dir = -1;
      walkerPhysics(e);
      if (e.t % 400 === 50 && Math.abs(GM.P.x - e.x) < 200) popup(e.x + 4, e.y - 10, 'BEH!', '#ffffff');
    },
    onHorn(e) { popup(e.x + 4, e.y - 10, 'BEEEH!', '#ffffff'); e.dir = e.x > GM.P.x ? 1 : -1; },
    draw(e, c, cx) { c.drawImage(S.sheep[e.squash > 0 ? 1 : 0][e.dir < 0 ? 0 : 1], Math.round(e.x - 2 - cx), Math.round(e.y - 6)); }
  };
}

function makeTractor(x, y) {
  return {
    type: 'tractor', x, y, w: 44, h: 30, vx: -0.8, vy: 0, dir: -1, harm: true, stomp: false, bounceTop: true, t: 0,
    update(e) {
      e.t++;
      e.vx = e.dir * 0.8 * DIFF();
      walkerPhysics(e);
      if (e.t % 160 === 0 && Math.abs(GM.P.x - e.x) < 220) { SND.sfx('honk'); popup(e.x + 10, e.y - 12, 'TOET TOET!', '#ffe9a8'); }
      if (e.t % 12 === 0) part({ type: 'smoke', x: e.x + (e.dir < 0 ? 11 : 33), y: e.y - 8, vx: -e.dir * 0.2, vy: -0.6, life: 50 });
    },
    draw(e, c, cx) { c.drawImage(S.tractor[Math.floor(e.t / 6) % 4][e.dir < 0 ? 0 : 1], Math.round(e.x - 2 - cx), Math.round(e.y - 6)); }
  };
}

function makeBaubleSpawner(x, y, every) {
  return {
    type: 'spawner', x, y, w: 1, h: 1, t: 0, every,
    update(e) {
      e.t++;
      const sx = e.x - GM.cam.x;
      if (sx < -40 || sx > W + 120) return;
      if (e.t % Math.round(e.every / DIFF()) === 0) GM.ents.push(makeBauble(e.x, e.y - 12));
    },
    draw() { }
  };
}
function makeBauble(x, y) {
  return {
    type: 'bauble', x, y, w: 12, h: 12, vx: -1.3 * DIFF(), vy: 0, dir: -1, harm: true, stomp: true, t: 0,
    update(e) {
      e.t++;
      e.vy = Math.min(6, e.vy + 0.35);
      const prev = e.y + e.h;
      e.x += e.vx;
      if (collideX(e, GM.lv)) { e.dead = true; shatter(e); return; }
      e.y += e.vy;
      const c = collideY(e, GM.lv, prev);
      if (c && c.floor && e.lastVy > 2) { e.vy = -e.lastVy * 0.35; }
      e.lastVy = e.vy;
      if (e.y > H + 20) e.dead = true;
    },
    onStomp(e) { e.dead = true; shatter(e); addScore(100, e.x, e.y); },
    onHorn(e) { e.dead = true; shatter(e); addScore(100, e.x, e.y); },
    draw(e, c, cx) { c.drawImage(S.bauble[Math.floor(-e.x / 6) & 3], Math.round(e.x - 1 - cx), Math.round(e.y - 1)); }
  };
}
function shatter(e) {
  SND.sfx('shatter');
  for (let i = 0; i < 8; i++) part({ type: 'dot', x: e.x + 6, y: e.y + 6, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 3, g: 0.2, life: 30, col: i % 3 ? '#e23a4e' : '#ffd23a', size: 2 });
}

function makeFloe(x, y, x0, x1, wTiles) {
  return {
    type: 'floe', x, y, w: wTiles * TS, h: 10, platform: true, platTop: 0, slippery: true, x0: x0 * TS, x1: x1 * TS - wTiles * TS, dir: 1, dx: 0, dy: 0, t: 0,
    update(e) {
      e.t++;
      const ox = e.x;
      e.x += e.dir * 0.55;
      if (e.x > e.x1) { e.x = e.x1; e.dir = -1; }
      if (e.x < e.x0) { e.x = e.x0; e.dir = 1; }
      e.dx = e.x - ox;
      e.dy = Math.sin(e.t * 0.05) * 0.15;
      e.y += e.dy;
    },
    draw(e, c, cx) {
      const x = Math.round(e.x - cx), y = Math.round(e.y);
      G.rect(c, x, y + 2, e.w, 7, '#7ab8e0');
      G.rect(c, x + 1, y, e.w - 2, 3, '#f4fbff');
      G.rect(c, x, y + 3, e.w, 2, '#c8ecff');
      for (let i = 3; i < e.w - 3; i += 7) G.px(c, x + i, y + 5, '#e8f8ff');
      G.rect(c, x + 1, y + 9, e.w - 2, 1, '#4a88b8');
      G.rect(c, x + 2, y + 10, e.w - 4, 1, 'rgba(30,60,110,0.5)');
    }
  };
}

/* ---------- Koning Kou ---------- */
// Ritme: twee sprongen (de grond trilt), een salvo sneeuwballen en dan (normaal) een glijpartij
// over het ijs. Duizelig wordt hij alleen door de midwinterhoorn, of als hij tegen de muur knalt
// omdat Hans over hem heen sprong. Alleen als hij duizelig is kun je op zijn hoofd springen.
// Elke treffer maakt hem kleiner, sneller en feller: meer sneeuwballen en (normaal) ijsgolven.
// Makkelijk: twee treffers, en na zijn sneeuwballen wordt hij vanzelf even duizelig.
function makeBoss(x, y) {
  const easy = GM.diff === 'makkelijk';
  const hp = easy ? 2 : 4;
  return {
    type: 'boss', x, y, w: 36, h: 60, vx: 0, vy: 0, dir: -1, harm: true, stomp: false, hp, maxHp: hp, state: 'wait', t: 0, st: 0, scale: 1, flash: 0,
    landT: 0, gap: 28, slideDir: -1, slideTip: false,
    update(e) {
      e.t++; e.st++;
      if (e.flash > 0) e.flash--;
      const P = GM.P;
      const lv = GM.lv;
      if (e.state === 'wait') {
        if (P.x > GM.lv.arenaX * TS) {
          e.state = 'talk'; e.st = 0; GM.lockArena();
          bubble('Niemand komt erlangs! Het kerstfeest gaat niet door!', e, 200, -6);
          SND.sfx('bossroar');
        }
        return;
      }
      if (e.state === 'talk') {
        if (e.st === 110) bubble('Toch wel! Bij het kerstfeest is iedereen welkom!', P, 170, -14);
        if (e.st > 240) { e.state = 'hop'; e.st = 0; e.hops = 0; GM.cutscene = false; }
        return;
      }
      if (e.state === 'melt') {
        e.scale = Math.max(0.15, e.scale - 0.008);
        e.h = 60 * e.scale; e.w = 36 * e.scale;
        e.y = e.baseY - e.h;
        if (e.st % 6 === 0) puff(e.x + e.w / 2 + (Math.random() - 0.5) * e.w, e.y + e.h / 2, 2);
        if (e.st === 140) { e.dead = true; GM.bossDefeated(e); }
        return;
      }
      const hits = e.maxHp - e.hp;
      const speedMul = 1 + hits * (easy ? 0.25 : 0.2);
      // zwaartekracht
      e.vy = Math.min(7, e.vy + 0.32);
      const prev = e.y + e.h;
      e.x += e.vx;
      let wall = false;
      if (e.x < GM.minX + 4) { e.x = GM.minX + 4; e.vx = Math.abs(e.vx); wall = true; }
      if (e.x + e.w > lv.w * TS - 6) { e.x = lv.w * TS - 6 - e.w; e.vx = -Math.abs(e.vx); wall = true; }
      e.y += e.vy;
      const c = collideY(e, lv, prev);
      const onG = !!(c && c.floor);
      if (onG) e.baseY = e.y + e.h;
      e.dir = (e.state === 'charge' || e.state === 'slide') ? e.slideDir : (P.x < e.x ? -1 : 1);
      if (e.state === 'hop') {
        if (onG) {
          e.vx = 0;
          if (e.landed === false) {
            e.landed = true; e.landT = e.t;
            const escaped = e.escape; e.escape = false;
            SND.sfx('thud'); GM.cam.shake = 10; puff(e.x + e.w / 2, e.y + e.h, 10);
            if (!easy) {
              const waves = hits > 0 && !escaped;
              if (!waves && P.onGround && Math.abs(P.x - e.x) < 160) { P.vy = -2.5; P.hurtT = 10; }
              // na de eerste treffer: ijsgolven over de grond (overheen springen),
              // maar niet bij de landing van zijn wegsprong vlak na een treffer
              if (waves) {
                const sp = 1.7 + hits * 0.3;
                GM.ents.push(makeIceWave(e.x - 4, e.y + e.h, -1, sp), makeIceWave(e.x + e.w + 4, e.y + e.h, 1, sp));
              }
            }
          }
          if (e.t - e.landT > (easy ? 34 : Math.max(8, 24 - hits * 5))) {
            if (e.hops >= 2) { e.state = 'throw'; e.st = 0; e.thrown = 0; e.gap = easy ? 28 : Math.max(16, 24 - hits * 3); }
            else { e.vy = -6.2; e.vx = e.dir * 1.6 * speedMul; e.hops++; e.st = 0; e.landed = false; }
          }
        }
      } else if (e.state === 'throw') {
        e.vx = 0;
        const n = easy ? 2 : Math.min(5, 3 + hits);
        if (e.st % e.gap === (e.gap >> 1) && e.thrown < n) {
          const dx = P.x - (e.x + e.w / 2), k = e.thrown % 3;
          GM.ents.push(makeSnowball(e.x + e.w / 2 + e.dir * 14, e.y + 14, Math.sign(dx) * Math.min(3.2, Math.max(1, Math.abs(dx) / 50)) * (0.85 + k * 0.15), -3.6 - k * 0.4));
          e.thrown++; SND.sfx('throw');
        }
        if (e.st > e.gap * n + 20) {
          e.st = 0; SND.sfx('bossroar');
          if (easy) e.state = 'dizzy';
          else {
            // aanloop nemen: met een grote sprong naar de muur het verst van Hans af
            const left = GM.minX + 4, right = lv.w * TS - 6 - e.w;
            const tx = P.x + P.w / 2 < (left + right + e.w) / 2 ? right : left;
            e.state = 'retreat'; e.vy = -7; e.vx = (tx - e.x) / 44;
          }
        }
      } else if (e.state === 'retreat') {
        if (wall) e.vx = 0;
        if (onG && e.st > 4) {
          e.vx = 0; e.state = 'charge'; e.st = 0;
          SND.sfx('thud'); GM.cam.shake = 6; puff(e.x + e.w / 2, e.y + e.h, 8);
          e.slideDir = P.x + P.w / 2 < e.x + e.w / 2 ? -1 : 1;
          if (!e.slideTip) { e.slideTip = true; bubble('Hij gaat glijden! Spring eroverheen!', P, 140, -14); }
        }
      } else if (e.state === 'charge') {
        // aanloop: hij trilt en er verschijnt een uitroepteken
        e.vx = 0;
        if (e.st > 44) { e.state = 'slide'; e.st = 0; }
      } else if (e.state === 'slide') {
        e.vx = e.slideDir * (3.2 + hits * 0.35);
        if (e.st % 3 === 0) puff(e.x + e.w / 2 - e.slideDir * 14, e.y + e.h - 2, 1, '#cfe8ff');
        if (wall) {
          e.state = 'dizzy'; e.st = 0; e.vx = 0;
          SND.sfx('thud'); GM.cam.shake = 14; puff(e.x + (e.slideDir > 0 ? e.w : 0), e.y + 12, 12);
          bubble('Boink! Au, mijn kroon...', e, 100, -6);
        }
      } else if (e.state === 'dizzy') {
        e.vx = 0;
        const dur = easy ? 260 : Math.max(90, 150 - hits * 20);
        if (e.st > dur) { e.state = 'hop'; e.st = 0; e.hops = 0; }
      } else if (e.state === 'hurt') {
        e.vx = 0;
        if (e.st > 50) {
          e.state = 'hop'; e.st = 0; e.hops = 0;
          // normaal: hij springt weg van Hans, zodat je niet kunt blijven staan
          if (!easy) { e.vy = -7; e.vx = (P.x < e.x ? 1 : -1) * 2.2; e.landed = false; e.hops = 1; e.escape = true; }
        }
      }
      // botsing met Hans (raakvlak volgt de ronde sneeuwpop: kroonpunten en hoeken tellen niet mee)
      const hb = { x: e.x + 5 * e.scale, y: e.y + 12 * e.scale, w: e.w - 10 * e.scale, h: e.h - 12 * e.scale };
      if (e.state === 'dizzy') e.dizzyT = e.t;
      if (e.safeT > 0) e.safeT--;
      if (!P.dead && overlap(P, hb)) {
        const fromAbove = P.vy > 0 && (P.y + P.h - P.vy) <= hb.y + 10;
        // net weer bijgekomen telt nog even als duizelig: een sprong die op tijd begon is dan ook raak
        const open = e.state === 'dizzy' || (e.state === 'hop' && e.t - (e.dizzyT || -99) <= 12);
        if (fromAbove && open) {
          e.hp--; e.flash = 30; SND.sfx('bosshit'); GM.cam.shake = 8;
          // Hans stuitert terug, weg van Koning Kou (niet over hem heen)
          P.vy = -6.5; P.vx = (P.x + P.w / 2 < e.x + e.w / 2 ? -1 : 1) * 2;
          addScore(1000, e.x + e.w / 2, e.y - 10);
          puff(e.x + e.w / 2, e.y, 14);
          e.safeT = 110;   // na een treffer kan hij Hans even niet raken (ook niet met zijn wegsprong)
          for (const o of GM.ents) if (o.type === 'icewave') o.dead = true;
          if (e.hp <= 0) {
            e.state = 'melt'; e.st = 0; e.harm = false; e.baseY = e.y + e.h;
            bubble('Brrr... sorry! Mag ik ook mee naar het feest?', e, 260, -6);
            for (const o of GM.ents) if (o.type === 'snowball') o.dead = true;
          } else {
            e.state = 'hurt'; e.st = 0;
            e.scale = 1 - (e.maxHp - e.hp) * 0.14;
            const bottom = e.y + e.h; e.w = 36 * e.scale; e.h = 60 * e.scale; e.y = bottom - e.h;
            bubble(e.hp === 1 ? 'Grrr! Ik smelt bijna!' : e.hp === 2 ? 'Nu word ik pas echt boos!' : 'Au! Mijn ijskroon!', e, 120, -6);
          }
        } else if (fromAbove) {
          // op zijn hoofd geland terwijl hij niet duizelig is: Hans stuitert eraf, zonder schade
          P.vy = -5; P.y = hb.y - P.h; P.vx = (P.x + P.w / 2 < e.x + e.w / 2 ? -1 : 1) * 1.5; SND.sfx('bump');
        } else if (e.state !== 'dizzy' && e.state !== 'hurt' && !(e.safeT > 0)) {
          const safe = P.inv > 0 || P.choco > 0;
          hurtPlayer(e);
          if (P.x < e.x) P.vx = -2.5; else P.vx = 2.5;
          if (e.state === 'slide' && !safe) { e.state = 'hop'; e.st = 0; e.hops = 0; e.vx = 0; bubble('Haha! Te glad voor jou!', e, 100, -6); }
        } else {
          // duizelig of net geraakt: duw Hans zachtjes opzij
          if (P.x + P.w / 2 < e.x + e.w / 2) P.x = e.x - P.w; else P.x = e.x + e.w;
        }
      }
    },
    onHorn(e) {
      if (['hop', 'throw', 'retreat', 'charge', 'slide'].includes(e.state)) {
        if (!e.hornedCycle || e.t - e.hornedCycle > 300) { e.hornedCycle = e.t; e.state = 'dizzy'; e.st = 20; e.vx = 0; bubble('Wat een herrie! Ik word duizelig...', e, 110, -6); }
      }
    },
    draw(e, c, cx) {
      let mood = 'angry';
      if (e.state === 'dizzy') mood = 'dizzy';
      else if (e.state === 'throw' && e.st % e.gap > e.gap * 0.25 && e.st % e.gap < e.gap * 0.7) mood = 'throw';
      const sc = Math.round(e.scale * 20) / 20;
      const fr = S.bossFrame(mood, sc);
      const img = e.flash > 0 && e.flash % 6 < 3 ? fr[2] : fr[e.dir < 0 ? 0 : 1];
      let dx = Math.round(e.x + e.w / 2 - img.width / 2 - cx);
      const dy = Math.round(e.y + e.h - img.height + 4 * sc);
      if (e.state === 'charge') dx += (e.st >> 1) % 2 ? 1 : -1;
      c.drawImage(img, dx, dy);
      if (e.state === 'charge' && e.st % 16 < 11) G.text(c, '!', Math.round(e.x + e.w / 2 - cx), dy - 14, '#ffd23a', { align: 'center', outline: '#0a1026', scale: 2 });
      if (e.state === 'dizzy') {
        for (let i = 0; i < 3; i++) {
          const a = e.t * 0.12 + i * 2.1;
          c.drawImage(S.star[Math.floor(e.t / 4 + i) % 4], Math.round(e.x + e.w / 2 + Math.cos(a) * 18 - 6 - cx), Math.round(dy + 4 + Math.sin(a) * 5));
        }
      }
    }
  };
}

// ijsgolf die Koning Kou bij het landen over de grond stuurt. Eerst groeit hij even uit de grond
// (ongevaarlijk, zodat je tijd hebt om te reageren), daarna schuift hij weg.
const WAVE_RISE = 18;
function makeIceWave(x, gy, dir, sp) {
  return {
    type: 'icewave', x: x - 6, y: gy - 10, w: 12, h: 10, vx: dir * sp, harm: false, stomp: false, t: 0,
    update(e) {
      e.t++;
      if (e.t < WAVE_RISE) return;
      e.harm = true;
      e.x += e.vx;
      if (e.x < GM.minX - 12 || e.x > GM.lv.w * TS || e.t > 260) { e.dead = true; return; }
      if (e.t % 5 === 0) puff(e.x + 5, e.y + 7, 1, '#cfe8ff');
    },
    onHorn(e) { e.dead = true; puff(e.x + 5, e.y + 4, 6, '#cfe8ff'); },
    onTouch(e) { e.dead = true; puff(e.x + 5, e.y + 4, 6, '#cfe8ff'); },
    draw(e, c, cx) {
      const x = Math.round(e.x - cx), y = Math.round(e.y), f = Math.floor(e.t / 4) % 2;
      const grow = Math.min(1, e.t / WAVE_RISE);
      c.save();
      if (grow < 1) { const vis = Math.ceil(11 * grow); c.beginPath(); c.rect(x - 2, y + 10 - vis, 16, vis); c.clip(); }
      // drie ijspunten met een donkerblauwe rand, zodat ze opvallen op de sneeuw
      const spike = (sx, h) => { G.rect(c, x + sx - 1, y + 9 - h, 4, h, '#2a5a9a'); G.rect(c, x + sx, y + 10 - h, 2, h - 1, '#bfe2ff'); G.px(c, x + sx, y + 10 - h, '#ffffff'); };
      spike(1, 5 + f); spike(5, 9); spike(9, 6 - f);
      G.rect(c, x - 1, y + 8, 14, 2, '#2a5a9a'); G.rect(c, x, y + 8, 12, 1, '#7ab4e8');
      c.restore();
    }
  };
}

/* ---------- objecten in het level ---------- */
function makeStar(x, y) {
  return {
    type: 'star', x: x + 2, y: y + 2, w: 12, h: 12, t: Math.floor(Math.random() * 40),
    update(e) { e.t++; if (!GM.P.dead && overlap(e, GM.P)) { e.dead = true; collectStar(e.x + 6, e.y + 6); } },
    onBump(e) { e.dead = true; collectStar(e.x + 6, e.y + 6); },
    draw(e, c, cx) { c.drawImage(S.star[Math.floor(e.t / 7) % 4], Math.round(e.x - cx), Math.round(e.y + Math.sin(e.t * 0.06))); }
  };
}
function makeCandle(x, y) {
  return {
    type: 'candle', x: x + 3, y: y - 18, w: 10, h: 18, lit: false, t: 0,
    update(e) {
      e.t++;
      if (!e.lit && !GM.P.dead && overlap(e, GM.P)) {
        e.lit = true; GM.candlesLit++;
        SND.sfx('candle'); sparkle(e.x + 5, e.y + 2, 8);
        addScore(200, e.x, e.y - 8);
        if (GM.candlesLit === GM.candlesTotal) { popup(e.x - 30, e.y - 20, 'ALLE KAARSJES BRANDEN! +2000', '#ffe680'); addScore(2000); SND.sfx('oneup'); }
      }
    },
    draw(e, c, cx) {
      const x = Math.round(e.x - cx), y = Math.round(e.y);
      if (e.lit) {
        const r = 9 + Math.sin(e.t * 0.2) * 1.5;
        c.fillStyle = 'rgba(255,210,120,0.16)'; c.fillRect(x + 5 - r, y + 3 - r, r * 2, r * 2);
        c.fillStyle = 'rgba(255,230,150,0.2)'; c.fillRect(x + 5 - r / 2, y + 3 - r / 2, r, r);
      }
      c.drawImage(S.candle[e.lit ? 1 + (Math.floor(e.t / 8) % 2) : 0], x, y);
    }
  };
}
function makeSign(x, y, text, touchText) {
  return {
    type: 'sign', x: x, y: y - 20, w: 18, h: 20, text, touchText,
    update(e) {
      const P = GM.P;
      if (Math.abs(P.x + P.w / 2 - (e.x + 9)) < 26 && Math.abs(P.y + P.h - (e.y + e.h)) < 40) GM.signText = (IN.touch && e.touchText) ? e.touchText : e.text;
    },
    draw(e, c, cx) { c.drawImage(S.sign, Math.round(e.x - cx), Math.round(e.y)); }
  };
}
function makeCheck(x, y) {
  return {
    type: 'check', x: x - 8, y: y - 36, w: 34, h: 36, on: false, t: 0, blow: 0,
    update(e) {
      e.t++;
      if (e.blow > 0) { e.blow--; if (e.blow % 12 === 0) part({ type: 'note', x: e.x + 30, y: e.y + 20, vx: 0.4, vy: -0.6, life: 50 }); }
      if (!e.on && overlap({ x: e.x, y: e.y - 40, w: e.w, h: e.h + 40 }, GM.P)) {
        e.on = true; e.blow = 90;
        GM.checkpoint = { x: e.x + 10, y: e.y + 36 - GM.P.h };
        SND.sfx('check');
        bubble('Hoooo! Goed bezig, dominee!', e, 150, -4);
        addScore(300);
      }
    },
    draw(e, c, cx) { c.drawImage(S.blazer[e.blow > 0 && e.blow % 30 < 22 ? 1 : 0], Math.round(e.x - cx), Math.round(e.y)); }
  };
}
function makeEnd(x, y, name) {
  const img = S.getArrowSign(name);
  return {
    type: 'end', x, y: y - img.height, w: 16, h: img.height, name,
    update(e) { if (!GM.P.dead && GM.state === 'play' && GM.P.x + GM.P.w > e.x + 4) GM.levelClear(); },
    draw(e, c, cx) { c.drawImage(img, Math.round(e.x - 4 - cx), Math.round(e.y)); }
  };
}

function spawnEntities(lv) {
  const out = [];
  for (const d of lv.ents) {
    const x = d.tx * TS, by = d.ty * TS;
    let e = null;
    switch (d.type) {
      case 'goose': e = makeGoose(x + 1, by - 14); break;
      case 'hedge': e = makeHedge(x + 1, by - 10); break;
      case 'snowman': e = makeSnowman(x + 1, by - 24); break;
      case 'crow': e = makeCrow(x, by); break;
      case 'sheep': e = makeSheep(x, by - 14, d.range || 2); break;
      case 'tractor': e = makeTractor(x, by - 30); break;
      case 'baubles': e = makeBaubleSpawner(x, by, d.every || 180); break;
      case 'floe': e = makeFloe(x, by + 6, d.x0, d.x1, d.w || 2); break;
      case 'boss': e = makeBoss(x, by - 60); break;
      case 'star': e = makeStar(x, by); break;
      case 'candle': e = makeCandle(x, by); break;
      case 'sign': e = makeSign(x, by, d.text, d.touchText); break;
      case 'check': e = makeCheck(x, by); break;
      case 'end': e = makeEnd(x, by, d.name); break;
    }
    if (e) { e.spawnX = e.x; out.push(e); }
  }
  return out;
}

/* ---------- vijand-speler interactie ---------- */
function interact() {
  const P = GM.P;
  if (P.dead) return;
  for (const e of GM.ents) {
    if (e.dead || e.type === 'boss') continue;
    if (!(e.harm || e.bouncy || e.stomp)) continue;
    if (!overlap(P, e)) continue;
    const fromAbove = P.vy > 0.2 && (P.y + P.h - P.vy) <= e.y + 6;
    if (e.bouncy) {
      if (fromAbove) { P.vy = (IN.held.jump || IN.held.up) ? -7.6 : -6.4; P.y = e.y - P.h; e.squash = 10; SND.sfx('bigjump'); puff(P.x + 6, P.y + P.h, 4); continue; }
      if (P.x + P.w / 2 < e.x + e.w / 2) { P.x = e.x - P.w; } else { P.x = e.x + e.w; }
      P.vx *= 0.3;
      continue;
    }
    if (e.bounceTop && fromAbove) { P.vy = (IN.held.jump || IN.held.up) ? -6.8 : -5; P.y = e.y - P.h; SND.sfx('bump'); puff(P.x + 6, P.y + P.h, 3); continue; }
    if (P.choco > 0 && (e.onHorn || e.onStomp)) {
      if (e.onHorn) e.onHorn(e); else e.onStomp(e);
      continue;
    }
    if (e.onTouch && !e.stomp) { e.onTouch(e); hurtPlayer(e); continue; }
    if (fromAbove && e.stomp) {
      e.onStomp(e);
      P.combo++;
      const pts = [100, 200, 400, 800, 1000, 2000][Math.min(5, P.combo - 1)];
      addScore(pts, e.x, e.y - 8);
      P.vy = (IN.held.jump || IN.held.up) ? -6.2 : -4.2;
      continue;
    }
    if (e.harm) hurtPlayer(e);
  }
}
