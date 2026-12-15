'use strict';
/* =========================================================
   Besturing: toetsenbord, aanraakknoppen en gamepad
   ========================================================= */
const IN = {
  held: { left: false, right: false, up: false, down: false, jump: false, horn: false },
  pressed: {},
  touch: false,
  _keys: {}, _touch: { left: false, right: false, jump: false, horn: false }, _pad: {},
  taps: [],
};

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'jump', KeyZ: 'jump', KeyK: 'jump',
  KeyX: 'horn', KeyC: 'horn', KeyJ: 'horn', ShiftLeft: 'horn', ShiftRight: 'horn',
  Enter: 'confirm', NumpadEnter: 'confirm', Escape: 'pause', KeyP: 'pause', KeyM: 'mute',
};

IN.press = function (a) { IN.pressed[a] = true; };

window.addEventListener('keydown', e => {
  if (IN.typing) return;
  const a = KEYMAP[e.code];
  if (!a) return;
  e.preventDefault();
  SND.init();
  if (!IN._keys[a]) IN.press(a);
  IN._keys[a] = true;
});
window.addEventListener('keyup', e => {
  if (IN.typing) return;
  const a = KEYMAP[e.code];
  if (a) { IN._keys[a] = false; e.preventDefault(); }
});
window.addEventListener('blur', () => { IN._keys = {}; for (const k in IN._touch) IN._touch[k] = false; });

IN.setupTouch = function () {
  const root = document.getElementById('touch');
  const btns = root.querySelectorAll('[data-k]');
  const active = new Map(); // pointerId -> action
  const dpad = document.getElementById('dpad');
  const set = (a, v) => { if (v && !IN._touch[a]) IN.press(a); IN._touch[a] = v; };
  const refresh = () => {
    const now = { left: false, right: false, jump: false, horn: false };
    for (const a of active.values()) now[a] = true;
    for (const k in now) set(k, now[k]);
    btns.forEach(b => b.classList.toggle('on', !!now[b.dataset.k]));
  };
  const actionAt = (x, y) => {
    const r = dpad.getBoundingClientRect();
    if (x >= r.left - 20 && x <= r.right + 20 && y >= r.top - 30 && y <= r.bottom + 20) return x < r.left + r.width / 2 ? 'left' : 'right';
    for (const b of btns) {
      if (b.dataset.k === 'left' || b.dataset.k === 'right') continue;
      const q = b.getBoundingClientRect();
      if (x >= q.left - 8 && x <= q.right + 8 && y >= q.top - 8 && y <= q.bottom + 8) return b.dataset.k;
    }
    return null;
  };
  const down = e => {
    e.preventDefault();
    SND.init();
    IN.touch = true; document.body.classList.add('touchmode');
    const a = actionAt(e.clientX, e.clientY);
    if (a) { active.set(e.pointerId, a); if (a === 'jump') IN.press('confirm'); refresh(); }
    try { root.setPointerCapture(e.pointerId); } catch (_) { }
  };
  const move = e => {
    if (!active.has(e.pointerId)) return;
    const a = actionAt(e.clientX, e.clientY);
    const cur = active.get(e.pointerId);
    if ((cur === 'left' || cur === 'right') && (a === 'left' || a === 'right') && a !== cur) { active.set(e.pointerId, a); refresh(); }
  };
  const up = e => { active.delete(e.pointerId); refresh(); };
  root.addEventListener('pointerdown', down);
  root.addEventListener('pointermove', move);
  root.addEventListener('pointerup', up);
  root.addEventListener('pointercancel', up);
  root.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('touchstart', () => { IN.touch = true; document.body.classList.add('touchmode'); }, { passive: true });
};

// tikken/klikken op het spelscherm (voor menu's)
IN.setupCanvas = function (canvas) {
  canvas.addEventListener('pointerdown', e => {
    SND.init();
    const r = canvas.getBoundingClientRect();
    IN.taps.push({ x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H });
  });
};

IN.update = function () {
  // gamepad
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const p = {};
  for (const gp of pads) {
    if (!gp) continue;
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
    const b = i => gp.buttons[i] && gp.buttons[i].pressed;
    p.left = p.left || ax < -0.4 || b(14); p.right = p.right || ax > 0.4 || b(15);
    p.up = p.up || ay < -0.5 || b(12); p.down = p.down || ay > 0.5 || b(13);
    p.jump = p.jump || b(0) || b(1); p.horn = p.horn || b(2) || b(3) || b(5);
    p.confirm = p.confirm || b(9) || b(0); p.pause = p.pause || b(9) || b(8);
  }
  for (const k of ['left', 'right', 'up', 'down', 'jump', 'horn', 'confirm', 'pause']) {
    if (p[k] && !IN._pad[k]) { IN.press(k); SND.init(); }
    IN._pad[k] = !!p[k];
  }
  for (const k in IN.held) IN.held[k] = !!(IN._keys[k] || IN._touch[k] || IN._pad[k]);
  if (IN.pressed.jump && !IN._keys.confirm) { /* spring telt ook als bevestigen in menu's */ }
};
IN.endFrame = function () { IN.pressed = {}; IN.taps.length = 0; };
