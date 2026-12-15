'use strict';
/* =========================================================
   Hans op weg naar het Kerstfeest — grafische basis
   Interne resolutie 224 pixels hoog, tegels van 16 px.
   De breedte groeit mee met het scherm (400 tot MAXW), zodat er op
   brede telefoons en in volledig scherm geen zwarte balken zijn.
   ========================================================= */
let W = 400;
const H = 224, TS = 16, MAXW = 512;
const G = {};

G.mk = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0);
  c.x = c.getContext('2d');
  c.x.imageSmoothingEnabled = false;
  return c;
};

/* ---------- kleuren ---------- */
const _rgbCache = new Map();
G.rgb = (hex) => {
  let v = _rgbCache.get(hex);
  if (v) return v;
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  _rgbCache.set(hex, v);
  return v;
};
G.hex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
G.mix = (a, b, t) => { const A = G.rgb(a), B = G.rgb(b); return G.hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
G.shade = (a, f) => f < 0 ? G.mix(a, '#000000', -f) : G.mix(a, '#ffffff', f);

/* ---------- toeval (voorspelbaar) ---------- */
G.rng = (seed) => {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
};
G.hash = (x, y, s = 0) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1103515245);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
G.bayer = (x, y) => (BAYER[((y & 3) << 2) | (x & 3)] + 0.5) / 16;

/* ---------- direct tekenen op een context ---------- */
G.rect = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
G.px = (c, x, y, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), 1, 1); };

// Verticaal verloop met ordered dithering (retro banden)
G.vgrad = (c, x0, y0, w, h, stops, bands = 5) => {
  const img = c.createImageData(w, h), d = img.data;
  const cols = stops.map(s => G.rgb(s[1]));
  for (let j = 0; j < h; j++) {
    const t = h > 1 ? j / (h - 1) : 0;
    let i = 0;
    while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
    const t0 = stops[i][0], t1 = stops[i + 1][0];
    const f = Math.max(0, Math.min(1, (t - t0) / ((t1 - t0) || 1)));
    const q = f * bands;
    const lo = Math.floor(q), fr = q - lo;
    for (let k = 0; k < w; k++) {
      const b = (fr > G.bayer(x0 + k, y0 + j)) ? lo + 1 : lo;
      const tt = Math.min(1, b / bands);
      const A = cols[i], B = cols[i + 1];
      const p = (j * w + k) * 4;
      d[p] = A[0] + (B[0] - A[0]) * tt; d[p + 1] = A[1] + (B[1] - A[1]) * tt; d[p + 2] = A[2] + (B[2] - A[2]) * tt; d[p + 3] = 255;
    }
  }
  c.putImageData(img, x0, y0);
};

// Gedithered rechthoek tussen twee kleuren (f = 0..1 aandeel kleur b)
G.dith = (c, x, y, w, h, a, b, f) => {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    c.fillStyle = (f > G.bayer(x + i, y + j)) ? b : a;
    c.fillRect(x + i, y + j, 1, 1);
  }
};

G.line = (c, x0, y0, x1, y1, col, th = 1) => {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  c.fillStyle = col;
  const o = Math.floor(th / 2);
  for (let n = 0; n < 2000; n++) {
    c.fillRect(x0 - o, y0 - o, th, th);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
};

G.ellipse = (c, cx, cy, rx, ry, col) => {
  c.fillStyle = col;
  const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx), y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
  for (let y = y0; y <= y1; y++) {
    const ny = (y + 0.5 - cy) / ry;
    if (Math.abs(ny) > 1) continue;
    const half = rx * Math.sqrt(1 - ny * ny);
    const a = Math.round(cx - half), b = Math.round(cx + half);
    if (b > a) c.fillRect(a, y, b - a, 1);
  }
};

G.poly = (c, pts, col) => {
  c.fillStyle = col;
  let minY = Infinity, maxY = -Infinity;
  for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
    const yy = y + 0.5, xs = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy)) xs.push(a[0] + (yy - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
    }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const xa = Math.round(xs[i]), xb = Math.round(xs[i + 1]);
      if (xb > xa) c.fillRect(xa, y, xb - xa, 1);
    }
  }
};

