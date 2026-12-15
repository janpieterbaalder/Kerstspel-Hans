'use strict';
/* =========================================================
   Sprites: Hans, vijanden, voorwerpen, tegels
   Alles wordt bij het opstarten pixel voor pixel opgebouwd.
   ========================================================= */
const S = {};

/* ---------------- Hans ---------------- */
const HC = {
  skin: '#f2b48c', skinHi: '#ffdcc0', skinSh: '#d4876a', skinDk: '#b0644c', cheek: '#ec8e7c',
  glass: '#16101a', lens: '#f9d3b8', glint: '#ffffff', eye: '#2b1d1a', mouth: '#963630', brow: '#b9876a',
  sw: '#c4552b', swHi: '#e57d48', swSh: '#93391b', swDk: '#6a2712',
  shirt: '#eef2f8', check: '#5d78b0',
  pants: '#2a3454', pantsHi: '#3e4c78', pantsSh: '#1b2238',
  shoe: '#3b2418', shoeHi: '#6a4430', ol: '#1c1018'
};

function hansHead(pb, ox, oy, face) {
  const cx = 10.5 + ox, cy = 8.5 + oy;
  pb.ellipse(cx, cy, 5.6, 6.4, (x, y, nx, ny) => {
    if ((nx + 0.22) * (nx + 0.22) / 0.07 + (ny + 0.62) * (ny + 0.62) / 0.035 <= 1) return HC.skinHi;
    if (nx < -0.58 && ny > -0.35) return HC.skinSh;
    if (ny > 0.8) return HC.skinSh;
    if (nx > 0.55 && ny < -0.4) return HC.skinSh;
    return HC.skin;
  });
  const P = (x, y, c) => pb.set(x + ox, y + oy, c);
  // oor
  P(5, 8, HC.skin); P(5, 9, HC.skinSh); P(6, 8, HC.skinDk); P(4, 8, HC.skinSh); P(4, 9, HC.skinSh);
  // brilpootje
  P(7, 6, HC.glass); P(8, 6, HC.glass); P(6, 7, HC.glass);
  // wenkbrauwen
  P(10, 4, HC.brow); P(11, 4, HC.brow); P(12, 4, HC.brow); P(14, 4, HC.brow); P(15, 4, HC.brow);
  // bijna-glas (rond)
  [[10, 5], [11, 5], [12, 5], [9, 6], [9, 7], [13, 6], [13, 7], [10, 8], [11, 8], [12, 8]].forEach(p => P(p[0], p[1], HC.glass));
  P(10, 6, HC.glint); P(11, 6, HC.lens); P(10, 7, HC.lens); P(11, 7, HC.lens); P(12, 7, HC.lens);
  // ver-glas
  [[14, 5], [15, 5], [16, 6], [16, 7], [14, 8], [15, 8]].forEach(p => P(p[0], p[1], HC.glass));
  P(14, 6, HC.lens); P(14, 7, HC.lens); P(15, 7, HC.lens);
  if (face === 'ouch') { P(12, 6, HC.glass); P(15, 6, HC.glass); P(11, 6, HC.glass); }
  else { P(12, 6, HC.eye); P(15, 6, HC.eye); }
  // neus
  P(16, 9, HC.skin); P(16, 10, HC.skinSh); P(15, 10, HC.skinSh);
  // wangen
  P(9, 9, HC.cheek); P(10, 9, HC.cheek);
  if (face === 'blow') {
    P(9, 10, HC.cheek); P(10, 10, HC.cheek); P(11, 10, HC.cheek); P(11, 9, HC.cheek); P(14, 11, HC.mouth); P(15, 11, HC.mouth);
  } else if (face === 'ouch') {
    P(12, 10, HC.mouth); P(13, 10, HC.mouth); P(12, 11, HC.mouth); P(13, 11, HC.mouth);
  } else if (face === 'happy') {
    P(11, 10, HC.mouth); P(12, 11, HC.mouth); P(13, 11, HC.mouth); P(14, 11, HC.mouth); P(15, 10, HC.mouth); P(12, 10, HC.shirt); P(13, 10, HC.shirt); P(14, 10, HC.shirt);
  } else {
    P(11, 10, HC.mouth); P(12, 11, HC.mouth); P(13, 11, HC.mouth); P(14, 10, HC.mouth);
  }
}

function hansTorso(pb, ox, oy) {
  const top = 15 + oy;
  for (let y = top; y <= top + 9; y++) {
    const r = y - top;
    const x0 = (r === 0 ? 7 : 6) + ox, x1 = (r === 0 ? 14 : 15) + ox;
    for (let x = x0; x <= x1; x++) {
      let c = HC.sw;
      if (r === 0) c = HC.swHi;
      if (x === x0) c = HC.swSh;
      if (x === x1) c = r === 0 ? HC.sw : HC.swSh;
      if (r >= 1 && r <= 3 && (x - ox === 8 || x - ox === 9)) c = HC.swHi;
      if (r >= 8) c = ((x - ox) % 2 === 0) ? HC.swSh : HC.sw;
      if (r === 9 && (x === x0 || x === x1)) c = HC.swDk;
      if (r === 7) c = (x === x0 || x === x1) ? HC.swDk : HC.swSh;
      pb.set(x, y, c);
    }
  }
  const P = (x, y, c) => pb.set(x + ox, y + oy, c);
  // kraag met geruit overhemd
  P(10, 15, HC.shirt); P(11, 15, HC.check); P(12, 15, HC.shirt); P(13, 15, HC.check);
  P(11, 16, HC.shirt); P(12, 16, HC.check);
  P(10, 16, HC.swHi); P(13, 16, HC.swHi);
  // knoopsluiting
  P(12, 17, HC.swSh); P(12, 18, HC.swDk); P(12, 19, HC.swSh);
  // klein logootje op de mouw/borst
  P(14, 18, HC.swHi);
}

function hansArm(pb, sx, sy, hx, hy, far) {
  // arm eerst apart tekenen, zodat we er een donkere rand langs de trui omheen kunnen leggen
  const a = new G.PB(pb.w, pb.h);
  a.line(sx, sy, hx, hy - 1, far ? HC.swSh : HC.sw, 3);
  if (!far) { a.line(sx - 1, sy, hx - 1, hy - 2, HC.swHi, 1); }
  a.set(hx, hy - 1, far ? HC.swDk : HC.swSh); a.set(hx - 1, hy - 1, far ? HC.swDk : HC.swSh);
  a.rect(hx - 1, hy, 2, 2, far ? HC.skinSh : HC.skin);
  a.set(hx, hy + 1, far ? HC.skinDk : HC.skinSh);
  for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
    const c = a.get(x, y);
    if (!c) continue;
    if (!far) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!a.get(nx, ny) && pb.get(nx, ny)) pb.set(nx, ny, HC.swDk);
    }
  }
  for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) { const c = a.get(x, y); if (c) pb.set(x, y, c); }
}

