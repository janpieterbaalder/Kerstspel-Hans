'use strict';
/* =========================================================
   Knoppen in pixelstijl
   - aanraakknoppen: pijlkruis (lopen), A (springen), B (hoorn)
   - knopjes in beeld: pauze, geluid, volledig scherm
   Alles wordt met dezelfde pixeltekenaar gemaakt als het spel.
   ========================================================= */
const KN = { url: {} };

const knUrl = c => 'url("' + c.toDataURL() + '")';

// pijlkruis zoals op een oude spelcomputer; links en rechts kun je indrukken
function knDpad(press) {
  const c = G.mk(41, 27), x = c.x;
  const out = '#0c0c12', body = '#383844', hi = '#666674', lo = '#1e1e26', sunk = '#26262e';
  // schaduw
  G.rect(x, 2, 8, 38, 12, 'rgba(0,0,0,0.3)'); G.rect(x, 16, 1, 10, 26, 'rgba(0,0,0,0.3)');
  // rand
  G.rect(x, 1, 7, 38, 1, out); G.rect(x, 0, 8, 40, 10, out); G.rect(x, 1, 18, 38, 1, out);
  G.rect(x, 15, 0, 10, 1, out); G.rect(x, 14, 1, 12, 24, out); G.rect(x, 15, 25, 10, 1, out);
  // kruis
  G.rect(x, 1, 8, 38, 10, body); G.rect(x, 15, 1, 10, 24, body);
  // licht van boven, schaduw onder
  G.rect(x, 15, 1, 10, 1, hi); G.rect(x, 15, 1, 1, 7, hi);
  G.rect(x, 1, 8, 14, 1, hi); G.rect(x, 25, 8, 14, 1, hi); G.rect(x, 1, 8, 1, 10, hi);
  G.rect(x, 1, 17, 14, 1, lo); G.rect(x, 25, 17, 14, 1, lo); G.rect(x, 38, 8, 1, 10, lo);
  G.rect(x, 15, 24, 10, 1, lo); G.rect(x, 24, 1, 1, 7, lo); G.rect(x, 24, 18, 1, 7, lo);
  // ingedrukte kant zakt in
  if (press === 'left') { G.rect(x, 1, 8, 13, 10, sunk); G.rect(x, 1, 8, 13, 1, lo); }
  if (press === 'right') { G.rect(x, 26, 8, 13, 10, sunk); G.rect(x, 26, 8, 13, 1, lo); }
  // kuiltje in het midden
  G.ellipse(x, 20, 13, 4, 4, lo); G.ellipse(x, 20, 13, 3, 3, '#2c2c36');
  // pijlen
  const arrow = (dir, col) => {
    const cols = dir < 0 ? [4, 5, 6, 7] : [35, 34, 33, 32];
    cols.forEach((px, i) => { G.rect(x, px, 12 - i, 1, 2 + i * 2, col); G.px(x, px, 13 + i + 1, lo); });
  };
  arrow(-1, press === 'left' ? '#ffd23a' : '#a4a4b2');
  arrow(1, press === 'right' ? '#ffd23a' : '#a4a4b2');
  // stompjes boven en onder (doen niets)
  G.rect(x, 19, 3, 2, 1, '#50505c'); G.rect(x, 18, 4, 4, 1, '#50505c');
  G.rect(x, 18, 21, 4, 1, '#50505c'); G.rect(x, 19, 22, 2, 1, '#50505c');
  return c;
}

// ronde knop met letter erin en uitleg eronder
function knRound(letter, label, pal, pressed) {
  const c = G.mk(38, 36), x = c.x, p = pressed ? 1 : 0;
  G.ellipse(x, 20, 14, 11, 11, 'rgba(0,0,0,0.35)');
  G.ellipse(x, 19, 12 + p, 11, 11, '#0c0c12');
  G.ellipse(x, 19, 12 + p, 10, 10, pal.dark);
  G.ellipse(x, 19, 11 + p, 9, 9, pressed ? pal.mid : pal.base);
  if (!pressed) { G.ellipse(x, 15, 7, 3.5, 2, pal.light); G.px(x, 23, 5, pal.light); }
  G.text(x, letter, 19, 8 + p, '#fff6e6', { align: 'center', shadow: pal.dark });
  G.text(x, label, 19, 27, '#fff2d0', { align: 'center', outline: '#0a1026' });
  return c;
}