/* ---------- pixelbuffer voor sprites ---------- */
class PB {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (c && x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
  get(x, y) { x = Math.round(x); y = Math.round(y); return (x >= 0 && y >= 0 && x < this.w && y < this.h) ? this.d[y * this.w + x] : null; }
  clear(x, y) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = null; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, typeof c === 'function' ? c(x + i, y + j, i, j) : c); }
  ellipse(cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++)
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1) this.set(x, y, typeof c === 'function' ? c(x, y, nx, ny) : c);
      }
  }
  line(x0, y0, x1, y1, c, th = 1) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    const o = (th - 1) / 2;
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      for (let a = 0; a < th; a++) for (let b = 0; b < th; b++) this.set(Math.round(x - o + a), Math.round(y - o + b), c);
    }
  }
  poly(pts, c) {
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (const p of pts) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) for (let x = Math.floor(minX); x <= Math.ceil(maxX); x++) {
      const px = x + 0.5, py = y + 0.5;
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const a = pts[i], b = pts[j];
        if (((a[1] > py) !== (b[1] > py)) && (px < (b[0] - a[0]) * (py - a[1]) / (b[1] - a[1]) + a[0])) inside = !inside;
      }
      if (inside) this.set(x, y, typeof c === 'function' ? c(x, y) : c);
    }
  }
  strings(rows, pal, ox = 0, oy = 0) {
    for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) {
      const ch = rows[y][x];
      if (ch !== '.' && ch !== ' ' && pal[ch]) this.set(ox + x, oy + y, pal[ch]);
    }
  }
  outline(col, diag = false) {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.d[y * this.w + x]) continue;
      let n = this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1);
      if (!n && diag) n = this.get(x - 1, y - 1) || this.get(x + 1, y - 1) || this.get(x - 1, y + 1) || this.get(x + 1, y + 1);
      if (n) add.push(x, y);
    }
    for (let i = 0; i < add.length; i += 2) this.d[add[i + 1] * this.w + add[i]] = col;
    return this;
  }
  canvas() {
    const c = G.mk(this.w, this.h);
    const img = c.x.createImageData(this.w, this.h);
    for (let i = 0; i < this.d.length; i++) {
      const col = this.d[i];
      if (!col) continue;
      const v = G.rgb(col);
      img.data[i * 4] = v[0]; img.data[i * 4 + 1] = v[1]; img.data[i * 4 + 2] = v[2]; img.data[i * 4 + 3] = 255;
    }
    c.x.putImageData(img, 0, 0);
    return c;
  }
}
G.PB = PB;

G.flip = (src) => {
  const c = G.mk(src.width, src.height);
  c.x.translate(src.width, 0); c.x.scale(-1, 1); c.x.drawImage(src, 0, 0);
  return c;
};
G.spr = (rows, pal) => {
  const w = Math.max(...rows.map(r => r.length));
  const pb = new PB(w, rows.length);
  pb.strings(rows, pal);
  return pb.canvas();
};
// Silhouet in één kleur (voor knipperen bij geraakt worden)
G.tint = (src, col) => {
  const c = G.mk(src.width, src.height);
  c.x.drawImage(src, 0, 0);
  c.x.globalCompositeOperation = 'source-in';
  c.x.fillStyle = col; c.x.fillRect(0, 0, src.width, src.height);
  return c;
};