function hansLeg(pb, hx, hy, fx, fy, far) {
  pb.line(hx, hy, fx, fy - 2, far ? HC.pantsSh : HC.pants, 3);
  if (!far) pb.set(hx - 1, hy + 1, HC.pantsHi);
  pb.rect(fx - 1, fy - 1, 5, 2, HC.shoe);
  pb.set(fx - 1, fy - 1, far ? HC.shoe : HC.shoeHi); pb.set(fx, fy - 1, far ? HC.shoe : HC.shoeHi);
}

const HANS_POSES = {
  idle0: { nA: [8, 22], fA: [12, 22], nL: [8, 30], fL: [12, 30], bob: 0 },
  idle1: { nA: [8, 23], fA: [12, 23], nL: [8, 30], fL: [12, 30], bob: 1 },
  walk0: { nA: [5, 21], fA: [14, 21], nL: [12, 30], fL: [5, 29], bob: 0 },
  walk1: { nA: [8, 22], fA: [11, 22], nL: [9, 30], fL: [11, 28], bob: -1 },
  walk2: { nA: [13, 21], fA: [6, 21], nL: [5, 29], fL: [13, 30], bob: 0 },
  walk3: { nA: [9, 22], fA: [10, 22], nL: [10, 28], fL: [10, 30], bob: -1 },
  jump: { nA: [14, 12], fA: [5, 18], nL: [13, 27], fL: [6, 29], bob: -1 },
  fall: { nA: [15, 15], fA: [4, 15], nL: [11, 30], fL: [7, 29], bob: 0 },
  skid: { nA: [4, 19], fA: [3, 20], nL: [14, 30], fL: [9, 30], bob: 0, lean: -1 },
  hurt: { nA: [5, 11], fA: [16, 11], nL: [9, 30], fL: [12, 30], bob: 0, face: 'ouch' },
  win: { nA: [6, 9], fA: [16, 9], nL: [8, 30], fL: [12, 30], bob: -1, face: 'happy' },
  blow: { nA: [15, 17], fA: [17, 16], nL: [8, 30], fL: [12, 30], bob: 0, face: 'blow' },
  skate0: { nA: [4, 20], fA: [16, 19], nL: [13, 30], fL: [3, 26], bob: 0, lean: 1 },
  skate1: { nA: [16, 19], fA: [4, 20], nL: [4, 26], fL: [13, 30], bob: 0, lean: 1 },
  happy: { nA: [8, 22], fA: [12, 22], nL: [8, 30], fL: [12, 30], bob: 0, face: 'happy' },
};

function hansFrame(p) {
  const pb = new G.PB(22, 32);
  const lx = p.lean || 0, b = p.bob || 0;
  hansArm(pb, 11 + lx, 16 + b, p.fA[0] + lx, p.fA[1] + b, true);
  hansLeg(pb, 11, 25, p.fL[0], p.fL[1], true);
  hansLeg(pb, 8, 25, p.nL[0], p.nL[1], false);
  hansTorso(pb, lx, b);
  hansHead(pb, lx, b, p.face);
  hansArm(pb, 8 + lx, 16 + b, p.nA[0] + lx, p.nA[1] + b, false);
  pb.outline(HC.ol);
  return pb.canvas();
}

function hornCanvas() {
  const pb = new G.PB(22, 10);
  for (let i = 0; i <= 18; i++) {
    const t = i / 18, x = 1 + i, y = 1.5 + t * t * 4.5, th = 1 + t * 2.4;
    for (let k = -th / 2; k <= th / 2; k += 0.5) {
      const band = (i % 5 === 2);
      pb.set(x, y + k, band ? '#5a3418' : (k < 0 ? '#d49a5c' : '#9a6234'));
    }
  }
  pb.set(19, 5, '#3a2010'); pb.set(19, 6, '#3a2010'); pb.set(19, 7, '#3a2010'); pb.set(19, 4, '#5a3418');
  pb.set(0, 1, '#2a1a10'); pb.set(0, 2, '#2a1a10');
  pb.outline('#2a1408');
  return pb.canvas();
}

/* ---------------- vijanden ---------------- */
const GOOSE_PAL = { k: '#1d1820', g: '#8d8d99', G: '#63636f', d: '#47474f', l: '#cbcbd4', w: '#f4f4f8', b: '#f0902a', B: '#b45a14', e: '#000000' };
const GOOSE_A = [
  '...kkk............',
  '..kgggk...........',
  'kkkgekgk..........',
  'kbbbggGk..........',
  '.kkBkgGk..........',
  '....kgGk..........',
  '....kgGk..........',
  '....kggk...kkk....',
  '....kgggk.kdddkk..',
  '...kggggkkdddddGk.',
  '...kglllgggddddGGk',
  '...kgllllggggdGGGk',
  '....klllllgggGGGk.',
  '.....kkwwwwwwkkk..',
  '......kbk..kbk....',
  '.....kbbk.kbbk....'];
const GOOSE_B = GOOSE_A.slice(0, 14).concat(['.......kbkkbk.....', '......kbbkbbk.....']);
const GOOSE_HONK = ['...kkk............', '..kgggk...........', 'kkkgekgk..........', 'kbbbggGk..........', 'k..kggGk..........', 'kbbBkgGk..........', '.kk.kgGk..........'].concat(GOOSE_A.slice(7));
const GOOSE_FLAT = [
  '..................', '..................', '..................', '..................', '..................',
  '..................', '..................', '..................', '..................', '..................',
  '......kkkk........', '..kkkkggggkkkkk...', '.kgekgggllllgGGk..', 'kbbbkgllllllgGGGk.', '.kkkkkkkkkkkkkkkk.', '.....kbk..kbk.....'];

const HEDGE_PAL = { k: '#1f140e', S: '#4b2e1c', s: '#8a5a34', f: '#d9b083', F: '#b08a60', e: '#000000', n: '#141010', w: '#ffffff' };
const HEDGE_A = [
  '................',
  '......k.k.k.k...',
  '....kkSkSkSkSk..',
  '...kSsSsSsSsSSk.',
  '..kfSsSsSsSsSsSk',
  '.kfffsSsSsSsSsSk',
  'kffewsSsSsSsSsSk',
  'nfffffsSsSsSsSk.',
  'kFfffFsSsSsSsSk.',
  '.kkFFkkkkkkkkk..',
  '...kfk...kfk....',
  '...kk....kk.....'];
const HEDGE_B = HEDGE_A.slice(0, 10).concat(['..kfk.....kfk...', '..kk......kk....']);
const HEDGE_BALL = [
  '................', '................', '.....k.k.k......', '...kkSkSkSkk....', '..kSsSsSsSsSk...', '.kSsSsSsSsSsSk..',
  '.kSsSsSsSsSsSk..', '.kSsSsSsSsSsSk..', '..kSsSsSsSsSk...', '...kkSkSkSkk....', '.....k.k.k......', '................'];

const CROW_PAL = { k: '#0c0c14', d: '#262636', D: '#3e3e5a', b: '#5a5a62', e: '#e8e8f0', y: '#d8a020' };
const CROW_UP = [
  '........k.......',
  '.......kdk......',
  '......kdDk..k...',
  '..kk.kdDDk.kdk..',
  '.kddkkdDdkkdDk..',
  'kbkedkddddddk...',
  '.kkdddddddddkkk.',
  '...kkddddddddddk',
  '.....kkddddkkkk.',
  '.......kykyk....',
  '................',
  '................'];
