'use strict';
/* =========================================================
   Op tijd naar het Kerstfeest! — hoofdprogramma
   ========================================================= */
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
cv.width = W; cv.height = H;
ctx.imageSmoothingEnabled = false;

const PARAMS = new URLSearchParams(location.search);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// de kerstviering begint om half twee 's middags
const CLOCKS = ['11:00', '11:45', '12:30', '13:00', '13:25', '13:30'];
const toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const fmtMin = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');
const tapOrPress = () => IN.pressed.confirm || IN.pressed.jump || IN.taps.length > 0;
const pressTxt = () => IN.touch ? 'TIK OP HET SCHERM' : 'DRUK OP SPATIE';

Object.assign(GM, {
  state: 'title', t: 0, st: 0, diff: 'normaal', lvIndex: 0, score: 0, stars: 0, lives: 3, maxHearts: 3,
  ents: [], parts: [], popups: [], bubbles: [], waves: [], bumps: [], bgCache: {}, snow: [],
  cam: { x: 0, shake: 0 }, minX: 0, toast: null, wantSong: 'titel', reached: 1, highlight: null,
});
for (let i = 0; i < 90; i++) GM.snow.push({ x: Math.random() * W, y: Math.random() * H, z: 0.4 + Math.random() * 1.1, ph: Math.random() * 6 });

/* ---------- scherm passend maken ---------- */
// Het beeld is altijd 224 pixels hoog; de breedte groeit mee met het scherm
// (400 tot MAXW), zodat het beeld het hele scherm vult zonder zwarte balken.
const safeBox = document.getElementById('safe');
function viewSize() {
  // ook als het beeld per ongeluk is ingezoomd: reken met het hele scherm
  const vv = window.visualViewport;
  if (vv && vv.width) return { w: vv.width * vv.scale, h: vv.height * vv.scale };
  return { w: innerWidth, h: innerHeight };
}
function safeInsets() {
  // ruimte voor de inkeping en de afgeronde hoeken van een telefoon
  const cs = getComputedStyle(safeBox);
  return { l: parseFloat(cs.paddingLeft) || 0, r: parseFloat(cs.paddingRight) || 0, t: parseFloat(cs.paddingTop) || 0, b: parseFloat(cs.paddingBottom) || 0 };
}
function fit() {
  const vs = viewSize(), sf = safeInsets();
  const touch = document.body.classList.contains('touchmode');
  const portrait = vs.h > vs.w;
  document.body.classList.toggle('portrait', portrait);
  const k = KN.scale(vs);
  let ax = sf.l, ay = portrait ? sf.t : 0, aw = Math.max(100, vs.w - sf.l - sf.r), ah = Math.max(100, vs.h - ay);
  // telefoon rechtop: tip bovenin, knoppen onder het beeld
  if (portrait && touch) { ay += 40; ah = Math.max(120, vs.h - ay - KN.padH(k) - sf.b); }
  const nw = clamp(Math.round(aw / ah * H / 2) * 2, 400, MAXW);
  if (nw !== W) {
    W = nw; cv.width = W; cv.height = H; ctx.imageSmoothingEnabled = false;
    GM.mapImg = null; GM.hallInside = null;
    if (GM.lv && GM.cam) GM.cam.x = clamp(GM.cam.x, 0, GM.lv.w * TS - W);
  }
  const s = Math.min(aw / W, ah / H);
  const cw = Math.round(W * s), ch = Math.round(H * s);
  const left = Math.round(ax + (aw - cw) / 2), top = Math.round(portrait && touch ? ay : ay + (ah - ch) / 2);
  Object.assign(cv.style, { width: cw + 'px', height: ch + 'px', left: left + 'px', top: top + 'px' });
  KN.layout({ left, top, s, k, above: portrait && touch, vw: vs.w, sr: sf.r });
  if (GM.menu) render();
}
let fitT = 0;
const fitSoon = () => { fit(); clearTimeout(fitT); fitT = setTimeout(fit, 250); };
addEventListener('resize', fitSoon);
addEventListener('orientationchange', fitSoon);
if (window.visualViewport) visualViewport.addEventListener('resize', fitSoon);


/* ---------- toestanden ---------- */
const MUSIC = { title: 'titel', diff: 'titel', story: 'titel', help: 'titel', scores: 'titel', map: 'kaart', ending: 'feest', name: 'feest' };
GM.go = function (state) {
  if (state === 'name' && GM.testRun) state = 'scores';
  GM.state = state; GM.st = 0;
  if (state === 'play') GM.wantSong = GM.lv.music;
  else if (state === 'name') GM.wantSong = GM.finished ? 'feest' : 'titel';
  else if (MUSIC[state] !== undefined) GM.wantSong = MUSIC[state];
  else if (state !== 'pause') GM.wantSong = null;
  const box = document.getElementById('nameBox');
  box.classList.toggle('show', state === 'name');
  if (state === 'name') {
    const inp = document.getElementById('nameIn');
    inp.value = SB.lastName();
    IN.typing = true;
    setTimeout(() => { inp.focus(); inp.select(); }, 50);
  } else IN.typing = false;
  if (state === 'scores') { SB.fetch('makkelijk'); SB.fetch('normaal'); }
  if (state === 'title') GM.menu = makeMenu(['SPELEN', 'TOPSCORES', 'UITLEG'], 0);
};

function toast(text, dur = 90) { GM.toast = { text, t: 0, dur }; }

/* ---------- menu-hulp ---------- */
function makeMenu(items, sel) { return { items, sel, rects: [] }; }
function menuUpdate(m) {
  const n = m.items.length;
  if (IN.pressed.up) { m.sel = (m.sel + n - 1) % n; SND.sfx('select'); }
  if (IN.pressed.down) { m.sel = (m.sel + 1) % n; SND.sfx('select'); }
  for (const tp of IN.taps) {
    for (let i = 0; i < m.rects.length; i++) {
      const r = m.rects[i];
      if (tp.x >= r.x && tp.x <= r.x + r.w && tp.y >= r.y && tp.y <= r.y + r.h) { m.sel = i; SND.sfx('confirm'); return i; }
    }
  }
  if (IN.pressed.confirm || IN.pressed.jump) { SND.sfx('confirm'); return m.sel; }
  return -1;
}
function menuDraw(m, cx, y, o = {}) {
  const lh = o.lh || 16, w = o.w || 120;
  m.rects = [];
  m.items.forEach((it, i) => {
    const yy = y + i * lh, sel = i === m.sel;
    const r = { x: cx - w / 2, y: yy - 4, w, h: lh - 2 };
    m.rects.push(r);
    if (sel) {
      G.rect(ctx, r.x, r.y, r.w, r.h, 'rgba(255,233,168,0.18)');
      G.rect(ctx, r.x, r.y, r.w, 1, 'rgba(255,233,168,0.5)'); G.rect(ctx, r.x, r.y + r.h - 1, r.w, 1, 'rgba(255,233,168,0.5)');
      const bob = Math.sin(GM.t * 0.15) * 2;
      ctx.drawImage(S.star[Math.floor(GM.t / 6) % 4], Math.round(r.x + 4 + bob), r.y + 1);
    }
    G.text(ctx, it, cx, yy, sel ? '#ffe9a8' : '#c8d4f0', { align: 'center', outline: '#0a1026' });
  });
}

/* ---------- level laden ---------- */
GM.loadLevel = function (fromCheckpoint) {
  const lv = GM.lv = LEVELS[GM.lvIndex]();
  if (!GM.bgCache[GM.lvIndex]) GM.bgCache[GM.lvIndex] = BG.build(lv.theme, lv.w * TS);
  GM.bg = GM.bgCache[GM.lvIndex];
  GM.ents = spawnEntities(lv);
  GM.parts = []; GM.popups = []; GM.bubbles = []; GM.waves = []; GM.bumps = [];
  GM.candlesTotal = GM.ents.filter(e => e.type === 'candle').length; GM.candlesLit = 0;
  GM.levelStars = 0;
  GM.minX = 0; GM.cutscene = false; GM.hurry = false; GM.arenaLocked = false; GM.hallOpen = false; GM.onArrive = null;
  GM.windNow = 0;
  if (!fromCheckpoint) GM.checkpoint = null;
  const sp = GM.checkpoint || { x: 2 * TS, y: 12 * TS - 28 };
  GM.P = makePlayer(sp.x, sp.y);
  GM.P.hearts = GM.heartsCarry; GM.P.horn = GM.hornCarry;
  if (GM.checkpoint) for (const e of GM.ents) if (e.type === 'check' && e.x + 10 <= GM.checkpoint.x + 1) { e.on = true; }
  GM.timeLeft = lv.time; GM.timeMax = lv.time;
  GM.cam = { x: clamp(sp.x - W * 0.35, 0, lv.w * TS - W), shake: 0 };
  GM.labelName = null; GM.labelT = 999;
  GM.bannerT = 0; GM.enterT = undefined;
  SND.tempoMul = 1;
  if (lv.boss) { GM.hallImg = GM.hallImg || BG.hall(false); GM.hallOpenImg = GM.hallOpenImg || BG.hall(true); GM.hallX = lv.w * TS - 428; }
};

