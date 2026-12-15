'use strict';
/* =========================================================
   Levels: de route van Hans langs de Vecht
   Dalfsen → Ommen → de bevroren Vecht bij Bruchterveld → Hardenberg → Evenementenhal
   ========================================================= */
const TL = { E: 0, GROUND: 1, BRICK: 2, GIFT: 3, USED: 4, PLANK: 5, WALL: 6, ICE: 7, WATER: 8, HOLLY: 9, BRIDGE: 10, HAY: 11, ICEBLOCK: 12 };
const SOLID = new Set([1, 2, 3, 4, 6, 7, 11, 12]);
const ONEWAY = new Set([5, 10]);
const SLIPPERY = new Set([7, 12]);
const ROWS = 14;

class LB {
  constructor(w, meta) {
    this.w = w; this.h = ROWS;
    this.t = new Uint8Array(w * ROWS);
    this.gifts = {}; this.ents = []; this.deco = []; this.wind = []; this.checks = [];
    Object.assign(this, meta);
  }
  set(x, y, v) { if (x >= 0 && x < this.w && y >= 0 && y < ROWS) this.t[y * this.w + x] = v; }
  get(x, y) { return (x >= 0 && x < this.w && y >= 0 && y < ROWS) ? this.t[y * this.w + x] : 0; }
  fill(x0, y0, x1, y1, v) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, v); return this; }
  ground(x0, x1, h = 2, v = TL.GROUND) { for (let x = x0; x < x1; x++) for (let y = ROWS - h; y < ROWS; y++) this.set(x, y, v); return this; }
  gap(x0, x1) { for (let x = x0; x < x1; x++) for (let y = 0; y < ROWS; y++) this.set(x, y, TL.E); return this; }
  water(x0, x1) { for (let x = x0; x < x1; x++) { for (let y = 0; y < ROWS; y++) this.set(x, y, TL.E); this.set(x, 12, TL.WATER); this.set(x, 13, TL.WATER); } return this; }
  blocks(x, y, str) {
    const map = { B: TL.BRICK, S: TL.WALL, H: TL.HAY, I: TL.ICEBLOCK, U: TL.USED, G: TL.GROUND, W: TL.ICE };
    [...str].forEach((ch, i) => {
      if (ch === '.') return;
      if (map[ch] !== undefined) { this.set(x + i, y, map[ch]); return; }
      this.set(x + i, y, TL.GIFT);
      this.gifts[y * this.w + x + i] = { '?': 'star', '5': 'multi', '!': 'power', 'L': 'weg', 'C': 'bell', 'M': 'mug', 'K': 'knieper' }[ch] || 'star';
    });
    return this;
  }
  plat(x, y, len) { for (let i = 0; i < len; i++) this.set(x + i, y, TL.PLANK); return this; }
  bridge(x0, x1, y) { for (let x = x0; x < x1; x++) this.set(x, y, TL.BRIDGE); return this; }
  holly(x, n = 1) { for (let i = 0; i < n; i++) { const y = this.surface(x + i); this.set(x + i, y - 1, TL.HOLLY); } return this; }
  surface(x) { for (let y = 0; y < ROWS; y++) if (SOLID.has(this.get(x, y))) return y; return ROWS; }
  stairs(x, n, dir = 1, v = TL.WALL) {
    for (let i = 0; i < n; i++) { const hgt = dir > 0 ? i + 1 : n - i; const top = this.surface(x + i); for (let k = 1; k <= hgt; k++) this.set(x + i, top - k, v); }
    return this;
  }
  e(type, x, y, o = {}) { this.ents.push(Object.assign({ type, tx: x, ty: y }, o)); return this; }
  stars(x, y, n, dx = 1, dy = 0) { for (let i = 0; i < n; i++) this.e('star', x + i * dx, y + i * dy); return this; }
  arc(x, y, n) { for (let i = 0; i < n; i++) { const f = n > 1 ? i / (n - 1) : 0.5; this.e('star', x + i, y - Math.round(Math.sin(f * Math.PI) * 2)); } return this; }
  candle(x, y) { this.e('candle', x, y); return this; }
  sign(x, y, text, touchText) { this.e('sign', x, y, { text, touchText }); return this; }
  check(x, y) { this.e('check', x, y); this.checks.push(x); return this; }
  end(x, y, name) { this.e('end', x, y, { name }); this.endX = x; return this; }
  town(x, y, name) { this.deco.push({ type: 'town', tx: x, ty: y, name }); return this; }
  windZone(x0, x1, force) { this.wind.push({ x0: x0 * TS, x1: x1 * TS, force }); return this; }
}