const CROW_DOWN = [
  '................',
  '................',
  '..kk............',
  '.kddk...........',
  'kbkedkkkkkk.....',
  '.kkdddddddddkkk.',
  '...kdDDdddddddk.',
  '...kdDDDdkkkkkk.',
  '....kdDDdk......',
  '.....kdDk.......',
  '......kk.kykyk..',
  '................'];

function snowmanFrame(state, scale = 1) {
  const w = Math.round(20 * scale), h = Math.round(28 * scale);
  const pb = new G.PB(w, h);
  const s = scale;
  const snow = (x, y, nx, ny) => (nx > 0.35 && ny > -0.2) || ny > 0.55 ? '#b4c4e4' : ((nx < -0.3 && ny < -0.3) ? '#ffffff' : '#e4ecf8');
  // armen
  pb.line(4 * s, 19 * s, 0.5 * s, 14 * s, '#6a4424', Math.max(1, Math.round(s)));
  pb.line(1.5 * s, 15.5 * s, 0.5 * s, 17 * s, '#6a4424', 1);
  if (state === 1) { pb.line(15 * s, 18 * s, 18.5 * s, 11 * s, '#6a4424', Math.max(1, Math.round(s))); pb.ellipse(18.5 * s, 10 * s, 2 * s, 2 * s, '#f4f8ff'); }
  else { pb.line(15 * s, 19 * s, 19 * s, 21 * s, '#6a4424', Math.max(1, Math.round(s))); pb.line(18 * s, 21 * s, 19 * s, 19 * s, '#6a4424', 1); }
  pb.ellipse(10 * s, 21 * s, 7 * s, 6.3 * s, snow);
  pb.ellipse(10 * s, 11.5 * s, 5 * s, 4.7 * s, snow);
  const P = (x, y, c) => pb.set(Math.round(x * s), Math.round(y * s), c);
  // ogen, wortelneus, mond
  pb.rect(Math.round(7 * s), Math.round(10 * s), Math.max(1, Math.round(s)), Math.max(1, Math.round(s)), '#1c1c24');
  pb.rect(Math.round(10 * s), Math.round(10 * s), Math.max(1, Math.round(s)), Math.max(1, Math.round(s)), '#1c1c24');
  pb.poly([[2.5 * s, 12.5 * s], [8 * s, 11.6 * s], [8 * s, 13.4 * s]], '#f07a1c');
  P(7, 12, '#c05210');
  P(7, 14, '#1c1c24'); P(9, 14.6, '#1c1c24'); P(11, 14.2, '#1c1c24');
  // sjaal
  pb.rect(Math.round(5 * s), Math.round(15.5 * s), Math.round(10.5 * s), Math.round(2 * s), (x, y) => (Math.floor(x / Math.max(1, 2 * s)) % 2 ? '#d6283a' : '#f2e8e8'));
  pb.rect(Math.round(12 * s), Math.round(17 * s), Math.round(2 * s), Math.round(4 * s), '#d6283a');
  // knopen
  P(10, 20, '#1c1c24'); P(10, 23.5, '#1c1c24');
  if (state !== 2) {
    pb.rect(Math.round(5 * s), Math.round(7 * s), Math.round(10 * s), Math.max(1, Math.round(1.2 * s)), '#24202a');
    pb.rect(Math.round(6.5 * s), Math.round(1.5 * s), Math.round(7 * s), Math.round(5.5 * s), '#34303e');
    pb.rect(Math.round(6.5 * s), Math.round(5.5 * s), Math.round(7 * s), Math.max(1, Math.round(1 * s)), '#c8283a');
    P(7.5, 2.5, '#4a4656');
    P(12, 5, '#2f7a3a'); P(13, 5, '#2f7a3a'); P(12.5, 4.5, '#e23a3a');
  }
  pb.outline('#243050');
  return pb.canvas();
}

function sheepFrame(squash) {
  const pb = new G.PB(26, 20);
  const by = squash ? 3 : 0, ry = squash ? 4.5 : 6;
  // poten
  if (!squash) [7, 10, 16, 19].forEach((x, i) => pb.rect(x, 14, 2, 4 + (i % 2), '#2b2422'));
  else [7, 10, 16, 19].forEach(x => pb.rect(x, 16, 2, 2, '#2b2422'));
  pb.ellipse(14, 10 + by, 9, ry, (x, y, nx, ny) => {
    const h = G.hash(x, y, 7);
    if (ny > 0.5 || (nx > 0.6 && ny > 0)) return h > 0.5 ? '#cbbfa2' : '#d8ccb0';
    if (h > 0.72) return '#dcd0b4';
    if (ny < -0.5 && h > 0.4) return '#ffffff';
    return '#f0e8d6';
  });
  // wolkrulletjes rand
  for (let i = 0; i < 9; i++) { const a = Math.PI + i * Math.PI / 8; pb.ellipse(14 + Math.cos(a) * 8.5, 10 + by + Math.sin(a) * (ry - 0.5), 1.6, 1.6, '#f6f0e2'); }
  // kop
  pb.ellipse(5, 8 + by, 3.4, 3.8, (x, y, nx, ny) => nx < -0.3 && ny < 0 ? '#4a3e3a' : '#2b2422');
  pb.rect(5, 3 + by, 3, 2, '#f0e8d6');
  pb.set(7, 6 + by, '#2b2422'); pb.set(8, 6 + by, '#3a2f2a');
  pb.set(4, 7 + by, '#f4f4f4'); pb.set(3, 7 + by, '#000000');
  pb.set(2, 10 + by, '#5a4a46');
  pb.outline('#3a2f2a');
  return pb.canvas();
}

function tractorCanvas(frame) {
  const pb = new G.PB(48, 36);
  // carrosserie
  pb.rect(4, 17, 26, 9, (x, y) => y === 17 ? '#ef5a4a' : (y > 23 ? '#8e1e1a' : '#c8302a'));
  pb.rect(4, 16, 22, 1, '#f4f8ff'); // sneeuw op motorkap
  pb.rect(22, 6, 16, 20, (x, y) => (x === 22 || x === 37) ? '#8e1e1a' : '#c8302a');
  pb.rect(24, 8, 12, 9, (x, y) => (x + y) % 7 === 0 ? '#e8f6ff' : '#9ed2ee');
  pb.rect(21, 4, 19, 2, '#2c2c34'); pb.rect(21, 3, 19, 1, '#f4f8ff');
  // boer met pet
  pb.rect(27, 11, 4, 4, '#f2b48c'); pb.rect(26, 9, 6, 2, '#2f5a3a'); pb.rect(25, 10, 2, 1, '#2f5a3a'); pb.set(27, 12, '#000');
  pb.rect(26, 15, 6, 2, '#3a5a8a');
  // uitlaat
  pb.rect(10, 9, 2, 8, '#3a3a40'); pb.set(10, 8, '#5a5a62');
  // koplamp en grille
  pb.rect(4, 19, 2, 3, '#ffe680'); pb.rect(6, 20, 1, 4, '#5a1010');
  // wielen
  const wheel = (cx, cy, r, f) => {
    pb.ellipse(cx, cy, r, r, (x, y, nx, ny) => {
      const d = Math.hypot(nx, ny);
      if (d > 0.72) { const a = Math.atan2(ny, nx) + f * 0.4; return (Math.floor(a / (Math.PI / 6)) % 2) ? '#1a1a1e' : '#2c2c32'; }
      if (d > 0.42) return '#e8c020';
      return d > 0.2 ? '#a88010' : '#e8c020';
    });
  };
  wheel(31, 26, 9.4, frame); wheel(10, 29, 5.6, frame * 1.6);
  pb.outline('#1a0c0c');
  return pb.canvas();
}