GM.newGame = function (diff) {
  GM.diff = diff;
  GM.maxHearts = diff === 'makkelijk' ? 5 : 3;
  GM.lives = diff === 'makkelijk' ? 99 : 3;
  GM.score = 0; GM.stars = 0; GM.reached = 1; GM.highlight = null; GM.finished = false;
  // een testspel via ?level= telt niet mee voor de topscores
  GM.testRun = !!PARAMS.get('level');
  GM.heartsCarry = GM.maxHearts; GM.hornCarry = false;
  GM.lvIndex = clamp((parseInt(PARAMS.get('level')) || 1) - 1, 0, LEVELS.length - 1);
  GM.mapFrom = Math.max(0, GM.lvIndex - 1);
  GM.go(GM.lvIndex === 0 ? 'story' : 'map');
};

GM.killPlayer = function (reason) {
  const P = GM.P;
  if (P.dead) return;
  P.dead = true; P.vy = -5.5; P.vx = 0; P.anim = 'hurt';
  GM.deathReason = reason;
  GM.go('dying');
  SND.sfx('hurt');
};

GM.fall = function (water) {
  const P = GM.P;
  if (GM.diff === 'makkelijk') {
    P.hearts--;
    SND.sfx('hurt');
    if (P.hearts <= 0) { GM.killPlayer(water ? 'water' : 'fall'); return; }
    P.x = P.lastSafe.x; P.y = P.lastSafe.y; P.vx = 0; P.vy = 0; P.inv = 120; P.ride = null;
    popup(P.x - 8, P.y - 10, 'OEPS!', '#ffd8a0');
  } else GM.killPlayer(water ? 'water' : 'fall');
};

GM.levelClear = function () {
  const P = GM.P, lv = GM.lv;
  GM.go('clear');
  SND.sfx('clear');
  P.auto = true; P.arrived = false; P.autoTarget = lv.endX * TS + 90; P.inv = 0;
  for (const e of GM.ents) e.harm = false;
  GM.tally = { time: Math.ceil(GM.timeLeft), bonus: 0, done: false };
  GM.reached = Math.max(GM.reached, Math.min(5, GM.lvIndex + 2));
};

GM.lockArena = function () { GM.arenaLocked = true; GM.cutscene = true; };

GM.bossDefeated = function () {
  const P = GM.P;
  GM.hallOpen = true; GM.cutscene = false;
  SND.sfx('win');
  addScore(5000, P.x, P.y - 20);
  setTimeout(() => SND.sfx('oneup'), 600);
  bubble('Hoera! De deur is open. Snel naar binnen!', P, 160, -14);
  P.auto = true; P.arrived = false; P.autoTarget = GM.hallX + 210;
  GM.onArrive = () => { GM.enterT = 0; };
};

/* ---------- effecten bijwerken ---------- */
function updateFx() {
  for (const p of GM.parts) {
    p.t++; p.x += p.vx; p.y += p.vy; p.vy += p.g;
    if (p.type === 'note') { p.vy = -0.5; p.x += Math.sin(p.t * 0.15) * 0.4; }
    if (p.type === 'feather') { p.vy = Math.min(p.vy, 0.6); p.x += Math.sin(p.t * 0.1) * 0.5; }
    if (p.type === 'smoke') { p.vx *= 0.98; }
  }
  GM.parts = GM.parts.filter(p => p.t < p.life);
  for (const p of GM.popups) { p.t++; p.y -= 0.45; }
  GM.popups = GM.popups.filter(p => p.t < 60);
  for (const b of GM.bubbles) b.t++;
  GM.bubbles = GM.bubbles.filter(b => b.t < b.dur && !(b.ent.dead && b.ent.type !== 'boss'));
  for (const w of GM.waves) { w.t++; w.r += 3.6; }
  GM.waves = GM.waves.filter(w => w.t < 28);
  for (const b of GM.bumps) b.t++;
  GM.bumps = GM.bumps.filter(b => b.t < 10);
}

function updateSnow() {
  const wind = (GM.windNow || 0) * 40;
  for (const s of GM.snow) {
    s.y += 0.22 + s.z * 0.28;
    s.x += Math.sin(GM.t * 0.02 + s.ph) * 0.25 + wind * s.z - 0.05;
    if (s.y > H) { s.y = -2; s.x = Math.random() * W * 1.5; }
  }
}

function updateCamera(snap) {
  const P = GM.P, lv = GM.lv, cam = GM.cam;
  const maxX = lv.w * TS - W;
  const target = GM.arenaLocked ? maxX : P.x + P.w / 2 - W * 0.42 + P.face * 18;
  cam.x = snap ? target : cam.x + (target - cam.x) * (GM.arenaLocked ? 0.06 : 0.1);
  cam.x = clamp(cam.x, 0, maxX);
  if (GM.arenaLocked) GM.minX = cam.x;
  if (cam.shake > 0) { cam.shake *= 0.86; if (cam.shake < 0.3) cam.shake = 0; }
}

function worldUpdate(withPlayer, withInteract) {
  const cx = GM.cam.x;
  GM.signText = null;
  for (const e of GM.ents) {
    if (e.dead) continue;
    if (!e.active) { if (e.x < cx + W + 48 && e.x + e.w > cx - 220) e.active = true; else continue; }
    e.update(e);
  }
  if (withPlayer) playerUpdate();
  if (withInteract) interact();
  GM.ents = GM.ents.filter(e => !e.dead);
  updateFx();
}

/* ---------- tekenen van de wereld ---------- */
function drawTiles(lv, cx) {
  const x0 = Math.max(0, Math.floor(cx / TS) - 1), x1 = Math.min(lv.w - 1, Math.floor((cx + W) / TS) + 1);
  const T = S.tiles[lv.theme].ground;
  const gf = Math.floor(GM.t / 8) % 4, wf = Math.floor(GM.t / 12);
  const gnd = t => t === TL.GROUND || t === TL.ICE;
  // gaten in de grond: donker, zodat je ze goed ziet
  for (let tx = x0; tx <= x1; tx++) {
    if (lv.t[13 * lv.w + tx] !== 0) continue;
    const x = tx * TS - cx;
    G.rect(ctx, x, 196, TS, H - 196, '#0c1230');
    G.rect(ctx, x, 194, TS, 2, '#1a2450');
    for (let i = 0; i < TS; i += 2) G.px(ctx, x + i + ((tx & 1) ? 1 : 0), 193, '#2a3668');
    G.rect(ctx, x, 204, TS, 1, '#141c40');
  }
  for (let ty = 0; ty < ROWS; ty++) for (let tx = x0; tx <= x1; tx++) {
    const t = lv.t[ty * lv.w + tx];
    if (!t) continue;
    const v = (tx * 7 + ty * 13) & 3;
    const above = ty > 0 ? lv.t[(ty - 1) * lv.w + tx] : 0;
    let img;
    switch (t) {
      case TL.GROUND: {
        const top = gnd(above) ? 0 : 1;
        const l = tx > 0 && !gnd(lv.t[ty * lv.w + tx - 1]) ? 1 : 0;
        const r = tx < lv.w - 1 && !gnd(lv.t[ty * lv.w + tx + 1]) ? 1 : 0;
        img = T[`${top}${l}${r}${v}`]; break;
      }
      case TL.ICE: img = gnd(above) ? S.iceFill[v] : S.ice[v]; break;
      case TL.BRICK: img = above ? S.brickPlain : S.brick; break;
      case TL.GIFT: img = S.gift[gf]; break;
      case TL.USED: img = S.giftUsed; break;
      case TL.PLANK: img = S.plank; break;
      case TL.WALL: img = (above === TL.WALL) ? S.wall : S.wallTop; break;
      case TL.WATER: img = S.water[(wf + tx) & 3]; break;
      case TL.HOLLY: img = S.holly; break;
      case TL.BRIDGE: img = S.bridge; break;
      case TL.HAY: img = S.hay; break;
      case TL.ICEBLOCK: img = S.iceBlock; break;
    }
    if (!img) continue;
    let dy = 0;
    for (const b of GM.bumps) if (b.tx === tx && b.ty === ty) dy = -Math.round(Math.sin(b.t / 10 * Math.PI) * 5);
    ctx.drawImage(img, tx * TS - cx, ty * TS + dy);
  }
}

function drawPlayer(cx) {
  const P = GM.P;
  if (!P) return;
  if (P.inv > 0 && !P.dead && Math.floor(P.inv / 3) % 2 === 0) return;
  const key = P.anim + (P.face < 0 ? '_L' : '');
  const img = (P.choco > 0 && Math.floor(GM.t / 3) % 3 === 0) ? S.hansWhite[key] : S.hans[key];
  const x = Math.round(P.x - 5 - cx), y = Math.round(P.y - 3);
  // hoorn op de rug
  if (P.horn && P.blowT <= 0 && !P.dead) {
    if (P.face > 0) ctx.drawImage(S.hornL, x - 9, y + 13); else ctx.drawImage(S.horn, x + 9, y + 13);
  }
  if (img) ctx.drawImage(img, x, y);
  if (P.blowT > 0) {
    if (P.face > 0) ctx.drawImage(S.horn, x + 14, y + 9); else ctx.drawImage(S.hornL, x - 14, y + 9);
  }
  if (P.choco > 0) {
    ctx.fillStyle = `rgba(255,230,140,${0.1 + 0.08 * Math.sin(GM.t * 0.3)})`;
    ctx.fillRect(x - 2, y - 2, 26, 36);
  }
}