/* ---------- 5x7 pixellettertype ---------- */
const FONT_SRC = {
  ';': '.....|..#..|.....|.....|..#..|..#..|.#...',
  'A': '.###.|#...#|#...#|#####|#...#|#...#|#...#', 'B': '####.|#...#|#...#|####.|#...#|#...#|####.',
  'C': '.###.|#...#|#....|#....|#....|#...#|.###.', 'D': '####.|#...#|#...#|#...#|#...#|#...#|####.',
  'E': '#####|#....|#....|####.|#....|#....|#####', 'F': '#####|#....|#....|####.|#....|#....|#....',
  'G': '.###.|#...#|#....|#.###|#...#|#...#|.####', 'H': '#...#|#...#|#...#|#####|#...#|#...#|#...#',
  'I': '.###.|..#..|..#..|..#..|..#..|..#..|.###.', 'J': '..###|...#.|...#.|...#.|#..#.|#..#.|.##..',
  'K': '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#', 'L': '#....|#....|#....|#....|#....|#....|#####',
  'M': '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#', 'N': '#...#|#...#|##..#|#.#.#|#..##|#...#|#...#',
  'O': '.###.|#...#|#...#|#...#|#...#|#...#|.###.', 'P': '####.|#...#|#...#|####.|#....|#....|#....',
  'Q': '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#', 'R': '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
  'S': '.####|#....|#....|.###.|....#|....#|####.', 'T': '#####|..#..|..#..|..#..|..#..|..#..|..#..',
  'U': '#...#|#...#|#...#|#...#|#...#|#...#|.###.', 'V': '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..',
  'W': '#...#|#...#|#...#|#.#.#|#.#.#|#.#.#|.#.#.', 'X': '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#',
  'Y': '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..', 'Z': '#####|....#|...#.|..#..|.#...|#....|#####',
  '0': '.###.|#...#|#..##|#.#.#|##..#|#...#|.###.', '1': '..#..|.##..|..#..|..#..|..#..|..#..|.###.',
  '2': '.###.|#...#|....#|...#.|..#..|.#...|#####', '3': '#####|...#.|..#..|...#.|....#|#...#|.###.',
  '4': '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.', '5': '#####|#....|####.|....#|....#|#...#|.###.',
  '6': '..##.|.#...|#....|####.|#...#|#...#|.###.', '7': '#####|....#|...#.|..#..|.#...|.#...|.#...',
  '8': '.###.|#...#|#...#|.###.|#...#|#...#|.###.', '9': '.###.|#...#|#...#|.####|....#|...#.|.##..',
  ' ': '.....|.....|.....|.....|.....|.....|.....', '.': '.....|.....|.....|.....|.....|.##..|.##..',
  ',': '.....|.....|.....|.....|.##..|..#..|.#...', '!': '..#..|..#..|..#..|..#..|..#..|.....|..#..',
  '?': '.###.|#...#|....#|...#.|..#..|.....|..#..', ':': '.....|.##..|.##..|.....|.##..|.##..|.....',
  '-': '.....|.....|.....|.###.|.....|.....|.....', '+': '.....|..#..|..#..|#####|..#..|..#..|.....',
  "'": '..#..|..#..|.#...|.....|.....|.....|.....', '"': '.#.#.|.#.#.|.....|.....|.....|.....|.....',
  '/': '....#|....#|...#.|..#..|.#...|#....|#....', '(': '...#.|..#..|.#...|.#...|.#...|..#..|...#.',
  ')': '.#...|..#..|...#.|...#.|...#.|..#..|.#...', 'x': '.....|.....|#...#|.#.#.|..#..|.#.#.|#...#',
  '=': '.....|.....|#####|.....|#####|.....|.....', '&': '.##..|#..#.|#.#..|.#...|#.#.#|#..#.|.##.#',
  '<': '...#.|..##.|.###.|####.|.###.|..##.|...#.', '>': '.#...|.##..|.###.|.####|.###.|.##..|.#...',
  '^': '..#..|.###.|#####|..#..|..#..|..#..|.....', '*': '..#..|..#..|#####|.###.|.###.|##.##|#...#',
  '#': '.....|.#.#.|#####|#####|.###.|..#..|.....', '@': '..#..|..##.|..#.#|..#..|.##..|###..|.#...',
  '_': '.....|.....|.....|.....|.....|.....|#####', '%': '##..#|##.#.|...#.|..#..|.#...|.#.##|#..##',
};
// '<' '>' '^' = pijltjes, '*' = ster, '#' = hartje, '@' = muzieknoot
const FONT = {};
for (const k in FONT_SRC) FONT[k] = FONT_SRC[k].split('|');
const _fontCache = new Map();
const FONT_ORDER = Object.keys(FONT);
function fontAtlas(col) {
  let a = _fontCache.get(col);
  if (a) return a;
  a = G.mk(FONT_ORDER.length * 6, 7);
  a.x.fillStyle = col;
  FONT_ORDER.forEach((ch, i) => {
    const g = FONT[ch];
    for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) if (g[y][x] === '#') a.x.fillRect(i * 6 + x, y, 1, 1);
  });
  a.idx = {};
  FONT_ORDER.forEach((ch, i) => a.idx[ch] = i);
  _fontCache.set(col, a);
  return a;
}
G.textW = (s, scale = 1) => s.length * 6 * scale - scale;
G.text = (c, s, x, y, col = '#ffffff', o = {}) => {
  s = String(s).toUpperCase()
    .replace(/[ÉÈÊË]/g, 'E').replace(/[ÁÀÂÄ]/g, 'A').replace(/[ÓÒÔÖ]/g, 'O').replace(/[ÚÙÛÜ]/g, 'U').replace(/[ÍÌÎÏ]/g, 'I');
  const sc = o.scale || 1;
  const w = G.textW(s, sc);
  if (o.align === 'center') x -= Math.floor(w / 2);
  else if (o.align === 'right') x -= w;
  x = Math.round(x); y = Math.round(y);
  if (o.shadow) G.text(c, s, x, y + sc, o.shadow, { scale: sc });
  if (o.outline) {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) G.text(c, s, x + dx * sc, y + dy * sc, o.outline, { scale: sc });
  }
  const a = fontAtlas(col);
  for (let i = 0; i < s.length; i++) {
    let gi = a.idx[s[i]];
    if (gi === undefined) gi = a.idx['?'];
    c.drawImage(a, gi * 6, 0, 5, 7, x + i * 6 * sc, y, 5 * sc, 7 * sc);
  }
  return w;
};
G.wrap = (s, max) => {
  const out = [];
  for (const para of String(s).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      if ((line + (line ? ' ' : '') + word).length > max) { if (line) out.push(line); line = word; }
      else line += (line ? ' ' : '') + word;
    }
    out.push(line);
  }
  return out;
};

// Tekstvak in pixelstijl
G.panel = (c, x, y, w, h, o = {}) => {
  const bg = o.bg || '#16224a', br = o.border || '#f3e6c0', sh = o.shadow || '#0a1026';
  G.rect(c, x + 2, y + 2, w, h, 'rgba(0,0,0,0.35)');
  G.rect(c, x + 1, y, w - 2, h, br); G.rect(c, x, y + 1, w, h - 2, br);
  G.rect(c, x + 2, y + 1, w - 4, h - 2, sh); G.rect(c, x + 1, y + 2, w - 2, h - 4, sh);
  G.rect(c, x + 2, y + 2, w - 4, h - 4, bg);
  if (o.holly) {
    // hulsttakje in de hoek
    G.rect(c, x + 3, y + 3, 3, 2, '#2f7a3a'); G.rect(c, x + 6, y + 4, 3, 2, '#256a30');
    G.px(c, x + 5, y + 5, '#e23a3a'); G.px(c, x + 6, y + 6, '#ff5a50');
  }
};