function baubleFrame(f) {
  const pb = new G.PB(14, 14);
  pb.ellipse(7, 7.5, 6.2, 6.2, (x, y, nx, ny) => {
    if ((nx + 0.4) * (nx + 0.4) + (ny + 0.45) * (ny + 0.45) < 0.06) return '#ffffff';
    if (nx + ny > 0.7) return '#8a1022';
    if (nx + ny > 0.15) return '#b81c32';
    return '#e23a4e';
  });
  const a = f * Math.PI / 2;
  // gouden band die meedraait
  for (let t = -1; t <= 1; t += 0.05) {
    const x = 7 + Math.cos(a) * t * 6, y = 7.5 + Math.sin(a) * t * 6;
    pb.set(x, y, '#ffd23a');
  }
  const cx = 7 + Math.sin(a) * 5.5, cy = 7.5 - Math.cos(a) * 5.5;
  pb.rect(Math.round(cx) - 1, Math.round(cy) - 1, 3, 3, '#d0a020'); pb.set(Math.round(cx), Math.round(cy), '#ffe680');
  pb.outline('#3a0610');
  return pb.canvas();
}

function snowballCanvas() {
  const pb = new G.PB(8, 8);
  pb.ellipse(4, 4, 3, 3, (x, y, nx, ny) => nx + ny > 0.5 ? '#b4c4e4' : '#ffffff');
  pb.outline('#5a6a90');
  return pb.canvas();
}

/* ---------------- Koning Kou (eindbaas) ---------------- */
function bossFrame(mood, scale) {
  const s = scale;
  const w = Math.round(64 * s), h = Math.round(80 * s);
  const pb = new G.PB(w, h);
  const snow = (x, y, nx, ny) => {
    if ((nx > 0.4 && ny > -0.3) || ny > 0.62) return G.hash(x, y, 3) > 0.5 ? '#9fb2da' : '#a9bce2';
    if (nx < -0.35 && ny < -0.35) return '#ffffff';
    return G.hash(x, y, 4) > 0.93 ? '#cfdcf0' : '#e2eaf8';
  };
  const S_ = v => v * s;
  // armen (takken)
  const arm = (x0, y0, x1, y1) => { pb.line(S_(x0), S_(y0), S_(x1), S_(y1), '#5a3a1e', Math.max(2, Math.round(2 * s))); };
  if (mood === 'throw') { arm(12, 46, 2, 26); arm(52, 46, 62, 28); }
  else if (mood === 'dizzy') { arm(12, 50, 2, 58); arm(52, 50, 62, 58); }
  else if (mood === 'happy') { arm(12, 46, 0, 30); arm(52, 46, 64, 30); }
  else { arm(12, 46, 1, 38); arm(52, 46, 63, 38); }
  pb.ellipse(S_(32), S_(58), S_(21), S_(19), snow);
  pb.ellipse(S_(32), S_(28), S_(14.5), S_(13.5), snow);
  // sjaal
  pb.rect(Math.round(S_(18)), Math.round(S_(38)), Math.round(S_(28)), Math.round(S_(5)), (x, y) => (Math.floor(x / Math.max(1, S_(4))) % 2 ? '#2a5ab8' : '#5a8ae8'));
  pb.rect(Math.round(S_(38)), Math.round(S_(42)), Math.round(S_(6)), Math.round(S_(10)), '#2a5ab8');
  // kroon van ijspegels
  for (let i = 0; i < 7; i++) {
    const x = 20 + i * 4, hh = (i % 2 ? 9 : 13);
    pb.poly([[S_(x), S_(17)], [S_(x + 4), S_(17)], [S_(x + 2), S_(17 - hh)]], (px, py) => (px < S_(x + 2) ? '#e8f8ff' : '#8ccaf0'));
  }
  pb.rect(Math.round(S_(19)), Math.round(S_(16)), Math.round(S_(26)), Math.round(S_(3)), '#6ab0e0');
  pb.set(S_(25), S_(17), '#ff4a6a'); pb.set(S_(32), S_(17), '#4aff8a'); pb.set(S_(39), S_(17), '#ffd23a');
  // gezicht
  const coal = '#1a1a26';
  if (mood === 'dizzy') {
    for (const ex of [25, 36]) { pb.line(S_(ex - 2), S_(23), S_(ex + 2), S_(27), coal, Math.max(1, Math.round(s))); pb.line(S_(ex + 2), S_(23), S_(ex - 2), S_(27), coal, Math.max(1, Math.round(s))); }
  } else {
    pb.ellipse(S_(25), S_(25), S_(2.2), S_(2.2), coal); pb.ellipse(S_(37), S_(25), S_(2.2), S_(2.2), coal);
    pb.set(S_(24.5), S_(24.2), '#8a8aa8'); pb.set(S_(36.5), S_(24.2), '#8a8aa8');
    if (mood !== 'happy') {
      // boze wenkbrauwen
      pb.line(S_(21), S_(19.5), S_(28), S_(22), coal, Math.max(1, Math.round(1.5 * s)));
      pb.line(S_(41), S_(19.5), S_(34), S_(22), coal, Math.max(1, Math.round(1.5 * s)));
    } else {
      // blije wangetjes
      pb.ellipse(S_(21), S_(30), S_(2.2), S_(1.4), '#f4a8b8'); pb.ellipse(S_(41), S_(30), S_(2.2), S_(1.4), '#f4a8b8');
    }
  }
  pb.poly([[S_(15), S_(31)], [S_(31), S_(28.5)], [S_(31), S_(33)]], '#f07a1c');
  pb.line(S_(20), S_(31), S_(30), S_(31), '#c05210', 1);
  if (mood === 'angry' || mood === 'throw') pb.ellipse(S_(33), S_(36), S_(5), S_(2.6), '#2a1020');
  else for (let i = 0; i < 5; i++) pb.ellipse(S_(26 + i * 3), S_(35.5 + (i === 0 || i === 4 ? -1 : 0)), S_(1.1), S_(1.1), coal);
  for (const by of [52, 60, 68]) pb.ellipse(S_(32), S_(by), S_(1.8), S_(1.8), coal);
  pb.outline('#1e2a4c');
  return pb.canvas();
}