function drawFx(cx) {
  for (const w of GM.waves) {
    const a = 1 - w.t / 28;
    ctx.fillStyle = `rgba(255,236,170,${a * 0.8})`;
    const n = Math.max(12, Math.round(w.r * 1.2));
    for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; ctx.fillRect(Math.round(w.x - cx + Math.cos(t) * w.r), Math.round(w.y + Math.sin(t) * w.r * 0.7), 2, 2); }
  }
  for (const p of GM.parts) {
    const x = Math.round(p.x - cx), y = Math.round(p.y), a = 1 - p.t / p.life;
    switch (p.type) {
      case 'dot': ctx.globalAlpha = Math.min(1, a * 1.5); G.rect(ctx, x, y, p.size || 2, p.size || 2, p.col); ctx.globalAlpha = 1; break;
      case 'spark': G.px(ctx, x, y, p.col); if (p.t < p.life / 2) { G.px(ctx, x - 1, y, p.col); G.px(ctx, x + 1, y, p.col); G.px(ctx, x, y - 1, p.col); G.px(ctx, x, y + 1, p.col); } break;
      case 'feather': ctx.drawImage(S.feather, x, y); break;
      case 'note': ctx.globalAlpha = Math.min(1, a * 2); ctx.drawImage(S.note, x, y); ctx.globalAlpha = 1; break;
      case 'debris': G.rect(ctx, x, y, 5, 4, '#a8442e'); G.rect(ctx, x, y, 5, 1, '#d06a4a'); G.rect(ctx, x, y + 3, 5, 1, '#5a2018'); break;
      case 'smoke': { const r = 2 + p.t / 10; ctx.fillStyle = `rgba(90,90,100,${0.45 * a})`; ctx.fillRect(Math.round(x - r), Math.round(y - r), Math.round(r * 2), Math.round(r * 2)); break; }
      case 'hat': G.rect(ctx, x, y, 8, 2, '#1a1a26'); G.rect(ctx, x + 2, y - 5, 4, 5, '#1a1a26'); G.rect(ctx, x + 2, y - 2, 4, 1, '#c8283a'); break;
    }
  }
  for (const p of GM.popups) {
    ctx.globalAlpha = p.t > 40 ? (60 - p.t) / 20 : 1;
    G.text(ctx, p.text, Math.round(p.x - cx + 6), Math.round(p.y), p.col, { align: 'center', outline: '#1a1026' });
    ctx.globalAlpha = 1;
  }
}

function drawBubbles(cx) {
  for (const b of GM.bubbles) {
    const lines = G.wrap(b.text, 26);
    const w = Math.max(...lines.map(l => G.textW(l))) + 10, h = lines.length * 9 + 7;
    const ex = b.ent.x + (b.ent.w || 12) / 2 - cx;
    const bx = clamp(Math.round(ex - w / 2), 4, W - w - 4);
    const by = clamp(Math.round(b.ent.y + b.dy - h - 6), 22, H - h - 4);
    const pop = Math.min(1, b.t / 6);
    if (pop < 1) continue;
    G.rect(ctx, bx + 1, by, w - 2, h, '#1a1026'); G.rect(ctx, bx, by + 1, w, h - 2, '#1a1026');
    G.rect(ctx, bx + 1, by + 1, w - 2, h - 2, '#fffaf0');
    const tx = clamp(Math.round(ex), bx + 6, bx + w - 8);
    G.rect(ctx, tx - 2, by + h - 1, 5, 2, '#fffaf0'); G.rect(ctx, tx - 1, by + h + 1, 3, 2, '#fffaf0'); G.px(ctx, tx, by + h + 3, '#fffaf0');
    G.px(ctx, tx - 3, by + h, '#1a1026'); G.px(ctx, tx + 3, by + h, '#1a1026'); G.px(ctx, tx - 2, by + h + 2, '#1a1026'); G.px(ctx, tx + 2, by + h + 2, '#1a1026');
    lines.forEach((l, i) => G.text(ctx, l, bx + 5, by + 4 + i * 9, '#2a1a26'));
  }
}

function drawSnow(cx, dense = 1) {
  for (let i = 0; i < GM.snow.length * dense; i++) {
    const s = GM.snow[i % GM.snow.length];
    const x = (((s.x - cx * s.z * 0.6) % (W + 20)) + W + 20) % (W + 20) - 10;
    const big = s.z > 1.1;
    G.rect(ctx, x, s.y, big ? 2 : 1, big ? 2 : 1, big ? '#ffffff' : 'rgba(255,255,255,0.75)');
  }
}

function drawWorld() {
  const lv = GM.lv, cam = GM.cam;
  const cx = Math.round(cam.x);
  BG.draw(ctx, GM.bg, cx, GM.t / 60);
  ctx.save();
  if (cam.shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * cam.shake), Math.round((Math.random() - 0.5) * cam.shake * 0.6));
  if (lv.boss) ctx.drawImage(GM.hallOpen ? GM.hallOpenImg : GM.hallImg, Math.round(GM.hallX - cx), 192 - 150);
  for (const d of lv.deco) if (d.type === 'town') { const img = S.getTownSign(d.name); ctx.drawImage(img, d.tx * TS - cx, d.ty * TS - img.height); }
  drawTiles(lv, cx);
  const back = [], front = [];
  for (const e of GM.ents) {
    if (e.dead || e.x > cx + W + 40 || e.x + (e.w || 0) < cx - 60) continue;
    (['sign', 'check', 'candle', 'end', 'floe'].includes(e.type) ? back : front).push(e);
  }
  back.forEach(e => e.draw(e, ctx, cx));
  front.forEach(e => e.draw(e, ctx, cx));
  if (!(GM.enterT !== undefined && GM.enterT > 30)) drawPlayer(cx);
  drawFx(cx);
  drawBubbles(cx);
  ctx.restore();
  drawSnow(cx);
}

/* ---------- HUD ---------- */
function clockNow() {
  const i = Math.min(GM.lvIndex, CLOCKS.length - 2);
  const a = toMin(CLOCKS[i]), b = toMin(CLOCKS[i + 1]);
  const f = clamp(1 - GM.timeLeft / GM.timeMax, 0, 1);
  return fmtMin(a + (b - a) * f);
}
function drawHUD() {
  const P = GM.P;
  G.rect(ctx, 0, 0, W, 22, 'rgba(8,12,34,0.45)');
  G.rect(ctx, 0, 22, W, 1, 'rgba(8,12,34,0.3)');
  ctx.drawImage(S.hansHead, 3, 3);
  for (let i = 0; i < GM.maxHearts; i++) ctx.drawImage(i < P.hearts ? S.heart : S.heartEmpty, 21 + i * 10, 3);
  if (GM.diff !== 'makkelijk') G.text(ctx, 'x' + GM.lives, 21, 13, '#ffffff', { outline: '#0a1026' });
  if (P.horn) ctx.drawImage(S.horn, GM.diff !== 'makkelijk' ? 38 : 21, 13);
  // midden: score, sterren, kaarsjes
  const mx = W / 2;
  G.text(ctx, String(GM.score).padStart(7, '0'), mx, 3, '#ffffff', { align: 'center', outline: '#0a1026' });
  const starsTxt = '*' + String(GM.stars % 50).padStart(2, '0');
  G.text(ctx, starsTxt, mx - 24, 13, '#ffd23a', { align: 'center', outline: '#0a1026' });
  if (GM.candlesTotal) {
    G.rect(ctx, mx + 7, 15, 3, 6, '#f4ecd8'); G.rect(ctx, mx + 8, 12, 1, 2, '#ffb83a');
    G.text(ctx, GM.candlesLit + '/' + GM.candlesTotal, mx + 13, 13, GM.candlesLit === GM.candlesTotal ? '#ffe680' : '#ffffff', { outline: '#0a1026' });
  }
  // rechts: klok en tijd
  ctx.drawImage(S.clock, W - 50, 3);
  G.text(ctx, clockNow(), W - 4, 4, '#ffe9a8', { align: 'right', outline: '#0a1026' });
  if (GM.diff !== 'makkelijk') {
    const tl = Math.max(0, Math.ceil(GM.timeLeft));
    G.text(ctx, 'TIJD ' + String(tl).padStart(3, '0'), W - 4, 13, tl <= 60 && GM.t % 30 < 15 ? '#ff6a6a' : '#ffffff', { align: 'right', outline: '#0a1026' });
  } else G.text(ctx, 'RUSTIG', W - 4, 13, '#a8e0a8', { align: 'right', outline: '#0a1026' });
}

function drawSignPanel() {
  if (!GM.signText) return;
  const lines = G.wrap(GM.signText, 54);
  const w = 336, h = lines.length * 9 + 10, x = (W - w) / 2, y = 27;
  G.panel(ctx, x, y, w, h, { holly: true });
  lines.forEach((l, i) => G.text(ctx, l, W / 2, y + 6 + i * 9, '#ffffff', { align: 'center' }));
}