const LEVELS = [];

/* ---------- 1. Dalfsen ---------- */
LEVELS.push(() => {
  const L = new LB(212, {
    num: 1, name: 'Dalfsen', theme: 'dorp', music: 'jingle', time: 300, clock: '11:00',
    intro: 'Hans vertrekt uit Dalfsen. Om half twee begint het Kerstfeest in de Evenementenhal in Hardenberg. Op weg!',
    next: 'OMMEN',
  });
  L.ground(0, 212);
  L.town(1, 12, 'DALFSEN');
  L.sign(6, 12, 'Lopen: pijltjes < >. Springen: SPATIE. Hoe langer je drukt, hoe hoger je springt!', 'Lopen: knoppen < >. Springen: knop A. Hoe langer je drukt, hoe hoger!');
  L.arc(9, 10, 4);
  L.sign(14, 12, 'Stoot met je hoofd tegen een cadeau. Er zit altijd iets leuks in!');
  L.blocks(16, 8, 'B?B5B');
  L.sign(24, 12, 'Een boze gans! Spring er bovenop.');
  L.e('goose', 29, 12);
  L.candle(33, 12);
  L.arc(37, 9, 4);
  L.gap(38, 41);
  L.blocks(46, 8, '?!?');
  L.sign(44, 12, 'In een cadeau zit soms een midwinterhoorn. Blaas erop met X: dan vluchten de vijanden!', 'In een cadeau zit soms een midwinterhoorn. Blaas erop met knop B!');
  L.e('goose', 53, 12); L.e('goose', 56, 12);
  L.fill(60, 10, 61, 11, TL.HAY); L.fill(62, 9, 62, 11, TL.HAY);
  L.stars(60, 8, 3);
  L.plat(66, 8, 4); L.stars(66, 7, 4);
  L.sign(71, 12, 'Pas op: egels prikken! Spring eroverheen of blaas op je hoorn.');
  L.e('hedge', 77, 12);
  L.candle(80, 12);
  L.gap(84, 87); L.plat(84, 9, 3);
  L.blocks(90, 8, 'BBBB'); L.blocks(91, 4, '?C?');
  L.e('snowman', 97, 12);
  L.check(103, 12);
  // moestuin en heuveltje
  L.ground(108, 118, 4);
  L.e('goose', 112, 10);
  L.candle(116, 10);
  L.stars(109, 8, 3);
  L.gap(121, 125); L.plat(121, 9, 4); L.stars(121, 8, 4);
  L.blocks(128, 8, 'B?BLB');
  L.e('crow', 134, 7);
  L.e('hedge', 138, 12);
  L.e('goose', 143, 12);
  L.stairs(147, 4, 1);
  L.gap(151, 154);
  L.stairs(154, 4, -1);
  L.stars(151, 6, 3);
  L.candle(160, 12);
  L.e('snowman', 166, 12);
  L.blocks(170, 8, '?B?B?');
  L.e('goose', 175, 12); L.e('goose', 178, 12);
  L.water(182, 186); L.bridge(182, 186, 12);
  L.e('crow', 190, 6);
  L.plat(192, 9, 3); L.plat(196, 7, 3); L.stars(196, 6, 3);
  L.candle(200, 12);
  L.e('hedge', 203, 12);
  L.end(207, 12, 'OMMEN');
  return L;
});