/* ---------------- voorwerpen ---------------- */
function starFrame(sx) {
  const pb = new G.PB(12, 12);
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.4 : 5.6;
    pts.push([6 + Math.cos(a) * r * sx, 6.3 + Math.sin(a) * r]);
  }
  pb.poly(pts, (x, y) => {
    const dx = x + 0.5 - 6, dy = y + 0.5 - 6.3;
    if (dx * 0.8 + dy > 1.8) return '#e09a18';
    if (dx + dy < -1.5) return '#fff3a0';
    return '#ffd23a';
  });
  if (sx > 0.5) pb.set(5, 4, '#ffffff');
  pb.outline('#7a4a10');
  return pb.canvas();
}

function giftCanvas(f, used) {
  const pb = new G.PB(16, 16);
  if (used) {
    pb.rect(0, 0, 16, 16, (x, y) => {
      if (x === 0 || y === 0) return '#b08a60';
      if (x === 15 || y === 15) return '#4a3420';
      if (x === 1 || y === 1) return '#9a7650';
      return G.hash(x, y, 9) > 0.85 ? '#7a5a3a' : '#8a6a48';
    });
    pb.rect(3, 7, 10, 2, '#c8b080'); pb.set(4, 4, '#4a3420'); pb.set(11, 4, '#4a3420'); pb.set(4, 11, '#4a3420'); pb.set(11, 11, '#4a3420');
    return pb.canvas();
  }
  pb.rect(0, 2, 16, 14, (x, y) => {
    if (x === 0 || y === 2) return '#ef6070';
    if (x === 15 || y === 15) return '#6e0e1c';
    if (x === 14 || y === 14) return '#9a1828';
    return '#cc2a3c';
  });
  // linten
  pb.rect(7, 2, 2, 14, (x, y) => x === 7 ? '#ffe680' : '#d8a020');
  pb.rect(0, 8, 16, 2, (x, y) => y === 8 ? '#ffe680' : '#d8a020');
  // strik
  pb.set(4, 0, '#d8a020'); pb.set(5, 0, '#ffe680'); pb.set(3, 1, '#d8a020'); pb.set(4, 1, '#ffe680'); pb.set(5, 1, '#ffd23a'); pb.set(6, 1, '#d8a020');
  pb.set(10, 0, '#ffe680'); pb.set(11, 0, '#d8a020'); pb.set(9, 1, '#d8a020'); pb.set(10, 1, '#ffd23a'); pb.set(11, 1, '#ffe680'); pb.set(12, 1, '#d8a020');
  pb.set(7, 1, '#ffd23a'); pb.set(8, 1, '#d8a020');
  // stippen op het papier
  [[3, 5], [12, 5], [3, 12], [12, 12], [5, 4], [10, 11]].forEach(p => pb.set(p[0], p[1], '#f28a96'));
  // glinster
  const sp = [[2, 4], [13, 6], [12, 13], [3, 11]][f % 4];
  pb.set(sp[0], sp[1], '#ffffff'); pb.set(sp[0] + 1, sp[1], '#ffd8e0'); pb.set(sp[0], sp[1] + 1, '#ffd8e0');
  return pb.canvas();
}