function drawLabel() {
  if (!GM.labelName || GM.labelT > 260) return;
  const a = GM.labelT < 20 ? GM.labelT / 20 : (GM.labelT > 220 ? (260 - GM.labelT) / 40 : 1);
  ctx.globalAlpha = a;
  const w = G.textW(GM.labelName) + 16;
  // op telefoons zitten de knoppen links- en rechtsonder: dan in het midden tonen
  const x = IN.touch ? Math.round((W - w) / 2) : 4;
  G.rect(ctx, x, H - 17, w, 13, 'rgba(10,16,40,0.7)');
  G.rect(ctx, x + 4, H - 14, 3, 5, '#e2283a'); G.px(ctx, x + 5, H - 9, '#e2283a'); G.px(ctx, x + 5, H - 13, '#ffffff');
  G.text(ctx, GM.labelName, x + 10, H - 14, '#ffe9a8');
  ctx.globalAlpha = 1;
}

function drawBanner() {
  if (GM.bannerT > 170) return;
  const a = GM.bannerT < 15 ? GM.bannerT / 15 : (GM.bannerT > 140 ? (170 - GM.bannerT) / 30 : 1);
  ctx.globalAlpha = a;
  const t1 = GM.lv.num + ' - ' + GM.lv.name.toUpperCase();
  const w = G.textW(t1, 2) + 30;
  G.panel(ctx, (W - w) / 2, 84, w, 34, { holly: true });
  G.text(ctx, t1, W / 2, 90, '#ffe9a8', { align: 'center', scale: 2, shadow: '#8a4a1a' });
  G.text(ctx, 'KLOK: ' + CLOCKS[GM.lvIndex] + '   GA!', W / 2, 107, '#c8d4f0', { align: 'center' });
  ctx.globalAlpha = 1;
}

/* ---------- achtergrond voor menu's ---------- */
function menuBackdrop(theme = 'dorp') {
  if (!GM.titleBg) GM.titleBg = BG.build('dorp', 3000);
  if (!GM.nightBg) GM.nightBg = BG.build('stad', 3000);
  const bg = theme === 'stad' ? GM.nightBg : GM.titleBg;
  const camX = (GM.t * 0.35) % 1800;
  BG.draw(ctx, bg, camX, GM.t / 60);
  const T = S.tiles[theme].ground;
  for (let i = -1; i < Math.ceil(W / TS) + 2; i++) {
    const x = i * TS - (camX % TS);
    ctx.drawImage(T['1000'], Math.round(x), 192); ctx.drawImage(T['0000'], Math.round(x), 208);
  }
  return camX;
}

/* ---------- toestanden ---------- */
const STATES = {};

STATES.title = {
  update() {
    const r = menuUpdate(GM.menu);
    if (r === 0) { GM.menu = makeMenu(['MAKKELIJK', 'NORMAAL'], GM.diff === 'makkelijk' ? 0 : 1); GM.go('diff'); }
    else if (r === 1) GM.go('scores');
    else if (r === 2) { GM.helpPage = 0; GM.go('help'); }
  },
  draw() {
    const camX = menuBackdrop();
    // Hans wandelt mee
    const hx = 70 + Math.sin(GM.t * 0.004) * 20;
    ctx.drawImage(S.hans['walk' + (Math.floor(GM.t / 8) % 4)], Math.round(hx), 161);
    drawSnow(camX, 1);
    // titel
    G.rect(ctx, 0, 14, W, 66, 'rgba(10,16,48,0.55)');
    G.text(ctx, 'OP TIJD NAAR HET', W / 2, 20, '#c8d4f0', { align: 'center', outline: '#0a1026' });
    const wob = Math.round(Math.sin(GM.t * 0.05) * 1.5);
    G.text(ctx, 'KERSTFEEST!', W / 2 + 2, 34 + wob, '#3a0a10', { align: 'center', scale: 4 });
    G.text(ctx, 'KERSTFEEST!', W / 2, 32 + wob, '#ffd23a', { align: 'center', scale: 4, shadow: '#c0501a' });
    G.text(ctx, 'EEN KERSTAVONTUUR MET DS. HANS SCHIPPER', W / 2, 66, '#ffe9a8', { align: 'center', outline: '#0a1026' });
    G.panel(ctx, W / 2 - 75, 92, 150, 60, { holly: true });
    menuDraw(GM.menu, W / 2, 102);
    G.text(ctx, IN.touch ? 'TIK OP EEN KEUZE' : 'PIJLTJES + SPATIE  -  M = GELUID', W / 2, 214, '#ffffff', { align: 'center', outline: '#0a1026' });
  }
};

STATES.diff = {
  update() {
    const m = GM.menu;
    if (IN.pressed.left) { m.sel = 0; SND.sfx('select'); }
    if (IN.pressed.right) { m.sel = 1; SND.sfx('select'); }
    if (IN.pressed.pause) { GM.go('title'); return; }
    const r = menuUpdate(m);
    if (r >= 0) GM.newGame(r === 0 ? 'makkelijk' : 'normaal');
  },
  draw() {
    const camX = menuBackdrop();
    drawSnow(camX);
    G.rect(ctx, 0, 16, W, 24, 'rgba(10,16,48,0.55)');
    G.text(ctx, 'KIES HOE JE WILT SPELEN', W / 2 + 1, 23, '#0a1026', { align: 'center', scale: 2 });
    G.text(ctx, 'KIES HOE JE WILT SPELEN', W / 2, 22, '#ffd23a', { align: 'center', scale: 2, shadow: '#8a1a1a' });
    const m = GM.menu;
    m.rects = [];
    const opts = [
      { t: 'MAKKELIJK', c: '#8ae08a', lines: ['5 HARTJES', 'ONBEPERKT LEVENS', 'GEEN HAAST: DE TIJD TELT', 'NIET MEE', 'IN EEN GAT? JE MAG', 'GEWOON VERDER'] },
      { t: 'NORMAAL', c: '#ffb06a', lines: ['3 HARTJES EN 3 LEVENS', 'DE KLOK TIKT DOOR!', 'SNELLERE VIJANDEN', 'KONING KOU IS STERKER', '', 'ECHTE UITDAGING'] },
    ];
    opts.forEach((o, i) => {
      const x = Math.round(W / 2) - 178 + i * 186, y = 48, w = 170, h = 128, sel = m.sel === i;
      m.rects.push({ x, y, w, h });
      G.panel(ctx, x, y, w, h, { border: sel ? '#ffe9a8' : '#6a78a8', holly: sel });
      G.text(ctx, o.t, x + w / 2, y + 10, sel ? o.c : '#a8b4d8', { align: 'center', scale: 2 });
      ctx.drawImage(S.hans[sel ? (Math.floor(GM.t / 20) % 2 ? 'happy' : 'win') : 'idle0'], x + w / 2 - 11, y + 28);
      o.lines.forEach((l, j) => G.text(ctx, l, x + w / 2, y + 66 + j * 9, '#ffffff', { align: 'center' }));
    });
    G.text(ctx, IN.touch ? 'TIK OP JE KEUZE' : '< >  KIEZEN   SPATIE  STARTEN   ESC  TERUG', W / 2, 196, '#ffffff', { align: 'center', outline: '#0a1026' });
  }
};

const STORY = 'Het is 24 december. Ds. Hans Schipper is nog in zijn moestuin in Dalfsen. Maar om half twee \'s middags begint het Kerstfeest in de Evenementenhal in Hardenberg, met de bewoners van de Baalderborg en heel veel gasten. Zonder Hans kan het feest niet beginnen!\n\nHelp Hans om langs de Vecht op tijd in Hardenberg te komen. Pas op voor boze ganzen, egels en sneeuwpoppen... en voor Koning Kou, die het feest wil laten bevriezen!';

STATES.story = {
  update() { if (GM.st > 20 && tapOrPress()) { SND.sfx('confirm'); GM.mapFrom = 0; GM.go('map'); } },
  draw() {
    const camX = menuBackdrop();
    drawSnow(camX);
    const ox = (W - 400) >> 1;
    G.panel(ctx, ox + 14, 12, 372, 176, { holly: true });
    ctx.drawImage(S.hansHead, ox + 26, 22);
    G.text(ctx, 'OP WEG NAAR HET KERSTFEEST', ox + 48, 27, '#ffe9a8', { scale: 1 });
    const lines = G.wrap(STORY, 58);
    const n = Math.min(lines.length, Math.floor(GM.st / 6) + 1);
    for (let i = 0; i < n; i++) G.text(ctx, lines[i], ox + 26, 44 + i * 10, '#ffffff');
    if (GM.st > 40 && GM.t % 60 < 40) G.text(ctx, pressTxt(), W / 2, 200, '#ffffff', { align: 'center', outline: '#0a1026' });
  }
};