// klein knopje in dezelfde stijl als de tekstvakken van het spel
function knTop(icon) {
  const c = G.mk(16, 16), x = c.x, ink = '#ffe9a8';
  G.panel(x, 0, 0, 14, 14);
  const speaker = () => { G.rect(x, 3, 6, 2, 3, ink); G.rect(x, 5, 5, 1, 5, ink); G.rect(x, 6, 4, 1, 7, ink); };
  if (icon === 'pause') { G.rect(x, 4, 4, 2, 6, ink); G.rect(x, 8, 4, 2, 6, ink); }
  else if (icon === 'sound') { speaker(); G.rect(x, 8, 6, 1, 3, ink); G.px(x, 9, 4, ink); G.rect(x, 10, 5, 1, 5, ink); G.px(x, 9, 10, ink); }
  else if (icon === 'mute') { speaker(); for (let i = 0; i < 4; i++) { G.px(x, 8 + i, 5 + i, '#ff6a6a'); G.px(x, 11 - i, 5 + i, '#ff6a6a'); } }
  else if (icon === 'full') {
    G.rect(x, 3, 3, 3, 1, ink); G.rect(x, 3, 4, 1, 2, ink); G.rect(x, 8, 3, 3, 1, ink); G.rect(x, 10, 4, 1, 2, ink);
    G.rect(x, 3, 10, 3, 1, ink); G.rect(x, 3, 8, 1, 2, ink); G.rect(x, 8, 10, 3, 1, ink); G.rect(x, 10, 8, 1, 2, ink);
  } else if (icon === 'unfull') {
    G.rect(x, 3, 5, 3, 1, ink); G.rect(x, 5, 3, 1, 2, ink); G.rect(x, 8, 5, 3, 1, ink); G.rect(x, 8, 3, 1, 2, ink);
    G.rect(x, 3, 8, 3, 1, ink); G.rect(x, 5, 9, 1, 2, ink); G.rect(x, 8, 8, 3, 1, ink); G.rect(x, 8, 9, 1, 2, ink);
  }
  return c;
}

KN.build = function () {
  const RED = { base: '#d42a3a', mid: '#a81e2c', dark: '#6e0a16', light: '#ff8a92' };
  const GOLD = { base: '#e8a820', mid: '#c08414', dark: '#6e4206', light: '#ffe48a' };
  const u = KN.url;
  u.dpad = knUrl(knDpad('')); u.dpadL = knUrl(knDpad('left')); u.dpadR = knUrl(knDpad('right'));
  u.jump = knUrl(knRound('A', 'SPRING', RED, false)); u.jumpOn = knUrl(knRound('A', 'SPRING', RED, true));
  u.horn = knUrl(knRound('B', 'HOORN', GOLD, false)); u.hornOn = knUrl(knRound('B', 'HOORN', GOLD, true));
  for (const k of ['pause', 'sound', 'mute', 'full', 'unfull']) u[k] = knUrl(knTop(k));
  KN.dpad = document.getElementById('dpad');
  KN.btn = { jump: document.querySelector('[data-k="jump"]'), horn: document.querySelector('[data-k="horn"]') };
  KN.top = { pause: document.getElementById('btnPause'), mute: document.getElementById('btnMute'), full: document.getElementById('btnFull') };
  KN.top.pause.style.backgroundImage = u.pause;
  KN.setPressed({});
  KN.sync();
};