function wegCanvas() {
  const pb = new G.PB(18, 11);
  pb.ellipse(9, 6, 8.4, 4.8, (x, y, nx, ny) => {
    if (ny < -0.45) return '#e8a858';
    if (ny > 0.5) return '#8a4a1c';
    return '#b86a2a';
  });
  // snijkant links met krenten
  pb.ellipse(2.6, 6.3, 2.2, 3.8, '#f0d8a0');
  [[2, 5], [3, 7], [2, 8]].forEach(p => pb.set(p[0], p[1], '#3a1a10'));
  [[6, 4], [9, 3], [12, 4], [14, 6], [8, 6], [11, 7], [5, 8], [13, 8]].forEach(p => pb.set(p[0], p[1], '#4a2214'));
  pb.set(7, 2, '#ffd8a0'); pb.set(8, 2, '#ffd8a0');
  pb.outline('#3a1a08');
  return pb.canvas();
}
function knieperCanvas() {
  const pb = new G.PB(14, 8);
  pb.rect(1, 1, 12, 5, (x, y) => ((x + y) % 3 === 0 ? '#b87a28' : (y === 1 ? '#f8d080' : '#e8b050')));
  pb.ellipse(1.5, 3.5, 1.5, 2.6, '#d89a40'); pb.set(1, 3, '#8a5a18');
  pb.ellipse(12.5, 3.5, 1.5, 2.6, '#d89a40'); pb.set(12, 3, '#8a5a18');
  pb.outline('#5a3410');
  return pb.canvas();
}
function bellCanvas() {
  const pb = new G.PB(14, 14);
  pb.poly([[7, 1.5], [10.5, 4], [11.5, 10], [13, 11.5], [1, 11.5], [2.5, 10], [3.5, 4]], (x, y) => x < 5 ? '#fff0a0' : (x > 9 ? '#c89018' : '#f0c040'));
  pb.rect(6, 0, 2, 2, '#c89018');
  pb.rect(6, 12, 2, 2, '#8a6010');
  pb.set(4, 5, '#ffffff'); pb.set(4, 6, '#fff6c8');
  pb.rect(1, 11, 12, 1, '#a07010');
  pb.outline('#5a3a08');
  return pb.canvas();
}
function mugCanvas() {
  const pb = new G.PB(14, 13);
  pb.rect(2, 3, 9, 9, (x, y) => x === 2 ? '#ef6070' : (x === 10 ? '#8e1628' : '#cc2a3c'));
  pb.rect(3, 3, 7, 2, '#6a3a1e'); pb.set(4, 3, '#8a5432');
  pb.rect(11, 5, 2, 1, '#cc2a3c'); pb.rect(12, 6, 1, 3, '#8e1628'); pb.rect(11, 9, 2, 1, '#cc2a3c');
  [[6, 7], [5, 8], [7, 8], [6, 9], [6, 8]].forEach(p => pb.set(p[0], p[1], '#ffffff'));
  pb.outline('#3a0a14');
  return pb.canvas();
}
function candleCanvas(lit, f) {
  const pb = new G.PB(10, 18);
  pb.rect(1, 15, 8, 2, (x) => x < 3 ? '#ffe680' : '#c89018');
  pb.rect(3, 6, 4, 9, (x) => x === 3 ? '#ffffff' : (x === 6 ? '#d8ccb0' : '#f4ecd8'));
  pb.set(4, 6, '#e8e0cc'); pb.set(6, 7, '#e8e0cc');
  pb.set(5, 5, '#3a2a20');
  if (lit) {
    const fl = [[5, 4, '#ffe680'], [5, 3, '#ffd23a'], [4, 3, f ? '#ff9a3a' : '#ffd23a'], [5, 2, '#ff9a3a'], [f ? 6 : 4, 1, '#ff7a2a'], [5, 4, '#ffffff']];
    fl.forEach(p => pb.set(p[0], p[1], p[2]));
    if (f) pb.set(6, 3, '#ffd23a'); else pb.set(4, 2, '#ffd23a');
  }
  pb.outline('#3a2a1a');
  return pb.canvas();
}
function signCanvas() {
  const pb = new G.PB(18, 20);
  pb.rect(8, 9, 2, 11, (x) => x === 8 ? '#8a5a32' : '#5a3418');
  pb.rect(1, 1, 16, 10, (x, y) => (y === 1 ? '#c8945a' : (y === 10 ? '#6a3e1e' : ((y - 1) % 3 === 0 ? '#9a6838' : '#b07a44'))));
  pb.rect(1, 0, 16, 1, '#f4f8ff');
  pb.rect(8, 3, 2, 4, '#3a2010'); pb.rect(8, 8, 2, 1, '#3a2010');
  pb.outline('#2a1808');
  return pb.canvas();
}
function hornblazerFrame(blow) {
  const pb = new G.PB(34, 36);
  // waterput
  pb.rect(16, 24, 16, 12, (x, y) => {
    const bx = (x + (Math.floor((y - 24) / 3) % 2) * 2) % 4;
    if (y === 24) return '#f4f8ff';
    if (y === 25) return '#c9d6ee';
    return ((y - 24) % 3 === 0 || bx === 0) ? '#5a5a66' : ((x + y) % 5 ? '#8a8a96' : '#7a7a86');
  });
  pb.rect(18, 25, 12, 2, '#101828');
  // man
  pb.rect(4, 14, 9, 14, (x, y) => x === 4 ? '#2a3a2a' : (x === 12 ? '#1a261a' : '#2f4a2f'));
  pb.rect(5, 28, 3, 6, '#2a2a34'); pb.rect(9, 28, 3, 6, '#22222c');
  pb.rect(4, 33, 4, 2, '#3a2418'); pb.rect(9, 33, 4, 2, '#3a2418');
  pb.ellipse(8.5, 9.5, 3.8, 4.2, '#f0b090');
  pb.rect(4, 4, 9, 3, '#5a4a3a'); pb.rect(11, 5, 4, 2, '#5a4a3a'); pb.set(5, 4, '#7a6a5a');
  pb.set(10, 9, '#2a1a1a'); pb.set(12, 11, '#d08a6a');
  pb.rect(5, 13, 8, 2, '#b82a2a');
  pb.set(4, 11, '#c8c0b8'); pb.set(5, 12, '#c8c0b8');
  // hoorn
  const end = blow ? [30, 22] : [28, 26];
  pb.line(12, 11, end[0], end[1], '#9a6234', 2);
  for (let i = 1; i < 4; i++) { const t = i / 4; pb.set(12 + (end[0] - 12) * t, 11 + (end[1] - 11) * t, '#5a3418'); }
  pb.rect(end[0] - 1, end[1] - 1, 3, 3, '#7a4a24');
  pb.rect(10, 13, 3, 3, '#f0b090');
  pb.rect(15, 16, 3, 2, '#f0b090');
  pb.outline('#141018');
  return pb.canvas();
}
function townSignCanvas(name) {
  const tw = G.textW(name) + 10;
  const c = G.mk(tw + 2, 34);
  const x = c.x;
  G.rect(x, 4, 16, 2, 18, '#9aa0a8'); G.rect(x, tw - 4, 16, 2, 18, '#9aa0a8');
  G.rect(x, 0, 2, tw + 2, 15, '#f4f8ff');
  G.rect(x, 1, 3, tw, 13, '#1a3e8e');
  G.rect(x, 2, 4, tw - 2, 11, '#f4f8ff');
  G.rect(x, 3, 5, tw - 4, 9, '#1a3e8e');
  G.text(x, name, 6, 6, '#f4f8ff');
  G.rect(x, 0, 0, tw + 2, 2, '#f4f8ff');
  return c;
}
function arrowSignCanvas(name) {
  const tw = G.textW(name) + 14;
  const c = G.mk(tw + 6, 44);
  const x = c.x;
  G.rect(x, 6, 12, 3, 32, '#6a3e1e'); G.rect(x, 6, 12, 1, 32, '#9a6838');
  G.poly(x, [[1, 2], [tw - 2, 2], [tw + 4, 9], [tw - 2, 16], [1, 16]], '#2a1408');
  G.poly(x, [[2, 3], [tw - 3, 3], [tw + 2, 9], [tw - 3, 15], [2, 15]], '#f4ecd8');
  G.poly(x, [[3, 4], [tw - 4, 4], [tw, 9], [tw - 4, 14], [3, 14]], '#b8202e');
  G.text(x, name, 6, 6, '#ffffff');
  G.rect(x, 2, 0, tw - 3, 3, '#f4f8ff');
  return c;
}

/* ---------------- tegels ---------------- */
const THEMES = {
  dorp: { dirt: '#6b4a32', dirt2: '#4e3423', dirt3: '#856048', stone: '#8a7a6a', grass: '#4f7a3a', snow: '#f4f8ff', snow2: '#d7e2f4', snow3: '#a7b8dc' },
  heide: { dirt: '#a07a4c', dirt2: '#7a5636', dirt3: '#c09a68', stone: '#7a4a5a', grass: '#6a4a5a', snow: '#f6f8ff', snow2: '#dae2f2', snow3: '#aab6d6' },
  ijs: { dirt: '#5a4a3a', dirt2: '#3e3226', dirt3: '#74604a', stone: '#6a7a8a', grass: '#4a6a4a', snow: '#f2f6ff', snow2: '#d0dcf0', snow3: '#9eaed2' },
  stad: { dirt: '#7a4436', dirt2: '#5a2e24', dirt3: '#94584a', stone: '#9a8a7a', grass: '#5a5a5a', snow: '#e8eeff', snow2: '#c4d0ea', snow3: '#8e9ec8' },
  plein: { dirt: '#3a3a46', dirt2: '#2a2a34', dirt3: '#4a4a58', stone: '#5a5a66', grass: '#3a3a46', snow: '#e8eeff', snow2: '#c4d0ea', snow3: '#8e9ec8' },
};