/* ---------- routekaart ---------- */
const MAPN = [
  { n: 'DALFSEN', x: 56, y: 132 },
  { n: 'OMMEN', x: 152, y: 104 },
  { n: 'BRUCHTERVELD', x: 236, y: 140 },
  { n: 'HARDENBERG', x: 314, y: 98 },
  { n: 'EVENEMENTENHAL', x: 352, y: 74 },
];
const VECHT = [[0, 150], [30, 142], [56, 138], [90, 128], [120, 118], [152, 112], [186, 116], [214, 124], [246, 126], [276, 116], [304, 108], [322, 104], [350, 96], [380, 88], [400, 84]];
function buildMap() {
  // de kaart is getekend voor 400 pixels breed; bij een breder beeld staat hij in het midden
  const ox = (W - 400) >> 1;
  const c = G.mk(W, H), x = c.x;
  G.vgrad(x, 0, 0, W, H, [[0, '#dfe8f6'], [1, '#c8d6ee']], 4);
  for (let i = 0; i < 2600 * W / 400; i++) { const px = G.hash(i, 1, 3) * W, py = G.hash(i, 2, 3) * H; G.px(x, px, py, G.hash(i, 3, 3) > 0.5 ? '#f4f8ff' : '#b8c8e4'); }
  x.translate(ox, 0);
  // Lemelerberg en Sallandse Heuvelrug
  for (const [hx, hy, r] of [[118, 150, 30], [96, 186, 40], [140, 192, 30]]) { G.ellipse(x, hx, hy, r, r * 0.4, '#b4a8c8'); G.ellipse(x, hx - 4, hy - 3, r * 0.7, r * 0.25, '#ece8f4'); }
  G.text(x, 'LEMELERBERG', 118, 160, '#6a5a7a', { align: 'center' });
  // bossen
  for (let i = 0; i < 70 * W / 400; i++) {
    const px = G.hash(i, 5, 9) * W - ox, py = 30 + G.hash(i, 6, 9) * 180;
    if (VECHT.some(([vx, vy]) => Math.hypot(vx - px, vy - py) < 16)) continue;
    if (MAPN.some(nd => Math.hypot(nd.x - px, nd.y - py) < 22)) continue;
    G.poly(x, [[px, py - 7], [px + 4, py + 1], [px - 4, py + 1]], '#2f6a4a'); G.px(x, px, py - 7, '#f4f8ff'); G.rect(x, px, py + 1, 1, 2, '#4a3424');
  }
  // N34
  G.line(x, 152, 104, 230, 70, '#e8c040', 2); G.line(x, 230, 70, 314, 98, '#e8c040', 2); G.line(x, 314, 98, 400 + ox, 52 - ox * 0.53, '#e8c040', 2);
  G.rect(x, 222, 60, 22, 9, '#2a8a4a'); G.text(x, 'N34', 224, 61, '#ffffff');
  // de Vecht, tot aan de randen van het beeld
  const V = [[-ox - 4, 150 + ox * 0.27], ...VECHT, [404 + ox, 84 - ox * 0.2]];
  for (let i = 0; i < V.length - 1; i++) { G.line(x, V[i][0], V[i][1], V[i + 1][0], V[i + 1][1], '#5a88c8', 5); }
  for (let i = 0; i < V.length - 1; i++) { G.line(x, V[i][0], V[i][1] - 1, V[i + 1][0], V[i + 1][1] - 1, '#8ab4e8', 1); }
  G.text(x, 'DE VECHT', 196, 128, '#3a68a8');
  // andere plaatsen
  for (const [n, px, py] of [['ZWOLLE', 10, 118], ['BALKBRUG', 70, 50]]) { G.rect(x, px - 1, py - 1, 3, 3, '#7a8aa8'); G.text(x, n, px + 4, py - 3, '#7a8aa8'); }
  G.rect(x, 325, 147, 3, 3, '#7a8aa8'); G.text(x, 'VRIEZENVEEN', 396, 144, '#7a8aa8', { align: 'right' });
  G.text(x, 'GEBOORTEPLAATS', 396, 153, '#8a9ab8', { align: 'right' }); G.text(x, 'VAN HANS', 396, 162, '#8a9ab8', { align: 'right' });
  x.setTransform(1, 0, 0, 1, 0, 0);
  return c;
}
function mapPos(f) {
  const a = MAPN[Math.floor(f)], b = MAPN[Math.min(MAPN.length - 1, Math.floor(f) + 1)], t = f - Math.floor(f);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dir: b.x < a.x ? -1 : 1 };
}
STATES.map = {
  update() {
    if (GM.st > 40 && tapOrPress()) { SND.sfx('confirm'); GM.loadLevel(false); updateCamera(true); GM.go('play'); }
  },
  draw() {
    if (!GM.mapImg || GM.mapImg.width !== W) GM.mapImg = buildMap();
    ctx.drawImage(GM.mapImg, 0, 0);
    const ox = (W - 400) >> 1;
    ctx.save(); ctx.translate(ox, 0);
    const to = GM.lvIndex, from = GM.mapFrom ?? to;
    const prog = clamp((GM.st - 20) / 100, 0, 1);
    const f = from + (to - from) * prog;
    // route
    for (let i = 0; i < MAPN.length - 1; i++) {
      const a = MAPN[i], b = MAPN[i + 1];
      for (let k = 0; k <= 10; k++) {
        const t = k / 10, done = i + t <= f + 0.001;
        G.rect(ctx, Math.round(a.x + (b.x - a.x) * t) - 1, Math.round(a.y + (b.y - a.y) * t) - 1, 2, 2, done ? '#c8283a' : '#6a6a8a');
      }
    }
    MAPN.forEach((nd, i) => {
      const done = i <= to;
      if (i === 4) { G.rect(ctx, nd.x - 7, nd.y - 6, 14, 9, '#4a5c80'); G.rect(ctx, nd.x - 7, nd.y - 8, 14, 2, '#f4f8ff'); G.rect(ctx, nd.x - 2, nd.y - 2, 4, 5, '#ffd080'); }
      else { G.rect(ctx, nd.x - 4, nd.y - 4, 8, 8, '#1a1026'); G.rect(ctx, nd.x - 3, nd.y - 3, 6, 6, done ? '#ffd23a' : '#f4f0e4'); }
    });
    // Hans zelf, helemaal: lopend onderweg, stilstaand als hij er is
    const p = mapPos(f);
    const moving = to !== from && prog > 0 && prog < 1;
    const pose = moving ? 'walk' + (Math.floor(GM.t / 7) % 4) : (Math.floor(GM.t / 40) % 2 ? 'idle1' : 'idle0');
    const hx = Math.round(p.x) - 11, hy = Math.round(p.y) - 30;
    G.rect(ctx, hx + 5, hy + 30, 12, 2, 'rgba(20,30,70,0.28)');
    ctx.drawImage(S.hans[pose + (moving && p.dir < 0 ? '_L' : '')], hx, hy);
    // plaatsnamen erna, zodat Hans ze niet bedekt: boven hem schuift de naam mee omhoog
    MAPN.forEach((nd, i) => {
      const done = i <= to, below = i === 2;
      let y = below ? nd.y + 7 : nd.y - 14;
      if (!below) {
        const d = Math.abs(p.x - nd.x), dy = Math.abs(p.y - nd.y);
        if (dy < 30) y -= Math.round(clamp(1 - (d - 8) / 22, 0, 1) * 24);
      }
      G.text(ctx, nd.n, nd.x, y, done ? '#8a2a1a' : '#3a3a5a', { align: 'center', outline: '#f4f8ff' });
    });
    ctx.restore();
    // titel en info
    G.text(ctx, 'DE ROUTE VAN HANS', W / 2, 6, '#1a2a5a', { align: 'center', scale: 2, shadow: '#9aaad0' });
    if (!GM.mapLv || GM.mapLv.num !== GM.lvIndex + 1) GM.mapLv = LEVELS[GM.lvIndex]();
    const lv = GM.mapLv;
    const lines = G.wrap(lv.intro, 62);
    const ph = 24 + lines.length * 9;
    G.panel(ctx, ox + 8, H - ph - 6, 384, ph, { holly: true });
    G.text(ctx, 'LEVEL ' + lv.num + ' - ' + lv.name.toUpperCase(), ox + 22, H - ph + 1, '#ffe9a8');
    G.text(ctx, 'KLOK ' + CLOCKS[GM.lvIndex], ox + 378, H - ph + 1, '#c8d4f0', { align: 'right' });
    lines.forEach((l, i) => G.text(ctx, l, ox + 22, H - ph + 13 + i * 9, '#ffffff'));
    if (GM.st > 40 && GM.t % 60 < 40) G.text(ctx, pressTxt(), W / 2, H - ph - 18, '#1a2a5a', { align: 'center', outline: '#f4f8ff' });
  }
};