/* ---------- 2. Ommen ---------- */
LEVELS.push(() => {
  const L = new LB(232, {
    num: 2, name: 'Ommen', theme: 'heide', music: 'deck', time: 320, clock: '11:45',
    intro: 'Langs molen Den Oordt, Kasteel Eerde en de schapen van de Lemelerberg. Op de schapen kun je extra hoog springen!',
    next: 'BRUCHTERVELD',
  });
  L.ground(0, 232);
  L.town(1, 12, 'OMMEN');
  L.e('sheep', 9, 12, { range: 3 });
  L.sign(6, 12, 'Spring op een schaap: dan vlieg je extra hoog!');
  L.stars(8, 5, 4);
  L.blocks(11, 4, '?!?');
  L.e('goose', 18, 12);
  L.sign(20, 12, 'Pas op voor de hulst: die prikt! Spring eroverheen.');
  L.holly(22, 2);
  L.candle(26, 12);
  L.ground(28, 36, 4); L.ground(36, 42, 6);
  L.e('crow', 34, 6);
  L.stars(37, 6, 4);
  L.gap(42, 46);
  L.ground(46, 50, 4);
  L.e('hedge', 52, 12);
  L.blocks(55, 8, 'B5B');
  L.e('sheep', 60, 12, { range: 2 });
  L.stars(59, 3, 3); L.blocks(62, 2, 'L');
  L.holly(66, 3);
  L.e('goose', 72, 12); L.e('goose', 74, 12);
  L.candle(78, 12);
  // brug over de Vecht
  L.water(82, 96); L.bridge(82, 88, 12); L.bridge(90, 96, 12);
  L.e('crow', 88, 7);
  L.stars(87, 8, 3);
  L.check(100, 12);
  L.blocks(104, 8, '?B?B'); L.blocks(105, 4, 'C');
  L.e('snowman', 110, 12);
  L.ground(114, 124, 3); L.ground(117, 121, 5);
  L.e('hedge', 115, 11);
  L.candle(119, 9);
  L.e('sheep', 128, 12, { range: 2 });
  L.stars(127, 3, 4);
  L.gap(131, 135);
  L.plat(131, 8, 4);
  L.holly(137, 2);
  L.e('goose', 142, 12);
  L.e('crow', 147, 5); L.e('crow', 152, 8);
  L.blocks(150, 8, 'B!B');
  L.ground(156, 160, 3); L.ground(160, 164, 5); L.ground(164, 168, 7);
  L.gap(168, 172);
  L.ground(172, 176, 5);
  L.stars(168, 5, 4);
  L.e('snowman', 180, 12);
  L.candle(184, 12);
  L.e('sheep', 189, 12, { range: 2 });
  L.blocks(192, 3, '?5?');
  L.e('hedge', 197, 12); L.e('hedge', 200, 12);
  L.holly(204, 2);
  L.e('goose', 209, 12);
  L.stairs(212, 4, 1);
  L.gap(216, 218);
  L.stars(215, 6, 3);
  L.end(226, 12, 'BRUCHTERVELD');
  return L;
});

/* ---------- 3. De bevroren Vecht bij Bruchterveld ---------- */
LEVELS.push(() => {
  const L = new LB(242, {
    num: 3, name: 'De Vecht', theme: 'ijs', music: 'stille', time: 340, clock: '12:30',
    intro: 'De Vecht is bevroren! Schaats over het gladde ijs naar Bruchterveld. Let op de wakken en de harde wind.',
    next: 'HARDENBERG',
  });
  L.ground(0, 12);
  L.ground(12, 242, 2, TL.ICE);
  L.sign(5, 12, 'Glad ijs! Hans glijdt door. Remmen gaat langzaam.');
  L.stars(13, 10, 5);
  L.blocks(18, 8, 'I?I');
  L.e('goose', 24, 12);
  L.water(28, 31);
  L.candle(34, 12);
  L.e('snowman', 39, 12);
  L.water(43, 47);
  L.e('floe', 43, 11, { x0: 43, x1: 46, w: 2 });
  L.blocks(50, 8, '5'); L.blocks(51, 8, 'I'); L.blocks(52, 8, '!');
  L.e('crow', 56, 7);
  L.windZone(60, 84, -0.028);
  L.sign(58, 12, 'Harde wind tegen! Blijf doorlopen.');
  L.stars(62, 9, 6, 3, 0);
  L.e('goose', 67, 12); L.e('goose', 71, 12);
  L.water(75, 78);
  L.candle(80, 12);
  L.ground(84, 96, 2, TL.GROUND);
  // dijk met trekker
  L.ground(86, 96, 4);
  L.e('tractor', 95, 10);
  L.sign(84, 12, 'Trekker op de dijk! Spring erop of eroverheen.');
  L.check(98, 12);
  L.water(102, 118);
  L.e('floe', 102, 11, { x0: 102, x1: 107, w: 3 });
  L.e('floe', 110, 11, { x0: 109, x1: 117, w: 3 });
  L.stars(104, 8, 3); L.stars(111, 7, 3);
  L.e('crow', 112, 5);
  L.blocks(121, 8, '?I?I?');
  L.e('snowman', 127, 12);
  L.e('hedge', 131, 12);
  L.candle(135, 12);
  L.windZone(138, 160, -0.03);
  L.water(140, 143); L.water(148, 151);
  L.e('goose', 145, 12);
  L.e('crow', 152, 6);
  L.stars(140, 9, 3); L.stars(148, 9, 3);
  L.blocks(156, 8, 'C');
  L.blocks(160, 8, 'IIII'); L.blocks(161, 4, 'M');
  L.e('snowman', 166, 12); L.e('snowman', 172, 12);
  L.water(176, 190);
  L.e('floe', 176, 11, { x0: 176, x1: 181, w: 2 });
  L.e('floe', 183, 11, { x0: 182, x1: 189, w: 2 });
  L.stars(181, 6, 4);
  L.candle(193, 12);
  L.e('goose', 197, 12); L.e('goose', 200, 12); L.e('hedge', 204, 12);
  L.blocks(207, 8, 'L');
  L.ground(212, 242, 2, TL.GROUND);
  L.e('crow', 214, 6);
  L.blocks(218, 8, '?B?');
  L.end(234, 12, 'HARDENBERG');
  return L;
});