// welke aanraakknoppen zijn ingedrukt?
KN.setPressed = function (on) {
  const u = KN.url;
  const d = on.left ? u.dpadL : (on.right ? u.dpadR : u.dpad);
  if (KN.dpad.style.backgroundImage !== d) KN.dpad.style.backgroundImage = d;
  for (const k of ['jump', 'horn']) {
    const img = on[k] ? u[k + 'On'] : u[k];
    if (KN.btn[k].style.backgroundImage !== img) KN.btn[k].style.backgroundImage = img;
  }
};

/* ---------- volledig scherm ---------- */
KN.isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
KN.canFull = () => { const el = document.documentElement; return !!(el.requestFullscreen || el.webkitRequestFullscreen); };
// al als app vanaf het beginscherm geopend? dan is het beeld al zo groot als het kan
KN.isApp = () => !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches));
KN.toggleFull = function () {
  const d = document, el = d.documentElement;
  if (KN.isFull()) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return true; }
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!req) return false;
  // op Android ook liggend vastzetten (kan pas als het beeld al volledig is)
  const lock = () => { try { screen.orientation.lock('landscape').catch(() => { }); } catch (_) { } };
  try {
    const p = req.call(el, { navigationUI: 'hide' });
    if (p && p.then) p.then(lock, () => { }); else setTimeout(lock, 300);
  } catch (_) { return false; }
  return true;
};

// knopjes tonen zoals de toestand nu is
KN.sync = function () {
  const u = KN.url, t = KN.top;
  t.mute.style.backgroundImage = SND.muted ? u.mute : u.sound;
  t.mute.setAttribute('aria-label', SND.muted ? 'Geluid aanzetten' : 'Geluid uitzetten');
  t.full.style.backgroundImage = KN.isFull() ? u.unfull : u.full;
  t.full.hidden = KN.isApp();
};

/* ---------- welke knoppen horen bij deze toestand? ---------- */
// aanraakknoppen alleen tijdens het spelen; in de menu's tik je gewoon op het scherm
KN.mode = function (state) {
  if (state === KN.state) return;
  KN.state = state;
  const ingame = ['play', 'dying', 'clear'].includes(state);
  if (document.body.classList.contains('ingame') !== ingame) {
    document.body.classList.toggle('ingame', ingame);
    if (!ingame && IN.releaseTouch) IN.releaseTouch();
  }
  KN.placeTop(['play', 'pause', 'clear', 'dying'].includes(state));
};

/* ---------- plaats en grootte ---------- */
// pixels per knop-pixel voor de aanraakknoppen
KN.scale = vs => Math.min(vs.w, vs.h) >= 600 ? 4 : 3;
// zoveel ruimte hebben de aanraakknoppen nodig als ze onder het beeld staan
KN.padH = k => 45 * k + 28;

KN.layout = function (v) {
  KN.view = v;
  document.documentElement.style.setProperty('--k', v.k);
  KN.hud = null;
  KN.placeTop(KN.hudMode);
};

// in het spel staan de knopjes in de balk bovenin, tussen de score en de klok;
// in de menu's in de hoek rechtsboven
KN.placeTop = function (hud) {
  KN.hudMode = hud;
  const v = KN.view;
  if (!v || KN.hud === hud) return;
  KN.hud = hud;
  const t = KN.top;
  t.pause.hidden = !hud;
  const list = [t.pause, t.mute, t.full].filter(b => !b.hidden);
  const kt = Math.max(2.4, v.s), size = 16 * kt, gap = 2 * kt;
  let xr = v.left + (hud ? W - 54 : W - 1) * v.s;
  let top = v.top + (hud ? Math.max(0, (23 * v.s - 15 * kt) / 2) : 2 * v.s);
  // telefoon rechtop: het beeld is klein, dan staan de knopjes erboven
  if (v.above) { xr = v.vw - v.sr - 6; top = Math.max(1, v.top - size - 1); }
  for (let i = list.length - 1; i >= 0; i--) {
    const b = list[i];
    xr -= size;
    Object.assign(b.style, { left: Math.round(xr) + 'px', top: Math.round(top) + 'px', width: Math.round(size) + 'px', height: Math.round(size) + 'px' });
    xr -= gap;
  }
};