/* ---------- spelen ---------- */
STATES.play = {
  update() {
    if (IN.pressed.pause) { GM.pauseMenu = makeMenu(['DOORGAAN', 'LEVEL OPNIEUW', 'GELUID AAN/UIT', 'STOPPEN'], 0); GM.go('pause'); SND.sfx('pause'); return; }
    worldUpdate(true, true);
    if (GM.state !== 'play') return;
    updateCamera();
    GM.bannerT++;
    // tijd
    if (!GM.cutscene && !GM.P.auto) {
      GM.timeLeft -= 1 / 30;
      if (GM.diff !== 'makkelijk') {
        if (GM.timeLeft <= 60 && !GM.hurry) { GM.hurry = true; SND.tempoMul = 1.15; bubble('Opschieten! Het is bijna tijd!', GM.P, 130, -14); SND.sfx('clock'); }
        if (GM.timeLeft <= 0) { GM.timeLeft = 0; GM.killPlayer('time'); return; }
      } else GM.timeLeft = Math.max(0, GM.timeLeft);
    }
    // bekende plekken in beeld
    const nm = BG.labelAt(GM.bg, GM.cam.x);
    if (nm && nm !== GM.labelName) { GM.labelName = nm; GM.labelT = 0; }
    GM.labelT++;
    // binnenlopen in de hal
    if (GM.enterT !== undefined) { GM.enterT++; if (GM.enterT > 70) { GM.enterT = undefined; GM.finished = true; GM.reached = 5; GM.go('ending'); } }
  },
  draw() {
    drawWorld();
    drawHUD();
    drawSignPanel();
    drawBanner();
    drawLabel();
    if (GM.enterT !== undefined) { ctx.fillStyle = `rgba(255,240,200,${clamp((GM.enterT - 20) / 50, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
  }
};

STATES.pause = {
  update() {
    if (IN.pressed.pause) { GM.go('play'); return; }
    const r = menuUpdate(GM.pauseMenu);
    if (r === 0) GM.go('play');
    else if (r === 1) { GM.heartsCarry = GM.maxHearts; GM.hornCarry = false; GM.loadLevel(false); updateCamera(true); GM.go('play'); }
    else if (r === 2) { SND.setMuted(!SND.muted); syncMute(); }
    else if (r === 3) GM.go('title');
  },
  draw() {
    drawWorld(); drawHUD();
    G.rect(ctx, 0, 0, W, H, 'rgba(6,10,30,0.6)');
    G.panel(ctx, W / 2 - 80, 50, 160, 104, { holly: true });
    G.text(ctx, 'PAUZE', W / 2, 60, '#ffe9a8', { align: 'center', scale: 2 });
    GM.pauseMenu.items[2] = SND.muted ? 'GELUID AANZETTEN' : 'GELUID UITZETTEN';
    menuDraw(GM.pauseMenu, W / 2, 84, { w: 140 });
  }
};

STATES.dying = {
  update() {
    const P = GM.P;
    if (GM.st > 24) { P.y += P.vy; P.vy += 0.28; }
    updateFx();
    if (GM.st > 120) {
      if (GM.diff === 'normaal') GM.lives--;
      if (GM.lives <= 0) { SND.sfx('gameover'); GM.go('gameover'); }
      else GM.go('retry');
    }
  },
  draw() {
    drawWorld(); drawHUD();
  }
};

const REASONS = { time: 'De tijd is om!', water: 'Plons! Hans viel in het ijskoude water.', fall: 'Oei, Hans viel in een gat.', hit: 'Au! Hans heeft geen hartjes meer.' };
STATES.retry = {
  update() {
    if ((GM.st > 50 && tapOrPress()) || GM.st > 240) {
      GM.heartsCarry = GM.maxHearts; GM.hornCarry = false;
      GM.loadLevel(true); updateCamera(true); GM.go('play');
    }
  },
  draw() {
    G.rect(ctx, 0, 0, W, H, '#0b1230');
    drawSnow(0);
    G.text(ctx, REASONS[GM.deathReason] || '', W / 2, 62, '#ffd8a0', { align: 'center' });
    ctx.drawImage(S.hans.idle0, W / 2 - 34, 92);
    if (GM.diff === 'normaal') G.text(ctx, 'x ' + GM.lives, W / 2 + 2, 104, '#ffffff', { scale: 2 });
    else G.text(ctx, 'NIET GETREURD!', W / 2 + 2, 104, '#8ae08a', { scale: 1 });
    G.text(ctx, GM.checkpoint ? 'JE GAAT VERDER BIJ DE HOORNBLAZER' : 'JE BEGINT OPNIEUW AAN DIT LEVEL', W / 2, 144, '#c8d4f0', { align: 'center' });
    if (GM.st > 50 && GM.t % 60 < 40) G.text(ctx, pressTxt(), W / 2, 180, '#ffffff', { align: 'center' });
  }
};

STATES.clear = {
  update() {
    worldUpdate(true, false);
    updateCamera();
    const T = GM.tally;
    if (GM.st > 80 && !T.done) {
      if (T.time > 0) {
        const n = Math.min(T.time, 3);
        T.time -= n; GM.score += n * 10; T.bonus += n * 10;
        if (GM.t % 3 === 0) SND.sfx('tick');
      } else { T.done = true; T.doneT = GM.st; }
    }
    if (T.done && GM.st - T.doneT > 30 && tapOrPress()) {
      SND.sfx('confirm');
      GM.heartsCarry = GM.P.hearts; GM.hornCarry = GM.P.horn;
      GM.mapFrom = GM.lvIndex; GM.lvIndex++; GM.checkpoint = null;
      GM.go('map');
    }
  },
  draw() {
    drawWorld(); drawHUD();
    if (GM.st < 40) return;
    const T = GM.tally;
    G.panel(ctx, W / 2 - 110, 40, 220, 112, { holly: true });
    G.text(ctx, GM.lv.name.toUpperCase() + ' GEHAALD!', W / 2, 50, '#ffe9a8', { align: 'center', scale: 2 });
    const rows = [
      ['TIJD OVER', String(T.time)],
      ['TIJDBONUS', '+' + T.bonus],
      ['STERREN DIT LEVEL', String(GM.levelStars)],
      ['KAARSJES AANGESTOKEN', GM.candlesLit + ' / ' + GM.candlesTotal],
      ['SCORE', String(GM.score)],
    ];
    rows.forEach((r, i) => { G.text(ctx, r[0], W / 2 - 96, 74 + i * 11, '#c8d4f0'); G.text(ctx, r[1], W / 2 + 96, 74 + i * 11, i === 4 ? '#ffe9a8' : '#ffffff', { align: 'right' }); });
    if (T.done && GM.t % 60 < 40) G.text(ctx, pressTxt(), W / 2, 160, '#ffffff', { align: 'center', outline: '#0a1026' });
  }
};

STATES.gameover = {
  update() { if (GM.st > 90 && tapOrPress()) { SND.sfx('confirm'); GM.go(GM.score > 0 ? 'name' : 'scores'); } },
  draw() {
    const camX = menuBackdrop('stad');
    drawSnow(camX);
    G.rect(ctx, 0, 0, W, H, 'rgba(6,10,30,0.55)');
    G.text(ctx, 'HELAAS!', W / 2, 50, '#ff8a8a', { align: 'center', scale: 3, shadow: '#5a1a1a' });
    G.text(ctx, 'HET KERSTFEEST BEGON ZONDER HANS...', W / 2, 86, '#ffffff', { align: 'center' });
    G.text(ctx, 'PROBEER HET NOG EENS, OF KIES MAKKELIJK.', W / 2, 98, '#c8d4f0', { align: 'center' });
    G.text(ctx, 'SCORE ' + GM.score, W / 2, 124, '#ffe9a8', { align: 'center', scale: 2 });
    if (GM.st > 90 && GM.t % 60 < 40) G.text(ctx, pressTxt(), W / 2, 170, '#ffffff', { align: 'center' });
  }
};

/* ---------- het feest in de Evenementenhal ---------- */
const ENDING = [
  'Precies om half twee stapt Hans de Evenementenhal binnen!',
  'Iedereen is er: de bewoners van de Baalderborg, vrijwilligers, familie en vrienden.',
  'Zelfs Koning Kou mag mee-feesten. Hij is nu een klein en vriendelijk sneeuwpopje.',
];
function buildHallInside() {
  // podium, spandoek en boom staan in het midden; muren en vloer lopen door tot de randen
  const ox = (W - 400) >> 1, mid = () => x.setTransform(1, 0, 0, 1, ox, 0), full = () => x.setTransform(1, 0, 0, 1, 0, 0);
  const c = G.mk(W, H), x = c.x;
  G.vgrad(x, 0, 0, W, H, [[0, '#1a1438'], [0.6, '#2a2050'], [1, '#3a2a50']], 5);
  // spanten en spots
  for (let i = 0; i < W; i += 40) { G.line(x, i, 0, i + 20, 22, '#3a3460', 1); G.line(x, i + 40, 0, i + 20, 22, '#3a3460', 1); }
  G.rect(x, 0, 22, W, 2, '#3a3460');
  // achterwand met gordijn
  G.rect(x, 0, 60, W, 100, '#4a2030');
  for (let i = 0; i < W; i += 6) G.rect(x, i, 60, 2, 100, '#5a2a3a');
  // spandoek
  mid();
  G.rect(x, 90, 30, 220, 20, '#c8283a'); G.rect(x, 90, 30, 220, 2, '#ffd23a'); G.rect(x, 90, 48, 220, 2, '#ffd23a');
  G.text(x, 'KERSTFEEST BAALDERBORG', 200, 36, '#ffffff', { align: 'center', shadow: '#6a0a10' });
  // slingers
  full();
  for (let t = 0; t <= 1; t += 0.01) { G.px(x, t * W, 14 + Math.sin(t * Math.PI * 6) * 6, '#2f8a3e'); }
  // podium
  mid();
  G.rect(x, 196, 150, 204 + ox, 14, '#6a3a22'); G.rect(x, 196, 150, 204 + ox, 2, '#9a6a3a');
  for (let i = 200; i < 400 + ox; i += 12) G.rect(x, i, 153, 1, 11, '#5a2e1a');
  // kerstboom op het podium
  pine(x, 360, 150, 80, { lights: false, dark: '#174a2a', mid: '#1e5a34', light: '#2a6a40', snow: '#2a6a40', snow2: '#1e5a34' });
  // katheder
  G.rect(x, 288, 126, 16, 24, '#5a3420'); G.rect(x, 286, 124, 20, 3, '#7a4a2a');
  // vloer
  full();
  G.rect(x, 0, 160, W, 64, '#5a4a40');
  for (let i = 0; i < W; i += 16) G.rect(x, i, 160, 1, 64, '#4a3a32');
  for (let j = 164; j < H; j += 8) G.rect(x, 0, j, W, 1, '#4e3e36');
  return c;
}
const GUESTS = [];
for (let i = 0; i < 26; i++) GUESTS.push({ x: 8 + (i % 13) * 17 + (i >= 13 ? 8 : 0), y: i >= 13 ? 206 : 188, col: ['#2a3a6a', '#6a2a3a', '#2a5a3a', '#5a4a2a', '#4a2a5a', '#3a5a6a'][i % 6], skin: ['#f2b48c', '#d89a70', '#f0c0a0', '#e8b090'][i % 4], hair: ['#e8e8f0', '#c8c8d0', '#4a3424', '#8a6a4a', '#e8e0d0'][i % 5], wheel: i % 7 === 3, ph: Math.random() * 6 });

STATES.ending = {
  update() {
    if (GM.st === 1) { GM.confetti = []; GM.endPhase = 0; }
    if (GM.st % 4 === 0 && GM.st > 260) GM.confetti.push({ x: Math.random() * W, y: -4, vy: 0.6 + Math.random() * 0.6, col: ['#ffd23a', '#e2283a', '#4ab0ff', '#4aff7a', '#ffffff'][Math.floor(Math.random() * 5)], ph: Math.random() * 6 });
    for (const c of GM.confetti) { c.y += c.vy; c.x += Math.sin(GM.st * 0.05 + c.ph) * 0.5; }
    GM.confetti = GM.confetti.filter(c => c.y < H);
    if (GM.st === 260) { SND.sfx('win'); GM.score += GM.diff === 'makkelijk' ? 2000 : 5000; }
    if (GM.st > 420 && tapOrPress()) { SND.sfx('confirm'); GM.go('name'); }
  },
  draw() {
    if (!GM.hallInside || GM.hallInside.width !== W) GM.hallInside = buildHallInside();
    ctx.drawImage(GM.hallInside, 0, 0);
    const ox = (W - 400) >> 1;
    ctx.save(); ctx.translate(ox, 0);
    // twinkelende lampjes in de boom
    for (let i = 0; i < 24; i++) { const f = G.hash(i, 2, 7), yy = 76 + f * 66, xx = 360 + (G.hash(i, 3, 7) - 0.5) * 50 * ((yy - 70) / 80); if (Math.sin(GM.st * 0.1 + i) > -0.2) G.px(ctx, xx, yy, LIGHT_COLS[i % 6]); }
    G.rect(ctx, 358, 68, 5, 5, '#ffe680');
    // spot op Hans
    const hx = Math.min(250, -20 + GM.st * 1.3);
    ctx.fillStyle = 'rgba(255,240,190,0.12)';
    ctx.beginPath(); ctx.moveTo(hx + 4, 0); ctx.lineTo(hx + 26, 0); ctx.lineTo(hx + 44, 152); ctx.lineTo(hx - 14, 152); ctx.fill();
    // Koning Kou viert mee in de zaal, links naast het podium (niet erop)
    if (GM.st > 150) { const kk = S.bossFrame('happy', 0.3)[0]; ctx.drawImage(kk, 172, 178 - kk.height); }
    // gasten (ruggen naar ons toe)
    for (const g of GUESTS) {
      const bob = Math.round(Math.sin(GM.st * 0.08 + g.ph) * (GM.st > 260 ? 2 : 0.6));
      if (g.wheel) { G.rect(ctx, g.x - 2, g.y + 4, 16, 3, '#2a2a34'); G.ellipse(ctx, g.x + 1, g.y + 9, 4, 4, '#1a1a24'); G.ellipse(ctx, g.x + 11, g.y + 9, 4, 4, '#1a1a24'); }
      G.rect(ctx, g.x, g.y - 6 + bob, 12, 12, g.col);
      G.ellipse(ctx, g.x + 6, g.y - 10 + bob, 5, 5, g.hair);
      if (GM.st > 260 && Math.floor(GM.st / 20 + g.ph) % 2 === 0) { G.rect(ctx, g.x - 2, g.y - 14 + bob, 2, 6, g.col); G.rect(ctx, g.x - 2, g.y - 16 + bob, 2, 2, g.skin); }
    }
    // Hans op het podium
    const walking = hx < 250;
    const pose = walking ? 'walk' + (Math.floor(GM.st / 7) % 4) : (GM.st > 260 ? (Math.floor(GM.st / 24) % 2 ? 'win' : 'happy') : 'idle0');
    ctx.drawImage(S.hans[pose], Math.round(hx), 119);
    ctx.restore();
    // confetti
    for (const c of GM.confetti || []) G.rect(ctx, c.x, c.y, 2, 2, c.col);
    // teksten
    const idx = Math.min(ENDING.length - 1, Math.floor(GM.st / 90));
    if (GM.st < 270) {
      const lines = G.wrap(ENDING[idx], 50);
      G.panel(ctx, 40, 4, W - 80, 14 + lines.length * 9);
      lines.forEach((l, i) => G.text(ctx, l, W / 2, 10 + i * 9, '#ffffff', { align: 'center' }));
    } else {
      G.rect(ctx, 0, 54, W, 48, 'rgba(10,8,30,0.6)');
      G.text(ctx, 'VROLIJK KERSTFEEST', W / 2, 58, '#ffd23a', { align: 'center', scale: 3, shadow: '#8a1a1a' });
      G.text(ctx, 'EN EEN GEZEGEND 2027!', W / 2, 84, '#ffffff', { align: 'center', scale: 2, shadow: '#1a1a4a' });
      if (GM.st > 330) {
        const px = ox + 244, py = 170;
        G.panel(ctx, px, py, 150, 46, { holly: true });
        G.text(ctx, 'EINDSCORE ' + GM.score, px + 75, py + 7, '#ffe9a8', { align: 'center' });
        G.text(ctx, 'STERREN ' + GM.stars + ' - ' + GM.diff.toUpperCase(), px + 75, py + 18, '#ffffff', { align: 'center' });
        G.text(ctx, 'PRECIES OP TIJD!', px + 75, py + 29, '#8ae08a', { align: 'center' });
      }
      if (GM.st > 420 && GM.t % 60 < 40) G.text(ctx, pressTxt(), W / 2, 108, '#ffffff', { align: 'center', outline: '#0a1026' });
    }
    if (GM.st < 30) { ctx.fillStyle = `rgba(255,240,200,${1 - GM.st / 30})`; ctx.fillRect(0, 0, W, H); }
  }
};

/* ---------- naam invoeren ---------- */
STATES.name = {
  update() { },
  draw() {
    const camX = menuBackdrop('stad');
    drawSnow(camX);
    G.text(ctx, 'JE SCORE: ' + GM.score, W / 2 + 1, 27, '#0a1026', { align: 'center', scale: 2 });
    G.text(ctx, 'JE SCORE: ' + GM.score, W / 2, 26, '#ffd23a', { align: 'center', scale: 2, shadow: '#8a1a1a' });
  }
};
async function submitName(skip) {
  if (GM.state !== 'name') return;
  const inp = document.getElementById('nameIn');
  const name = inp.value;
  inp.blur();
  setTimeout(() => { scrollTo(0, 0); fitSoon(); }, 60);
  if (!skip && name.trim()) {
    const reached = GM.finished ? 5 : GM.reached;
    GM.go('scores');
    GM.sending = true;
    const e = await SB.submit(name, GM.score, GM.diff, reached, !!GM.finished);
    GM.sending = false;
    GM.highlight = { name: e.name, score: e.score, diff: GM.diff };
    GM.scoreTab = GM.diff;
  } else GM.go('scores');
}
document.getElementById('nameBox').addEventListener('submit', ev => { ev.preventDefault(); submitName(false); });
document.getElementById('nameSkip').addEventListener('click', () => submitName(true));
document.getElementById('nameIn').addEventListener('keydown', ev => { if (ev.key === 'Escape') submitName(true); ev.stopPropagation(); });

/* ---------- topscores ---------- */
STATES.scores = {
  update() {
    if (GM.st > 20 && tapOrPress()) { SND.sfx('confirm'); GM.finished = false; GM.go('title'); }
    if (IN.pressed.pause) GM.go('title');
  },
  draw() {
    const camX = menuBackdrop('stad');
    drawSnow(camX);
    G.text(ctx, 'TOPSCORES', W / 2, 8, '#ffd23a', { align: 'center', scale: 2, shadow: '#8a1a1a' });
    ['makkelijk', 'normaal'].forEach((d, k) => {
      const x = Math.round(W / 2) - 188 + k * 194, y = 28, w = 182;
      G.panel(ctx, x, y, w, 164, { holly: k === 0 });
      G.text(ctx, d.toUpperCase(), x + w / 2, y + 7, d === 'makkelijk' ? '#8ae08a' : '#ffb06a', { align: 'center' });
      const list = SB.lists[d];
      if (!list) { G.text(ctx, 'LADEN...', x + w / 2, y + 70, '#c8d4f0', { align: 'center' }); return; }
      if (!list.length) G.text(ctx, 'NOG GEEN SCORES', x + w / 2, y + 70, '#c8d4f0', { align: 'center' });
      list.slice(0, 10).forEach((s, i) => {
        const hl = GM.highlight && GM.highlight.diff === d && GM.highlight.name === s.name && GM.highlight.score === s.score;
        const col = hl ? (GM.t % 30 < 20 ? '#ffe680' : '#ffffff') : (i < 3 ? '#ffe9a8' : '#ffffff');
        const yy = y + 21 + i * 13;
        G.text(ctx, String(i + 1).padStart(2, ' ') + '.', x + 8, yy, '#a8b4d8');
        G.text(ctx, String(s.name).toUpperCase().slice(0, 12), x + 28, yy, col);
        G.text(ctx, String(s.score), x + w - 22, yy, col, { align: 'right' });
        if (s.finished) ctx.drawImage(S.star[0], x + w - 18, yy - 3);
      });
      if (SB.online[d] === false) G.text(ctx, '(ALLEEN OP DIT APPARAAT)', x + w / 2, y + 154, '#8a9ab8', { align: 'center' });
    });
    G.text(ctx, GM.sending ? 'SCORE VERSTUREN...' : '* = HANS WAS OP TIJD OP HET FEEST', W / 2, 198, '#c8d4f0', { align: 'center', outline: '#0a1026' });
    if (GM.st > 20 && GM.t % 60 < 40) G.text(ctx, pressTxt(), W / 2, 210, '#ffffff', { align: 'center', outline: '#0a1026' });
  }
};

/* ---------- uitleg ---------- */
STATES.help = {
  update() {
    if (GM.st > 10 && (tapOrPress() || IN.pressed.right)) { SND.sfx('confirm'); GM.helpPage++; GM.st = 0; if (GM.helpPage > 1) GM.go('title'); }
    if (IN.pressed.pause) GM.go('title');
  },
  draw() {
    const camX = menuBackdrop();
    drawSnow(camX);
    const ox = (W - 400) >> 1;
    G.panel(ctx, ox + 8, 6, 384, 196, { holly: true });
    ctx.save(); ctx.translate(ox, 0);
    const ln = (img, x, y, a, b, c, sc = 1) => {
      if (img) { const iw = Math.round(img.width * sc), ih = Math.round(img.height * sc); ctx.drawImage(img, x + Math.round((22 - iw) / 2), y + 6 - Math.round(ih / 2), iw, ih); }
      G.text(ctx, a, x + 26, y, '#ffe9a8'); if (b) G.text(ctx, b, x + 26, y + 9, '#ffffff'); if (c) G.text(ctx, c, x + 26, y + 18, '#ffffff');
    };
    if (GM.helpPage === 0) {
      G.text(ctx, 'ZO SPEEL JE', 200, 13, '#ffd23a', { align: 'center', scale: 2 });
      const k = IN.touch;
      G.text(ctx, k ? 'KNOPPEN < >  LOPEN' : 'PIJLTJES < >  OF  A / D   LOPEN', 24, 36, '#ffffff');
      G.text(ctx, k ? 'KNOP A  SPRINGEN (LANGER = HOGER)' : 'SPATIE / Z / PIJL OMHOOG   SPRINGEN (LANGER = HOGER)', 24, 47, '#ffffff');
      G.text(ctx, k ? 'KNOP B  BLAZEN OP DE MIDWINTERHOORN' : 'X / C   BLAZEN OP DE MIDWINTERHOORN', 24, 58, '#ffffff');
      if (!k) G.text(ctx, 'P / ESC   PAUZE        M   GELUID AAN/UIT', 24, 69, '#ffffff');
      ln(S.gift[0], 24, 88, 'CADEAU: STOOT ER MET JE HOOFD TEGEN', 'ER ZIT ALTIJD IETS LEUKS IN');
      ln(S.star[0], 24, 112, 'STERREN: 50 STERREN = EXTRA LEVEN', '');
      ln(S.candle[1], 24, 130, 'KAARSJES: LOOP ERLANGS OM ZE AAN TE STEKEN', 'ALLEMAAL AAN? DAN KRIJG JE EEN GROTE BONUS');
      ln(S.blazer[0], 14, 160, '   MIDWINTERHOORNBLAZER: HIER GA JE VERDER', '   ALS HET EVEN MISGAAT');
    } else {
      G.text(ctx, 'VRIENDEN EN VIJANDEN', 200, 13, '#ffd23a', { align: 'center', scale: 2 });
      ln(S.goose[0][0], 16, 32, 'GANS', 'SPRING EROP');
      ln(S.hedge[0][0], 16, 54, 'EGEL: PRIKT!', 'SPRING EROVERHEEN');
      ln(S.snowman[0][0], 16, 76, 'SNEEUWPOP', 'GOOIT MET SNEEUW.', 'TWEE KEER OPSPRINGEN!', 0.8);
      ln(S.crow[0][0], 16, 106, 'KRAAI', 'SPRING EROP');
      ln(S.sheep[0][0], 16, 128, 'SCHAAP', 'EEN TRAMPOLINE!', '', 0.85);
      ln(S.tractor[0][0], 16, 150, 'TREKKER', 'SPRING EROVERHEEN', '', 0.46);
      ln(S.holly, 16, 172, 'HULST: PRIKT!', 'NIET AANKOMEN');
      ln(S.horn, 204, 34, 'MIDWINTERHOORN', 'VERJAAGT VIJANDEN');
      ln(S.knieper, 204, 58, 'KNIEPERTJE', '+1 HARTJE');
      ln(S.weg, 204, 80, 'KRENTENWEGGE', 'EXTRA LEVEN');
      ln(S.bell, 204, 102, 'BEL', 'EXTRA TIJD');
      ln(S.mug, 204, 124, 'WARME CHOCOMEL', 'EVEN ONOVERWINNELIJK');
      ln(S.bossFrame('angry', 0.3)[0], 204, 154, 'KONING KOU', 'SPRING OP ZIJN HOOFD', 'ALS HIJ DUIZELIG IS');
    }
    ctx.restore();
    if (GM.t % 60 < 40) G.text(ctx, (IN.touch ? 'TIK' : 'SPATIE') + ' = ' + (GM.helpPage === 0 ? 'VOLGENDE' : 'TERUG'), W / 2, 210, '#ffffff', { align: 'center', outline: '#0a1026' });
  }
};

/* ---------- knoppen boven in beeld ---------- */
function syncMute() { KN.sync(); }
document.getElementById('btnMute').addEventListener('click', e => { SND.init(); SND.setMuted(!SND.muted); syncMute(); toast(SND.muted ? 'GELUID UIT' : 'GELUID AAN'); e.currentTarget.blur(); });
document.getElementById('btnPause').addEventListener('click', e => { SND.init(); IN.press('pause'); e.currentTarget.blur(); });
document.getElementById('btnFull').addEventListener('click', e => {
  e.currentTarget.blur();
  // een iPhone laat een website niet zelf schermvullend worden: als app op het beginscherm wel
  if (!KN.toggleFull()) {
    const ios = /iPhone|iPod/.test(navigator.userAgent);
    toast(ios ? 'TIP: DEEL-KNOP > ZET OP BEGINSCHERM' : 'VOLLEDIG SCHERM KAN HIER NIET', ios ? 300 : 120);
  }
  setTimeout(fitSoon, 150);
});
for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => { KN.sync(); fitSoon(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && GM.state === 'play') { GM.pauseMenu = makeMenu(['DOORGAAN', 'LEVEL OPNIEUW', 'GELUID AAN/UIT', 'STOPPEN'], 0); GM.go('pause'); }
});

/* ---------- hoofdlus ---------- */
function step() {
  IN.update();
  if (IN.pressed.mute) { SND.setMuted(!SND.muted); syncMute(); toast(SND.muted ? 'GELUID UIT' : 'GELUID AAN'); }
  if (SND.ctx && GM.wantSong !== SND.songName) { if (GM.wantSong) SND.play(GM.wantSong); else SND.stop(); }
  GM.t++; GM.st++;
  updateSnow();
  STATES[GM.state].update();
  if (GM.toast) { GM.toast.t++; if (GM.toast.t > GM.toast.dur) GM.toast = null; }
  IN.endFrame();
}
function render() {
  KN.mode(GM.state);
  STATES[GM.state].draw();
  if (GM.toast) {
    const w = G.textW(GM.toast.text) + 14;
    G.panel(ctx, (W - w) / 2, H - 40, w, 16);
    G.text(ctx, GM.toast.text, W / 2, H - 35, '#ffffff', { align: 'center' });
  }
}
let acc = 0, last = performance.now();
function frame(now) {
  acc += Math.min(100, now - last); last = now;
  let n = 0;
  while (acc >= 1000 / 60 && n < 4) { step(); acc -= 1000 / 60; n++; }
  if (n) render();
  requestAnimationFrame(frame);
}

S.build();
KN.build();
IN.onmode = fitSoon;
IN.setupNoZoom();
IN.setupTouch();
IN.setupCanvas(cv);
syncMute();
if (PARAMS.get('diff')) GM.diff = PARAMS.get('diff') === 'makkelijk' ? 'makkelijk' : 'normaal';
GM.go('title');
fit();
if (PARAMS.get('level')) GM.newGame(GM.diff);
requestAnimationFrame(frame);