/* ---------- 4. Hardenberg ---------- */
LEVELS.push(() => {
  const L = new LB(252, {
    num: 4, name: 'Hardenberg', theme: 'stad', music: 'wish', time: 360, clock: '13:00',
    intro: 'Bijna! Door het centrum van Hardenberg, langs de Oude Kerk en de kerstmarkt. Pas op voor rollende kerstballen!',
    next: 'EVENEMENTENHAL',
  });
  L.ground(0, 252);
  L.town(1, 12, 'HARDENBERG');
  L.sign(6, 12, 'Kerstballen rollen van de trap. Spring erover of erop!');
  L.stairs(12, 4, 1); L.fill(16, 8, 19, 11, TL.WALL);
  L.e('baubles', 18, 8, { every: 200 });
  L.stairs(20, 4, -1);
  L.stars(13, 6, 4);
  L.e('goose', 28, 12);
  L.plat(32, 8, 5); L.stars(32, 7, 5);
  L.candle(38, 12);
  L.blocks(42, 8, 'B?B!B');
  L.e('snowman', 49, 12);
  L.gap(53, 57);
  L.plat(53, 9, 2); L.plat(56, 7, 2);
  L.e('crow', 60, 6);
  L.fill(64, 9, 72, 11, TL.WALL); L.e('baubles', 71, 9, { every: 170 });
  L.stars(64, 7, 8);
  L.e('hedge', 76, 12);
  L.e('goose', 80, 12); L.e('goose', 83, 12);
  L.candle(86, 12);
  L.blocks(89, 8, '5'); L.blocks(93, 4, 'L');
  L.plat(91, 7, 3);
  L.check(100, 12);
  L.gap(104, 108); L.plat(104, 8, 4);
  L.e('crow', 106, 4);
  L.e('snowman', 112, 12);
  L.stairs(116, 5, 1); L.fill(121, 7, 124, 11, TL.WALL);
  L.e('baubles', 123, 7, { every: 160 });
  L.gap(125, 129);
  L.stairs(129, 5, -1);
  L.stars(125, 5, 4);
  L.e('hedge', 136, 12); L.e('goose', 140, 12);
  L.blocks(144, 8, '?C?');
  L.candle(150, 12);
  L.e('crow', 154, 5); L.e('crow', 158, 8);
  L.holly(161, 2);
  L.e('snowman', 166, 12);
  L.gap(170, 175); L.plat(170, 10, 2); L.plat(173, 8, 2);
  L.fill(178, 10, 186, 11, TL.WALL); L.e('baubles', 185, 10, { every: 150 });
  L.e('goose', 189, 12); L.e('goose', 192, 12); L.e('hedge', 196, 12);
  L.blocks(199, 8, 'BMB');
  L.candle(205, 12);
  L.e('snowman', 210, 12);
  L.stairs(214, 4, 1); L.gap(218, 222); L.stairs(222, 4, -1);
  L.stars(218, 6, 4);
  L.e('crow', 230, 6);
  L.blocks(233, 8, '?K?');
  L.end(244, 12, 'EVENEMENTENHAL');
  return L;
});

/* ---------- 5. Het plein voor de Evenementenhal (eindbaas) ---------- */
LEVELS.push(() => {
  const L = new LB(58, {
    num: 5, name: 'Evenementenhal', theme: 'plein', music: 'baas', time: 300, clock: '13:25',
    intro: 'Het is bijna half twee... maar Koning Kou staat voor de deur van de Evenementenhal! Maak hem duizelig (blaas op je midwinterhoorn!) en spring dan op zijn hoofd.',
    next: null, boss: true,
  });
  L.ground(0, 58);
  L.blocks(6, 8, '!K!');
  L.e('boss', 44, 12);
  L.arenaX = 36;
  return L;
});