function groundTile(th, top, openL, openR, v) {
  const T = THEMES[th];
  const pb = new G.PB(16, 16);
  const paver = th === 'stad', asphalt = th === 'plein';
  pb.rect(0, 0, 16, 16, (x, y) => {
    const h = G.hash(x + v * 17, y, 11);
    if (paver) {
      const row = Math.floor(y / 4), off = (row % 2) * 4;
      if (y % 4 === 3 || (x + off) % 8 === 7) return T.dirt2;
      return h > 0.85 ? T.dirt3 : T.dirt;
    }
    if (asphalt) return h > 0.9 ? T.dirt3 : (h < 0.08 ? T.dirt2 : T.dirt);
    if (h > 0.93) return T.dirt3;
    if (h < 0.1) return T.dirt2;
    return T.dirt;
  });
  if (!paver && !asphalt) {
    // steentjes en worteltjes
    const r = G.rng(v * 31 + 7);
    for (let i = 0; i < 2; i++) {
      const sx = 2 + Math.floor(r() * 11), sy = (top ? 8 : 2) + Math.floor(r() * (top ? 5 : 11));
      pb.set(sx, sy, T.stone); pb.set(sx + 1, sy, T.stone); pb.set(sx, sy + 1, T.dirt2); pb.set(sx + 1, sy + 1, T.dirt2); pb.set(sx, sy - 1, G.shade(T.stone, 0.3));
    }
  }
  if (top) {
    // sneeuwlaag met hobbels
    for (let x = 0; x < 16; x++) {
      const bump = Math.round(Math.sin((x + v * 5) * 0.8) * 0.8 + G.hash(x, v, 3) * 0.9);
      const depth = 5 + bump;
      for (let y = 0; y < depth; y++) {
        let c = T.snow;
        if (y === 0 && G.hash(x, 1, v) > 0.7) c = '#ffffff';
        if (y >= depth - 2) c = T.snow2;
        if (y === depth - 1) c = T.snow3;
        pb.set(x, y, c);
      }
      if (!paver && !asphalt) pb.set(x, depth, G.hash(x, 5, v) > 0.5 ? T.grass : T.dirt2);
    }
    // glinsters
    if (v % 2 === 0) { pb.set(3 + v, 1, '#ffffff'); pb.set(11 - v, 2, '#e8f4ff'); }
    if (openL) { pb.clear(0, 0); pb.clear(0, 1); pb.clear(1, 0); pb.set(0, 2, T.snow2); for (let y = 2; y < 8; y++) pb.set(0, y, y > 5 ? T.snow3 : T.snow2); }
    if (openR) { pb.clear(15, 0); pb.clear(15, 1); pb.clear(14, 0); for (let y = 2; y < 8; y++) pb.set(15, y, y > 5 ? T.snow3 : T.snow2); }
  }
  if (openL) for (let y = top ? 7 : 0; y < 16; y++) pb.set(0, y, T.dirt2);
  if (openR) for (let y = top ? 7 : 0; y < 16; y++) pb.set(15, y, T.dirt2);
  return pb.canvas();
}

function brickTile(snowTop) {
  const pb = new G.PB(16, 16);
  pb.rect(0, 0, 16, 16, (x, y) => {
    const row = Math.floor(y / 4), off = (row % 2) * 4;
    if (y % 4 === 3) return '#5a2a1e';
    if ((x + off) % 8 === 7) return '#5a2a1e';
    if (y % 4 === 0) return '#c86a4e';
    return G.hash(x, y, 2) > 0.8 ? '#9a3e2a' : '#b04c34';
  });
  pb.rect(0, 0, 16, 1, '#e88a6a');
  if (snowTop) { pb.rect(0, 0, 16, 2, '#f4f8ff'); pb.rect(0, 2, 16, 1, '#c9d6ee'); pb.set(2, 3, '#f4f8ff'); pb.set(9, 3, '#f4f8ff'); pb.set(13, 3, '#c9d6ee'); }
  return pb.canvas();
}
function wallTile(top) {
  const pb = new G.PB(16, 16);
  pb.rect(0, 0, 16, 16, (x, y) => {
    const row = Math.floor(y / 4), off = (row % 2) * 4;
    if (y % 4 === 3 || (x + off) % 8 === 7) return '#3a1c14';
    return G.hash(x, y, 5) > 0.75 ? '#6a2e20' : '#7a3626';
  });
  if (top) { pb.rect(0, 0, 16, 3, '#f4f8ff'); pb.rect(0, 3, 16, 1, '#b9c8e6'); }
  return pb.canvas();
}
function hayTile() {
  const pb = new G.PB(16, 16);
  pb.rect(0, 0, 16, 16, (x, y) => {
    const h = G.hash(x, y, 8);
    if (x === 0 || y === 0) return '#f0d878';
    if (x === 15 || y === 15) return '#8a6a20';
    return h > 0.7 ? '#c8a038' : (h > 0.3 ? '#dcb848' : '#e8c858');
  });
  pb.rect(4, 0, 1, 16, '#7a4a20'); pb.rect(11, 0, 1, 16, '#7a4a20');
  pb.rect(0, 0, 16, 2, '#f4f8ff');
  return pb.canvas();
}
function iceTile(top, v) {
  const pb = new G.PB(16, 16);
  pb.rect(0, 0, 16, 16, (x, y) => {
    const h = G.hash(x + v * 16, y, 21);
    if (top && y < 2) return y === 0 ? '#f4fbff' : '#d6f0ff';
    if ((x + y * 2 + v * 5) % 23 === 0) return '#e8f8ff';
    if (y > 9) return h > 0.8 ? '#5a98c8' : '#6aaad8';
    return h > 0.85 ? '#c8ecff' : '#a4d8f2';
  });
  // barstjes
  const r = G.rng(v * 13 + 5);
  let cx = Math.floor(r() * 12) + 2, cy = 3;
  for (let i = 0; i < 6; i++) { pb.set(cx, cy, '#e8f8ff'); cx += Math.round(r() * 2 - 1); cy++; }
  if (top && v % 2) { pb.set(4, 1, '#ffffff'); pb.set(5, 1, '#ffffff'); }
  return pb.canvas();
}
function iceBlockTile() {
  const pb = new G.PB(16, 16);
  pb.rect(0, 0, 16, 16, (x, y) => {
    if (x === 0 || y === 0) return '#f0faff';
    if (x === 15 || y === 15) return '#4a88b8';
    if (x + y < 9 && x + y > 5) return '#e8f8ff';
    return y > 10 ? '#7ab8e0' : '#a4d8f2';
  });
  pb.rect(0, 0, 16, 2, '#f4f8ff');
  return pb.canvas();
}
function plankTile(th) {
  const pb = new G.PB(16, 16);
  pb.rect(0, 2, 16, 5, (x, y) => (y === 2 ? '#c8945a' : (y === 6 ? '#5a3418' : ((x % 8 === 0) ? '#6a3e1e' : '#9a6838'))));
  pb.rect(0, 0, 16, 2, '#f4f8ff'); pb.set(5, 2, '#f4f8ff'); pb.set(12, 2, '#d7e2f4');
  pb.rect(3, 7, 2, 3, '#5a3418'); pb.rect(11, 7, 2, 3, '#5a3418');
  return pb.canvas();
}
function bridgeTile() {
  const pb = new G.PB(16, 16);
  pb.rect(0, 0, 16, 1, '#8a6a4a');
  pb.rect(0, 1, 16, 1, '#5a3a22');
  pb.rect(0, 8, 16, 4, (x, y) => (y === 8 ? '#c8945a' : (y === 11 ? '#4a2a14' : (x % 4 === 3 ? '#5a3418' : '#9a6838'))));
  pb.rect(0, 7, 16, 1, '#f4f8ff');
  pb.rect(7, 1, 2, 7, '#6a4428');
  return pb.canvas();
}
function waterTile(f) {
  const pb = new G.PB(16, 16);
  pb.rect(0, 0, 16, 16, (x, y) => {
    if (y < 3) return '#1a3058';
    const wv = Math.sin((x + f * 4) * 0.7 + y * 0.9) > 0.85;
    if (wv) return '#4a7ab8';
    return y < 6 ? '#22406e' : '#1a2e56';
  });
  pb.rect(0, 2, 16, 1, (x) => ((x + f * 3) % 6 < 3 ? '#6a9ad0' : '#2a4a7a'));
  return pb.canvas();
}
function hollyTile(f) {
  const pb = new G.PB(16, 16);
  const leaf = (cx, cy, dir) => {
    pb.poly([[cx - 4 * dir, cy], [cx - 2 * dir, cy - 2], [cx, cy - 1], [cx + 2 * dir, cy - 3], [cx + 4 * dir, cy], [cx + 2 * dir, cy + 2], [cx, cy + 1], [cx - 2 * dir, cy + 3]], (x, y) => y < cy ? '#2f8a3e' : '#1e6a2c');
  };
  leaf(4, 10, 1); leaf(11, 9, -1); leaf(8, 6, 1); leaf(4, 13, -1); leaf(12, 13, 1);
  pb.rect(1, 14, 14, 2, '#1a5a26');
  [[7, 9], [8, 10], [9, 9], [3, 7], [13, 6]].forEach(p => { pb.set(p[0], p[1], '#e2283a'); });
  pb.set(7, 8, '#ff8a8a'); pb.set(3, 6, '#ff8a8a');
  pb.set(8, 3, '#f4f8ff'); pb.set(9, 3, '#f4f8ff'); pb.set(4, 6, '#f4f8ff');
  pb.outline('#0e2a14');
  return pb.canvas();
}

/* ---------------- deeltjes ---------------- */
function feather() { const pb = new G.PB(5, 3); pb.set(0, 1, '#cbcbd4'); pb.set(1, 1, '#ffffff'); pb.set(2, 0, '#ffffff'); pb.set(3, 1, '#cbcbd4'); pb.set(2, 1, '#8d8d99'); return pb.canvas(); }
function note() { const pb = new G.PB(6, 8); pb.rect(3, 0, 1, 6, '#ffd23a'); pb.rect(4, 0, 2, 1, '#ffd23a'); pb.rect(5, 1, 1, 1, '#ffd23a'); pb.ellipse(2, 6, 2, 1.6, '#ffd23a'); pb.outline('#5a3a08'); return pb.canvas(); }
function heart(full) {
  const pb = new G.PB(9, 8);
  const rows = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') pb.set(x + 1, y + 1, full ? (y < 2 && x < 3 ? '#ff8a96' : '#e2283a') : '#3a2a4a'); }));
  if (full) pb.set(2, 2, '#ffffff');
  pb.outline('#1a0a14');
  return pb.canvas();
}
function clockIcon() {
  const pb = new G.PB(10, 10);
  pb.ellipse(5, 5, 4.2, 4.2, '#f4ecd8'); pb.line(5, 5, 5, 2.5, '#1a1a26'); pb.line(5, 5, 7, 5, '#1a1a26');
  pb.set(4, 0, '#c8283a'); pb.set(6, 0, '#c8283a');
  pb.outline('#1a1a26');
  return pb.canvas();
}

/* ---------------- alles opbouwen ---------------- */
S.build = function () {
  S.hans = {};
  for (const k in HANS_POSES) { S.hans[k] = hansFrame(HANS_POSES[k]); S.hans[k + '_L'] = G.flip(S.hans[k]); }
  S.hansWhite = {};
  for (const k in S.hans) S.hansWhite[k] = G.tint(S.hans[k], '#ffffff');
  const headPb = new G.PB(16, 16); hansHead(headPb, -3, 0, 'happy'); headPb.outline(HC.ol); S.hansHead = headPb.canvas();
  S.horn = hornCanvas(); S.hornL = G.flip(S.horn);

  const twin = (rows, pal) => { const c = G.spr(rows, pal); return [c, G.flip(c)]; };
  S.goose = [twin(GOOSE_A, GOOSE_PAL), twin(GOOSE_B, GOOSE_PAL)];
  S.gooseHonk = twin(GOOSE_HONK, GOOSE_PAL);
  S.gooseFlat = twin(GOOSE_FLAT, GOOSE_PAL);
  S.hedge = [twin(HEDGE_A, HEDGE_PAL), twin(HEDGE_B, HEDGE_PAL)];
  S.hedgeBall = G.spr(HEDGE_BALL, HEDGE_PAL);
  S.crow = [twin(CROW_UP, CROW_PAL), twin(CROW_DOWN, CROW_PAL)];
  S.snowman = [0, 1, 2].map(st => { const c = snowmanFrame(st); return [c, G.flip(c)]; });
  S.sheep = [sheepFrame(false), sheepFrame(true)].map(c => [c, G.flip(c)]);
  S.tractor = [0, 1, 2, 3].map(f => { const c = tractorCanvas(f); return [c, G.flip(c)]; });
  S.bauble = [0, 1, 2, 3].map(baubleFrame);
  S.snowball = snowballCanvas();
  S.boss = {};
  S.bossFrame = (mood, scale) => {
    const key = mood + '_' + scale.toFixed(2);
    if (!S.boss[key]) { const c = bossFrame(mood, scale); S.boss[key] = [c, G.flip(c), G.tint(c, '#ffffff')]; }
    return S.boss[key];
  };
  S.star = [1, 0.62, 0.22, 0.62].map(starFrame);
  S.gift = [0, 1, 2, 3].map(f => giftCanvas(f, false));
  S.giftUsed = giftCanvas(0, true);
  S.weg = wegCanvas(); S.knieper = knieperCanvas(); S.bell = bellCanvas(); S.mug = mugCanvas();
  S.candle = [candleCanvas(false, 0), candleCanvas(true, 0), candleCanvas(true, 1)];
  S.sign = signCanvas();
  S.blazer = [hornblazerFrame(false), hornblazerFrame(true)];
  S.feather = feather(); S.note = note();
  S.heart = heart(true); S.heartEmpty = heart(false); S.clock = clockIcon();
  S.townSign = {}; S.arrowSign = {};
  S.getTownSign = n => S.townSign[n] || (S.townSign[n] = townSignCanvas(n));
  S.getArrowSign = n => S.arrowSign[n] || (S.arrowSign[n] = arrowSignCanvas(n));

  // tegels per thema
  S.tiles = {};
  for (const th in THEMES) {
    const t = S.tiles[th] = { ground: {} };
    for (let v = 0; v < 4; v++) for (let top = 0; top < 2; top++) for (let l = 0; l < 2; l++) for (let r = 0; r < 2; r++)
      t.ground[`${top}${l}${r}${v}`] = groundTile(th, !!top, !!l, !!r, v);
  }
  S.brick = brickTile(true); S.brickPlain = brickTile(false);
  S.wall = wallTile(false); S.wallTop = wallTile(true);
  S.hay = hayTile();
  S.ice = [0, 1, 2, 3].map(v => iceTile(true, v)); S.iceFill = [0, 1, 2, 3].map(v => iceTile(false, v));
  S.iceBlock = iceBlockTile();
  S.plank = plankTile(); S.bridge = bridgeTile();
  S.water = [0, 1, 2, 3].map(waterTile);
  S.holly = hollyTile();
};
