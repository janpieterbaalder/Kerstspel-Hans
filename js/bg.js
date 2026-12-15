'use strict';
/* =========================================================
   Achtergronden met parallax: Overijsselse plekken
   Dalfsen · Ommen · de Vecht bij Bruchterveld · Hardenberg
   ========================================================= */
const BG = {};
const LIGHT_COLS = ['#ff4a5a', '#4aff7a', '#ffd23a', '#4ab0ff', '#ffffff', '#ff8af0'];

/* ---------- algemene bouwstenen ---------- */
function snowLine(c, x, y, w, depth = 2, col = '#f4f8ff', sh = '#c9d6ee', seed = 1) {
  for (let i = 0; i < w; i++) {
    const d = depth + (G.hash(x + i, y, seed) > 0.6 ? 1 : 0);
    G.rect(c, x + i, y, 1, d, col);
    G.px(c, x + i, y + d, sh);
  }
}

function brickWall(c, x, y, w, h, base, mortar, var1) {
  G.rect(c, x, y, w, h, base);
  for (let j = 0; j < h; j++) {
    const row = Math.floor(j / 3);
    for (let i = 0; i < w; i++) {
      if (j % 3 === 2) { G.px(c, x + i, y + j, mortar); continue; }
      if ((i + (row % 2) * 3) % 6 === 5) { G.px(c, x + i, y + j, mortar); continue; }
      if (G.hash(x + i, y + j, 77) > 0.86) G.px(c, x + i, y + j, var1);
    }
  }
}

function windowLit(c, x, y, w, h, o = {}) {
  const frame = o.frame || '#efe8d8';
  G.rect(c, x - 1, y - 1, w + 2, h + 2, frame);
  if (o.dark) {
    G.rect(c, x, y, w, h, '#26304a');
    G.px(c, x + 1, y + 1, '#5a6a90');
  } else {
    G.rect(c, x, y, w, h, '#f6b84a');
    G.rect(c, x + 1, y + 1, Math.max(1, w - 2), Math.max(1, h - 2), '#ffd978');
    if (w > 3 && h > 3) G.rect(c, x + Math.floor(w / 2) - 1, y + Math.floor(h / 2) - 1, 2, 2, '#fff2b8');
  }
  if (w >= 5) G.rect(c, x + Math.floor(w / 2), y, 1, h, frame);
  if (h >= 6) G.rect(c, x, y + Math.floor(h / 2), w, 1, frame);
  if (o.star && !o.dark) { const cx = x + Math.floor(w / 2), cy = y + Math.floor(h / 2) - 1; G.px(c, cx, cy - 1, '#ffffff'); G.px(c, cx - 1, cy, '#ffffff'); G.px(c, cx + 1, cy, '#ffffff'); G.px(c, cx, cy + 1, '#ffffff'); }
  if (o.shutters) {
    const sc = o.shutters;
    for (let j = 0; j < h + 2; j++) {
      G.px(c, x - 3, y - 1 + j, (j % 2) ? sc[0] : sc[1]); G.px(c, x - 2, y - 1 + j, (j % 2) ? sc[1] : sc[0]);
      G.px(c, x + w + 1, y - 1 + j, (j % 2) ? sc[0] : sc[1]); G.px(c, x + w + 2, y - 1 + j, (j % 2) ? sc[1] : sc[0]);
    }
  }
  G.rect(c, x - 1, y + h + 1, w + 2, 1, '#f4f8ff');
}

function wreath(c, x, y) {
  for (let a = 0; a < 12; a++) { const t = a / 12 * Math.PI * 2; G.px(c, x + Math.round(Math.cos(t) * 2.5), y + Math.round(Math.sin(t) * 2.5), a % 3 ? '#2f7a3a' : '#1e5a2a'); }
  G.px(c, x, y + 3, '#e2283a'); G.px(c, x - 1, y + 3, '#e2283a'); G.px(c, x + 1, y + 3, '#e2283a');
}

function pine(c, x, by, h, o = {}) {
  const dark = o.dark || '#1c4632', mid = o.mid || '#285c42', light = o.light || '#367450', snow = o.snow || '#eef4ff', snow2 = o.snow2 || '#c9d6ee';
  G.rect(c, x - 1, by - Math.round(h * 0.18), 3, Math.round(h * 0.18), o.trunk || '#4a3424');
  const tiers = Math.max(2, Math.round(h / 9));
  const top = by - h;
  for (let i = 0; i < tiers; i++) {
    const t0 = top + i * (h * 0.82 / tiers), t1 = t0 + (h * 0.82 / tiers) * 1.5;
    const hwB = (h * 0.34) * (0.45 + 0.55 * (i + 1) / tiers);
    for (let y = Math.floor(t0); y < t1; y++) {
      const f = (y - t0) / (t1 - t0);
      const hw = hwB * f;
      for (let xx = Math.round(x - hw); xx <= Math.round(x + hw); xx++) {
        let col = mid;
        if (xx > x + hw * 0.25) col = dark;
        else if (xx < x - hw * 0.45) col = light;
        const edge = (y - t0) < 2 || f > 0.82;
        if (f > 0.78 && G.hash(xx, y, 5) > 0.45) col = snow;
        else if (edge && xx < x && G.hash(xx, y, 6) > 0.5) col = snow;
        G.px(c, xx, y, col);
      }
      if (f > 0.9) { G.px(c, Math.round(x - hw), y, snow2); }
    }
  }
  G.px(c, x, top, snow); G.px(c, x, top + 1, snow);
  if (o.lights) {
    const out = [];
    for (let i = 0; i < Math.round(h / 3); i++) {
      const yy = top + 4 + G.hash(x, i, 9) * h * 0.75, f = (yy - top) / h;
      const xx = x + (G.hash(i, x, 4) - 0.5) * h * 0.55 * f;
      out.push({ x: Math.round(xx), y: Math.round(yy), col: LIGHT_COLS[i % LIGHT_COLS.length], ph: G.hash(i, x, 1) * 6 });
    }
    if (o.star) out.push({ x, y: top - 1, col: '#ffe680', ph: 0, big: true });
    return out;
  }
  return [];
}

function bareTree(c, x, by, h, col, snowCol, seed, lean = 0) {
  const r = G.rng(seed);
  const branch = (x0, y0, len, ang, depth, th) => {
    const x1 = x0 + Math.cos(ang) * len, y1 = y0 - Math.sin(ang) * len;
    G.line(c, x0, y0, x1, y1, col, th);
    if (snowCol && depth < 3 && Math.abs(Math.cos(ang)) > 0.35) G.px(c, Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2) - 1, snowCol);
    if (depth > 0) {
      const spread = 0.35 + r() * 0.3;
      branch(x1, y1, len * (0.62 + r() * 0.15), ang + spread, depth - 1, Math.max(1, th - 1));
      branch(x1, y1, len * (0.62 + r() * 0.15), ang - spread, depth - 1, Math.max(1, th - 1));
      if (r() > 0.6) branch(x1, y1, len * 0.5, ang + (r() - 0.5) * 0.4, depth - 2, 1);
    }
  };
  const trunkTop = by - h * 0.38;
  G.line(c, x, by, x + lean, trunkTop, col, Math.max(2, Math.round(h / 14)));
  branch(x + lean, trunkTop, h * 0.3, Math.PI / 2 + 0.05, 4, Math.max(1, Math.round(h / 20)));
}

// Knotwilg: typisch voor de Vechtoevers
function knotwilg(c, x, by, h, seed) {
  const r = G.rng(seed);
  const th = Math.round(h * 0.42);
  for (let j = 0; j < th; j++) {
    const w = 5 + (j > th - 4 ? 3 : 0) + (j < 3 ? 1 : 0);
    const cx = x + Math.round(Math.sin(j * 0.25) * 0.8);
    for (let i = 0; i < w; i++) {
      const xx = cx - Math.floor(w / 2) + i;
      G.px(c, xx, by - j, i === 0 ? '#2e241c' : (i > w - 3 ? '#3a2e24' : (G.hash(xx, j, seed) > 0.75 ? '#6a5848' : '#544436')));
    }
  }
  // knot met twijgen
  const kx = x, ky = by - th;
  G.ellipse(c, kx, ky, 5, 3, '#4a3a2c');
  for (let i = 0; i < 22; i++) {
    const a = Math.PI / 2 + (r() - 0.5) * 1.6;
    const len = h * (0.35 + r() * 0.45);
    const sx = kx + (r() - 0.5) * 7;
    G.line(c, sx, ky, sx + Math.cos(a) * len, ky - Math.sin(a) * len, r() > 0.5 ? '#b0703a' : '#8a5a34', 1);
  }
  G.ellipse(c, kx - 1, ky - 2, 4, 1.6, '#f4f8ff');
}

function fence(c, x, y, w, col = '#6a4428') {
  for (let i = 0; i < w; i += 8) { G.rect(c, x + i, y, 2, 10, col); G.px(c, x + i, y - 1, '#f4f8ff'); G.px(c, x + i + 1, y - 1, '#f4f8ff'); }
  G.rect(c, x, y + 2, w, 1, col); G.rect(c, x, y + 6, w, 1, col);
  G.rect(c, x, y + 1, w, 1, '#eef4ff');
}

function lamppost(c, x, by, lights) {
  G.rect(c, x, by - 30, 2, 30, '#1e1e26'); G.rect(c, x - 1, by - 3, 4, 3, '#1e1e26');
  G.rect(c, x - 2, by - 36, 6, 6, '#1e1e26'); G.rect(c, x - 1, by - 35, 4, 4, '#ffe08a'); G.px(c, x, by - 34, '#ffffff');
  G.rect(c, x - 3, by - 37, 8, 1, '#1e1e26'); G.rect(c, x - 2, by - 38, 6, 1, '#f4f8ff');
  wreath(c, x + 1, by - 24);
  if (lights) lights.push({ x: x + 1, y: by - 33, col: '#ffe08a', ph: 0, glow: 10 });
}

function bush(c, x, by, w, h, dark, mid, seed) {
  const tops = new Array(w).fill(by);
  for (let i = 0; i < 5; i++) {
    const cx = x + (i + 0.5) * w / 5, ry = h * (0.55 + G.hash(i, seed, 2) * 0.45), rx = w / 5 + 2;
    G.ellipse(c, cx, by - ry, rx, ry, i % 2 ? dark : mid);
    for (let xx = Math.floor(cx - rx); xx <= Math.ceil(cx + rx); xx++) {
      const nx = (xx + 0.5 - cx) / rx;
      if (Math.abs(nx) >= 1 || xx < x || xx >= x + w) continue;
      const top = Math.round(by - ry - ry * Math.sqrt(1 - nx * nx));
      if (top < tops[xx - x]) tops[xx - x] = top;
    }
  }
  for (let i = 0; i < w; i++) if (tops[i] < by) { G.rect(c, x + i, tops[i] + 1, 1, 2, '#f4f8ff'); G.px(c, x + i, tops[i] + 3, '#c9d6ee'); }
}

function hills(c, baseY, amp, freq, seed, fill, top, wBase, hTo = H) {
  const w = c.canvas.width;
  for (let x = 0; x < w; x++) {
    const y = Math.round(baseY - amp * (0.55 * Math.sin(x * freq + seed) + 0.3 * Math.sin(x * freq * 2.3 + seed * 2) + 0.15 * Math.sin(x * freq * 5.1 + seed * 3)));
    G.rect(c, x, y, 1, hTo - y, fill);
    if (top) { G.rect(c, x, y, 1, 2, top[0]); G.px(c, x, y + 2, top[1]); }
  }
}

/* ---------- gebouwen ---------- */
function house(c, x, by, o, lights, smoke) {
  const w = o.w, h = o.h, wall = o.wall || '#8e3e2c', mortar = o.mortar || '#6a2c20';
  brickWall(c, x, by - h, w, h, wall, mortar, G.shade(wall, 0.12));
  const roofH = o.roofH || Math.round(w * 0.55);
  const topY = by - h;
  const type = o.type || 'gable';
  if (type === 'gable' || type === 'step' || type === 'neck') {
    if (type === 'gable') {
      G.poly(c, [[x - 2, topY], [x + w / 2, topY - roofH], [x + w + 2, topY]], o.roof || '#3a3e52');
      G.poly(c, [[x + 2, topY], [x + w / 2, topY - roofH + 4], [x + w - 2, topY]], wall);
      brickWall(c, x + 4, topY - roofH + 10, w - 8, roofH - 10, wall, mortar, G.shade(wall, 0.1));
      G.poly(c, [[x - 2, topY], [x + w / 2, topY - roofH], [x + w / 2, topY - roofH + 2], [x, topY]], '#f4f8ff');
      G.poly(c, [[x + w / 2, topY - roofH], [x + w + 2, topY], [x + w, topY], [x + w / 2, topY - roofH + 2]], '#d8e2f4');
    } else if (type === 'step') {
      const steps = 4, sw = w / (steps * 2);
      for (let i = 0; i < steps; i++) {
        const sx = x + i * sw, sy = topY - (i + 1) * (roofH / steps);
        brickWall(c, Math.round(sx), Math.round(sy), Math.round(w - 2 * i * sw), Math.round(roofH / steps) + 1, wall, mortar, G.shade(wall, 0.1));
        G.rect(c, Math.round(sx), Math.round(sy) - 1, Math.round(sw) + 1, 2, '#f4f8ff');
        G.rect(c, Math.round(x + w - (i + 1) * sw), Math.round(sy) - 1, Math.round(sw) + 1, 2, '#f4f8ff');
      }
    } else {
      const nw = w * 0.5, nx = x + (w - nw) / 2;
      brickWall(c, Math.round(nx), topY - roofH, Math.round(nw), roofH, wall, mortar, G.shade(wall, 0.1));
      G.ellipse(c, nx, topY - 2, 5, 5, wall); G.ellipse(c, nx + nw, topY - 2, 5, 5, wall);
      G.rect(c, Math.round(nx) - 1, topY - roofH - 2, Math.round(nw) + 2, 3, '#efe8d8');
      G.rect(c, Math.round(nx) - 1, topY - roofH - 3, Math.round(nw) + 2, 1, '#f4f8ff');
    }
    if (o.gableWin !== false) windowLit(c, Math.round(x + w / 2 - 2), topY - Math.round(roofH * 0.55), 4, 5, { dark: o.dark });
  } else if (type === 'eaves') {
    G.poly(c, [[x - 4, topY], [x + 6, topY - roofH], [x + w - 6, topY - roofH], [x + w + 4, topY]], o.roof || '#7a2a22');
    for (let j = 0; j < roofH; j += 3) G.rect(c, x - 4 + Math.round(10 * (1 - j / roofH)), topY - j, w + 8 - Math.round(20 * (1 - j / roofH)), 1, G.shade(o.roof || '#7a2a22', -0.25));
    G.poly(c, [[x - 4, topY - 2], [x + 6, topY - roofH], [x + w - 6, topY - roofH], [x + w + 4, topY - 2], [x + w + 4, topY - Math.round(roofH * 0.45)], [x - 4, topY - Math.round(roofH * 0.45)]], '#f4f8ff');
    G.rect(c, x - 4, topY - Math.round(roofH * 0.45), w + 8, 1, '#c9d6ee');
    if (o.dormer) { const dx = x + w / 2 - 5; G.rect(c, dx, topY - roofH * 0.7, 10, 8, wall); G.rect(c, dx - 1, topY - roofH * 0.7 - 2, 12, 3, '#f4f8ff'); windowLit(c, dx + 3, topY - roofH * 0.7 + 2, 4, 4, {}); }
  }
  // schoorsteen
  if (o.chimney !== false) {
    const cx = Math.round(x + w * (type === 'eaves' ? 0.75 : 0.7));
    const cy = topY - Math.round(roofH * (type === 'eaves' ? 0.95 : 0.5)) - 6;
    G.rect(c, cx, cy, 5, 9, '#5a2a1e'); G.rect(c, cx - 1, cy - 1, 7, 2, '#3a3a40'); G.rect(c, cx - 1, cy - 2, 7, 1, '#f4f8ff');
    if (smoke) smoke.push({ x: cx + 2, y: cy - 3 });
  }
  // ramen per verdieping
  const floors = Math.max(1, Math.floor((h - 4) / 13));
  const cols = Math.max(1, Math.floor((w - 4) / 10));
  for (let f = 0; f < floors; f++) {
    for (let i = 0; i < cols; i++) {
      const wx = Math.round(x + 4 + i * ((w - 8) / cols) + ((w - 8) / cols - 6) / 2);
      const wy = by - h + 4 + f * 13;
      if (f === floors - 1 && o.door && i === Math.floor(cols / 2)) continue;
      const dark = o.dark || G.hash(wx, wy, 3) < (o.darkChance ?? 0.25);
      windowLit(c, wx, wy, 6, 8, { dark, star: G.hash(wx, wy, 8) > 0.7, shutters: o.shutters });
    }
  }
  if (o.door) {
    const dx = Math.round(x + w / 2 - 3);
    G.rect(c, dx - 1, by - 13, 8, 13, '#efe8d8');
    G.rect(c, dx, by - 12, 6, 12, o.doorCol || '#2a5a3a');
    G.rect(c, dx + 1, by - 11, 4, 4, G.shade(o.doorCol || '#2a5a3a', 0.15));
    G.px(c, dx + 4, by - 6, '#ffd23a');
    wreath(c, dx + 3, by - 9);
  }
  // kerstverlichting langs de goot
  if (o.lights && lights) {
    for (let i = 0; i <= w; i += 3) lights.push({ x: x + i, y: topY - 1 + (i % 6 === 0 ? 1 : 0), col: LIGHT_COLS[(i / 3) % LIGHT_COLS.length | 0], ph: i * 0.7 });
  }
  if (o.sign) {
    const sw = G.textW(o.sign) + 6;
    const sx = Math.round(x + w / 2 - sw / 2), sy = by - h - 1;
    G.rect(c, sx, sy, sw, 11, '#1a1a26'); G.rect(c, sx + 1, sy + 1, sw - 2, 9, o.signCol || '#2a4a8a');
    G.text(c, o.sign, sx + 3, sy + 2, '#ffe9a8');
  }
}

// Saksische boerderij met uilenbord en paardenkoppen — typisch Overijssel
function saxonFarm(c, x, by, lights, smoke) {
  const w = 76, wallH = 22, gH = 44, topY = by - wallH;
  // dak (riet) aan de zijkanten
  G.poly(c, [[x - 10, topY + 4], [x + w / 2, topY - gH - 2], [x + w + 10, topY + 4]], '#6a5a3a');
  for (let j = 0; j < gH; j += 2) {
    const f = j / gH, hw = (w / 2 + 10) * (1 - f);
    G.rect(c, Math.round(x + w / 2 - hw), topY + 4 - j, Math.round(hw * 2), 1, j % 4 ? '#7a6844' : '#5a4a30');
  }
  // dikke sneeuwlaag op het riet
  G.poly(c, [[x - 10, topY + 1], [x + w / 2, topY - gH - 2], [x + w + 10, topY + 1], [x + w + 10, topY - 3], [x + w / 2, topY - gH - 6], [x - 10, topY - 3]], '#f4f8ff');
  G.poly(c, [[x - 10, topY + 4], [x - 4, topY + 4], [x + w / 2, topY - gH + 2], [x + w / 2, topY - gH - 2]], '#eef4ff');
  // houten gevelbeschot
  G.poly(c, [[x + 4, topY], [x + w / 2, topY - gH + 6], [x + w - 4, topY]], '#3a2a1e');
  for (let i = x + 5; i < x + w - 4; i += 3) {
    const f = 1 - Math.abs(i - (x + w / 2)) / (w / 2 - 4);
    const top = topY - (gH - 6) * f + 2;
    if (top < topY - 2) G.line(c, i, topY - 1, i, top, '#4a3626', 1);
  }
  G.poly(c, [[x + 4, topY], [x + 8, topY], [x + w / 2, topY - gH + 10], [x + w / 2, topY - gH + 6]], '#2a1e14');
  // uilenbord
  G.rect(c, x + w / 2 - 4, topY - gH + 12, 8, 6, '#f4f0e4'); G.ellipse(c, x + w / 2, topY - gH + 15, 1.6, 1.6, '#1a1410');
  // gekruiste paardenkoppen
  G.line(c, x + w / 2 - 6, topY - gH - 10, x + w / 2 + 2, topY - gH - 1, '#f4f0e4', 2);
  G.line(c, x + w / 2 + 6, topY - gH - 10, x + w / 2 - 2, topY - gH - 1, '#f4f0e4', 2);
  G.rect(c, x + w / 2 - 8, topY - gH - 12, 3, 3, '#f4f0e4'); G.rect(c, x + w / 2 + 5, topY - gH - 12, 3, 3, '#f4f0e4');
  G.px(c, x + w / 2 - 9, topY - gH - 10, '#f4f0e4'); G.px(c, x + w / 2 + 8, topY - gH - 10, '#f4f0e4');
  // bakstenen onderbouw
  brickWall(c, x, topY, w, wallH, '#8e3e2c', '#6a2c20', '#a04a36');
  // grote baanderdeur met boog
  const dx = x + w / 2 - 12;
  G.rect(c, dx - 1, topY + 2, 26, wallH - 2, '#efe8d8');
  G.ellipse(c, dx + 12, topY + 4, 13, 4, '#efe8d8');
  G.rect(c, dx, topY + 4, 24, wallH - 4, '#2a6a44');
  G.ellipse(c, dx + 12, topY + 5, 12, 3, '#2a6a44');
  for (let i = 0; i < 24; i += 6) { G.line(c, dx + i, by - 1, dx + i + 5, topY + 6, '#f4f0e4', 1); }
  G.rect(c, dx + 11, topY + 4, 2, wallH - 4, '#1a4a2e');
  // ramen met luiken (rood-wit)
  windowLit(c, x + 5, topY + 6, 6, 8, { shutters: ['#c8283a', '#f4f0e4'] });
  windowLit(c, x + w - 11, topY + 6, 6, 8, { shutters: ['#c8283a', '#f4f0e4'], star: true });
  G.rect(c, x - 10, topY + 3, w + 20, 2, '#f4f8ff');
  if (lights) for (let i = 0; i < 22; i++) lights.push({ x: Math.round(dx + i * 1.1), y: topY + 1, col: LIGHT_COLS[i % 6], ph: i });
  if (smoke) smoke.push({ x: x + w - 16, y: topY - 20 });
}

function church(c, x, by, o, lights) {
  const naveW = o.naveW || 70, naveH = o.naveH || 34, tw = o.tw || 22, th = o.th || 66;
  const nx = x + tw - 2;
  // schip
  brickWall(c, nx, by - naveH, naveW, naveH, '#9a5a40', '#7a3e2c', '#aa6a4a');
  G.poly(c, [[nx - 2, by - naveH], [nx + 8, by - naveH - 22], [nx + naveW - 8, by - naveH - 22], [nx + naveW + 4, by - naveH]], '#3a4058');
  G.poly(c, [[nx - 2, by - naveH - 1], [nx + 8, by - naveH - 22], [nx + naveW - 8, by - naveH - 22], [nx + naveW + 4, by - naveH - 1], [nx + naveW + 4, by - naveH - 10], [nx - 2, by - naveH - 10]], '#f4f8ff');
  G.rect(c, nx - 2, by - naveH - 10, naveW + 6, 1, '#c9d6ee');
  for (let i = 0; i < 4; i++) {
    const wx = nx + 8 + i * ((naveW - 12) / 4);
    G.rect(c, wx - 1, by - naveH + 6, 8, 20, '#d8c8b0');
    G.ellipse(c, wx + 3, by - naveH + 7, 4, 3, '#d8c8b0');
    G.rect(c, wx, by - naveH + 7, 6, 18, '#e8a840');
    G.ellipse(c, wx + 3, by - naveH + 8, 3, 2.4, '#e8a840');
    for (let j = 0; j < 18; j += 3) G.rect(c, wx, by - naveH + 7 + j, 6, 1, '#b8782a');
    G.rect(c, wx + 2, by - naveH + 6, 1, 19, '#6a4a2a');
    G.px(c, wx + 1, by - naveH + 10, '#ffe8a0'); G.px(c, wx + 4, by - naveH + 16, '#ffe8a0');
  }
  // toren
  brickWall(c, x, by - th, tw, th, '#8a4a34', '#6a3424', '#9a5a40');
  G.rect(c, x, by - th, 1, th, '#6a3424'); G.rect(c, x + tw - 2, by - th, 2, th, '#5a2a1e');
  // galmgaten
  for (const gy of [by - th + 8]) for (let i = 0; i < 2; i++) {
    const gx = x + 4 + i * 8;
    G.rect(c, gx, gy, 5, 10, '#2a1a14'); G.ellipse(c, gx + 2.5, gy, 2.5, 2, '#2a1a14');
    for (let j = 1; j < 10; j += 2) G.rect(c, gx, gy + j, 5, 1, '#5a4a3a');
  }
  // uurwerk
  const cx = x + tw / 2, cy = by - th + 28;
  G.ellipse(c, cx, cy, 5.5, 5.5, '#2a2a34'); G.ellipse(c, cx, cy, 4.5, 4.5, '#f4f0dc');
  G.line(c, cx, cy, cx, cy - 3, '#1a1a26'); G.line(c, cx, cy, cx + 2, cy + 1, '#1a1a26');
  G.px(c, cx, cy - 4, '#c8a040'); G.px(c, cx + 4, cy, '#c8a040'); G.px(c, cx, cy + 4, '#c8a040'); G.px(c, cx - 4, cy, '#c8a040');
  // deur
  G.rect(c, x + tw / 2 - 4, by - 14, 8, 14, '#d8c8b0'); G.ellipse(c, x + tw / 2, by - 14, 4, 3, '#d8c8b0');
  G.rect(c, x + tw / 2 - 3, by - 13, 6, 13, '#4a2a1a'); G.ellipse(c, x + tw / 2, by - 13, 3, 2.4, '#4a2a1a');
  wreath(c, x + tw / 2, by - 9);
  // spits
  const sp = o.spire || 'needle';
  const ty = by - th;
  G.rect(c, x - 1, ty - 2, tw + 2, 3, '#d8c8b0'); G.rect(c, x - 1, ty - 3, tw + 2, 1, '#f4f8ff');
  if (sp === 'needle') {
    const sh = o.spireH || 44;
    G.poly(c, [[x + 1, ty - 2], [cx, ty - 2 - sh], [x + tw - 1, ty - 2]], '#3a4058');
    G.poly(c, [[cx, ty - 2 - sh], [x + tw - 1, ty - 2], [cx + 2, ty - 2]], '#2a2e44');
    for (let j = 6; j < sh; j += 9) G.px(c, cx - Math.round((tw / 2) * (1 - j / sh)) + 2, ty - 2 - (sh - j), '#f4f8ff');
    G.line(c, x + 1, ty - 3, cx - 1, ty - sh, '#e8eefc', 1);
    G.rect(c, cx, ty - sh - 10, 1, 9, '#c8a040');
    G.rect(c, cx - 2, ty - sh - 9, 5, 1, '#c8a040');
    // weerhaan
    G.rect(c, cx - 2, ty - sh - 13, 4, 2, '#ffd23a'); G.px(c, cx + 2, ty - sh - 14, '#ffd23a'); G.px(c, cx - 3, ty - sh - 14, '#ffd23a'); G.px(c, cx + 2, ty - sh - 15, '#e2283a');
  } else if (sp === 'saddle') {
    G.poly(c, [[x - 1, ty - 2], [cx, ty - 20], [x + tw + 1, ty - 2]], '#3a4058');
    G.poly(c, [[x - 1, ty - 3], [cx, ty - 20], [cx, ty - 17], [x + 3, ty - 3]], '#f4f8ff');
    G.rect(c, cx, ty - 30, 1, 10, '#c8a040');
    G.rect(c, cx - 2, ty - 33, 4, 2, '#ffd23a'); G.px(c, cx + 2, ty - 34, '#ffd23a');
  } else {
    // ingesnoerde spits met bol
    G.poly(c, [[x + 1, ty - 2], [cx, ty - 14], [x + tw - 1, ty - 2]], '#3a4058');
    G.ellipse(c, cx, ty - 18, 5, 5, '#3a4058'); G.px(c, cx - 2, ty - 21, '#f4f8ff');
    G.poly(c, [[cx - 3, ty - 21], [cx, ty - 44], [cx + 3, ty - 21]], '#3a4058');
    G.rect(c, cx, ty - 52, 1, 8, '#c8a040');
    G.rect(c, cx - 2, ty - 55, 4, 2, '#ffd23a');
  }
  if (lights) lights.push({ x: cx, y: cy, col: '#fff2c8', ph: 0, glow: 8 });
}

// Kasteel Rechteren (Dalfsen) aan de Vecht
function castleRechteren(c, x, by, lights) {
  // gracht
  G.rect(c, x - 20, by - 6, 170, 10, '#3a5a8a');
  for (let i = 0; i < 170; i += 2) if (G.hash(i, 3, 3) > 0.6) G.px(c, x - 20 + i, by - 5 + (i % 3), '#6a8ac0');
  for (let i = 0; i < 170; i += 7) G.rect(c, x - 20 + i, by - 6, 4, 1, '#e8f2ff');
  const b = by - 6;
  // hoofdgebouw
  brickWall(c, x + 22, b - 34, 76, 34, '#a85a44', '#7a3e2c', '#b86a50');
  G.poly(c, [[x + 18, b - 34], [x + 30, b - 54], [x + 90, b - 54], [x + 102, b - 34]], '#3a4058');
  G.poly(c, [[x + 18, b - 35], [x + 30, b - 54], [x + 90, b - 54], [x + 102, b - 35], [x + 102, b - 42], [x + 18, b - 42]], '#f4f8ff');
  for (let i = 0; i < 6; i++) for (let f = 0; f < 2; f++) windowLit(c, x + 28 + i * 11, b - 30 + f * 14, 5, 9, { frame: '#f4f0e4', dark: G.hash(i, f, 2) > 0.65, shutters: ['#d8a020', '#2a2a2a'] });
  // dakkapellen
  for (let i = 0; i < 3; i++) { const dx = x + 36 + i * 20; G.rect(c, dx, b - 50, 8, 8, '#a85a44'); G.poly(c, [[dx - 1, b - 50], [dx + 4, b - 55], [dx + 9, b - 50]], '#f4f8ff'); windowLit(c, dx + 2, b - 48, 4, 5, {}); }
  // grote vierkante toren
  brickWall(c, x, b - 66, 26, 66, '#9a4e3a', '#6e3424', '#aa5e48');
  G.rect(c, x + 24, b - 66, 2, 66, '#6e3424');
  for (let f = 0; f < 4; f++) windowLit(c, x + 9, b - 58 + f * 15, 6, 9, { frame: '#f4f0e4', dark: f === 0 });
  // trapgevel-achtige kanteelrand + spits dak
  for (let i = 0; i < 26; i += 5) G.rect(c, x + i, b - 70, 3, 4, '#9a4e3a');
  G.poly(c, [[x - 2, b - 68], [x + 13, b - 104], [x + 28, b - 68]], '#343a52');
  G.poly(c, [[x - 2, b - 69], [x + 13, b - 104], [x + 13, b - 98], [x + 3, b - 69]], '#f4f8ff');
  G.rect(c, x + 13, b - 112, 1, 8, '#c8a040'); G.rect(c, x + 11, b - 113, 5, 2, '#ffd23a');
  // ronde hoektoren
  brickWall(c, x + 98, b - 44, 16, 44, '#a85a44', '#7a3e2c', '#b86a50');
  G.poly(c, [[x + 96, b - 44], [x + 106, b - 64], [x + 116, b - 44]], '#343a52');
  G.poly(c, [[x + 96, b - 45], [x + 106, b - 64], [x + 106, b - 58], [x + 99, b - 45]], '#f4f8ff');
  windowLit(c, x + 103, b - 36, 4, 7, { frame: '#f4f0e4' });
  // brug
  G.rect(c, x + 50, b - 2, 22, 3, '#6a4a3a'); G.rect(c, x + 50, b - 4, 22, 1, '#3a2a20');
  G.rect(c, x + 54, b - 14, 14, 12, '#f4f0e4'); G.rect(c, x + 56, b - 12, 10, 10, '#3a2214'); wreath(c, x + 61, b - 9);
  // spiegeling in het water
  for (let j = 0; j < 6; j++) for (let i = 0; i < 110; i += 3) if (G.hash(i, j, 12) > 0.55) G.px(c, x + i, by - 5 + j, j % 2 ? '#7a4a40' : '#5a3a40');
  if (lights) { for (let i = 0; i < 6; i++) lights.push({ x: x + 30 + i * 11, y: b - 26, col: '#ffe08a', ph: i, glow: 4 }); }
}

// Kasteel Eerde (Ommen): klassiek, symmetrisch huis met gracht
function kasteelEerde(c, x, by, lights) {
  const w = 120, h = 48, b = by - 6;
  G.rect(c, x - 16, by - 6, w + 32, 10, '#3a5a8a');
  for (let i = 0; i < w + 32; i += 5) G.rect(c, x - 16 + i, by - 6, 3, 1, '#e8f2ff');
  brickWall(c, x, b - h, w, h, '#9a4632', '#6e2e20', '#aa5640');
  // middenrisaliet met fronton
  brickWall(c, x + 44, b - h - 6, 32, h + 6, '#a24c36', '#6e2e20', '#b25c46');
  G.poly(c, [[x + 41, b - h - 6], [x + 60, b - h - 20], [x + 79, b - h - 6]], '#efe8d8');
  G.poly(c, [[x + 45, b - h - 7], [x + 60, b - h - 17], [x + 75, b - h - 7]], '#a24c36');
  G.ellipse(c, x + 60, b - h - 11, 2.5, 2.5, '#efe8d8');
  // kroonlijst
  G.rect(c, x - 2, b - h - 3, w + 4, 3, '#efe8d8'); G.rect(c, x - 2, b - h - 4, w + 4, 1, '#f4f8ff');
  // schilddak met schoorstenen
  G.poly(c, [[x, b - h - 3], [x + 14, b - h - 26], [x + w - 14, b - h - 26], [x + w, b - h - 3]], '#343a52');
  G.poly(c, [[x, b - h - 4], [x + 14, b - h - 26], [x + w - 14, b - h - 26], [x + w, b - h - 4], [x + w, b - h - 12], [x, b - h - 12]], '#f4f8ff');
  for (const cx of [x + 22, x + w - 26]) { G.rect(c, cx, b - h - 34, 5, 10, '#7a3424'); G.rect(c, cx - 1, b - h - 35, 7, 2, '#f4f8ff'); }
  // ramen (schuiframen)
  for (let f = 0; f < 3; f++) for (let i = 0; i < 9; i++) {
    const wx = x + 6 + i * 12.6, wy = b - h + 4 + f * 15;
    if (f === 2 && i === 4) continue;
    windowLit(c, Math.round(wx), Math.round(wy), 5, 10, { frame: '#f4f0e4', dark: G.hash(i, f, 21) > 0.7, star: i === 4 });
  }
  // voordeur en bordes
  G.rect(c, x + 55, b - 16, 10, 16, '#efe8d8'); G.rect(c, x + 56, b - 15, 8, 15, '#2a3a5a'); wreath(c, x + 60, b - 10);
  G.rect(c, x + 48, b - 2, 24, 2, '#c8c0b0'); G.rect(c, x + 50, b - 4, 20, 2, '#d8d0c0');
  for (let j = 0; j < 6; j++) for (let i = 0; i < w; i += 3) if (G.hash(i, j, 22) > 0.55) G.px(c, x + i, by - 5 + j, j % 2 ? '#7a4a40' : '#5a3a40');
  if (lights) for (let i = 0; i < 9; i++) lights.push({ x: Math.round(x + 8 + i * 12.6), y: b - h + 9, col: '#ffe08a', ph: i * 0.5, glow: 3 });
}

// Molen Den Oordt (Ommen); wieken bewegen apart
function molen(c, x, by) {
  const h = 70, wb = 30, wt = 16;
  for (let j = 0; j < h; j++) {
    const f = j / h, hw = (wb / 2) * (1 - f) + (wt / 2) * f;
    for (let i = Math.round(-hw); i <= Math.round(hw); i++) {
      let col = (i > hw * 0.35) ? '#4a2c22' : (i < -hw * 0.55 ? '#7a4a38' : '#5e3a2c');
      if ((j % 4 === 0) && G.hash(i, j, 31) > 0.4) col = G.shade(col, -0.15);
      G.px(c, x + i, by - j, col);
    }
  }
  // stelling (omloop)
  const sy = by - 26;
  G.rect(c, x - 22, sy, 44, 3, '#6a4428'); G.rect(c, x - 22, sy - 1, 44, 1, '#f4f8ff');
  for (let i = -22; i <= 22; i += 4) G.rect(c, x + i, sy - 7, 1, 7, '#4a2c1a');
  G.rect(c, x - 22, sy - 7, 44, 1, '#4a2c1a'); G.rect(c, x - 22, sy - 8, 44, 1, '#eef4ff');
  G.line(c, x - 20, sy + 3, x - 12, sy + 12, '#4a2c1a'); G.line(c, x + 20, sy + 3, x + 12, sy + 12, '#4a2c1a');
  // deur en ramen
  G.rect(c, x - 3, sy - 14, 6, 9, '#efe8d8'); G.rect(c, x - 2, sy - 13, 4, 8, '#2a5a3a');
  G.rect(c, x - 4, by - 12, 8, 12, '#efe8d8'); G.rect(c, x - 3, by - 11, 6, 11, '#2a5a3a');
  windowLit(c, x - 2, by - 48, 4, 5, {}); windowLit(c, x + 3, by - 36, 3, 4, { dark: true });
  // kap
  const ky = by - h;
  G.ellipse(c, x, ky, 11, 8, '#3a3a44');
  G.rect(c, x - 11, ky, 22, 3, '#2a2a34');
  G.ellipse(c, x - 1, ky - 3, 9, 4, '#f4f8ff');
  G.rect(c, x - 10, ky + 2, 20, 1, '#1a1a24');
  return { x: x + 9, y: ky - 1 };
}

function drawSails(ctx, hx, hy, ang, len) {
  ctx.fillStyle = '#2a2018';
  for (let k = 0; k < 4; k++) {
    const a = ang + k * Math.PI / 2;
    const ca = Math.cos(a), sa = Math.sin(a), pa = Math.cos(a + Math.PI / 2), pb = Math.sin(a + Math.PI / 2);
    for (let t = 2; t < len; t++) {
      const rx = hx + ca * t, ry = hy + sa * t;
      ctx.fillStyle = '#3a2a1e'; ctx.fillRect(Math.round(rx), Math.round(ry), 1, 1);
      if (t > 7) {
        for (let s = 1; s <= 6; s++) {
          const px = rx + pa * s, py = ry + pb * s;
          const lattice = (t % 4 === 0) || s === 6;
          ctx.fillStyle = lattice ? '#4a3a2a' : (t < len * 0.6 && s > 1 ? '#efe8d8' : 'rgba(0,0,0,0)');
          if (lattice || (t < len * 0.6 && s > 1)) ctx.fillRect(Math.round(px), Math.round(py), 1, 1);
        }
      }
    }
  }
  ctx.fillStyle = '#1a1410'; ctx.fillRect(Math.round(hx) - 1, Math.round(hy) - 1, 3, 3);
}

function kraam(c, x, by, label, col, lights) {
  const w = Math.max(44, G.textW(label) + 12);
  G.rect(c, x + 2, by - 30, 2, 30, '#5a3a22'); G.rect(c, x + w - 4, by - 30, 2, 30, '#5a3a22');
  G.rect(c, x, by - 12, w, 12, '#8a5a32'); G.rect(c, x, by - 13, w, 2, '#c8945a');
  for (let i = 3; i < w - 3; i += 5) { G.rect(c, x + i, by - 16, 3, 3, ['#e2283a', '#ffd23a', '#2f8a3e', '#f0a050'][(i / 5 | 0) % 4]); }
  G.rect(c, x + 3, by - 30, w - 6, 16, '#3a2a20');
  G.rect(c, x + 6, by - 27, w - 12, 10, '#ffcf6a');
  // luifel met schulprand
  for (let i = -2; i < w + 2; i++) {
    const stripe = Math.floor((i + 2) / 5) % 2;
    G.rect(c, x + i, by - 40, 1, 8, stripe ? '#f4f0e4' : col);
    if ((i + 2) % 5 < 4) G.px(c, x + i, by - 32, stripe ? '#f4f0e4' : col);
  }
  G.rect(c, x - 2, by - 42, w + 4, 2, '#f4f8ff');
  G.rect(c, x + w / 2 - G.textW(label) / 2 - 3, by - 50, G.textW(label) + 6, 10, '#1a1a26');
  G.text(c, label, x + w / 2, by - 48, '#ffe9a8', { align: 'center' });
  if (lights) for (let i = 0; i < w; i += 3) lights.push({ x: x + i, y: by - 31, col: LIGHT_COLS[(i / 3 | 0) % 6], ph: i });
  return w;
}

function bicycleRack(c, x, by, n) {
  G.rect(c, x, by - 4, n * 9 + 4, 1, '#8a8a96');
  for (let i = 0; i < n; i++) {
    const bx = x + 2 + i * 9;
    const col = ['#1a1a26', '#2a4a8a', '#8a2a2a', '#2a6a3a'][i % 4];
    for (let a = 0; a < 12; a++) { const t = a / 12 * Math.PI * 2; G.px(c, bx + 1 + Math.round(Math.cos(t) * 2.5), by - 3 + Math.round(Math.sin(t) * 2.5), '#2a2a30'); }
    G.px(c, bx + 1, by - 3, '#8a8a96');
    G.line(c, bx + 1, by - 3, bx + 4, by - 8, col); G.line(c, bx + 4, by - 8, bx + 7, by - 8, col);
    G.px(c, bx + 3, by - 9, '#1a1a1a'); G.rect(c, bx + 6, by - 10, 2, 1, '#1a1a1a');
    G.px(c, bx + 3, by - 10, '#f4f8ff');
  }
}

function koekEnZopie(c, x, by, lights) {
  const w = 64;
  G.poly(c, [[x - 4, by - 26], [x + w / 2, by - 46], [x + w + 4, by - 26]], '#f4f0e4');
  for (let i = 0; i < 10; i++) G.line(c, x + w / 2, by - 46, x - 4 + i * (w + 8) / 9, by - 26, i % 2 ? '#c8283a' : '#f4f0e4', 1);
  G.poly(c, [[x + w / 2 - 6, by - 43], [x + w / 2, by - 47], [x + w / 2 + 6, by - 43]], '#f4f8ff');
  G.rect(c, x, by - 26, w, 26, '#6a3a22');
  G.rect(c, x + 4, by - 22, w - 8, 12, '#ffcf6a');
  G.rect(c, x + 2, by - 10, w - 4, 3, '#8a5a32'); G.rect(c, x + 2, by - 11, w - 4, 1, '#c8945a');
  // ketel met stoom
  G.ellipse(c, x + 14, by - 13, 5, 3, '#3a3a40');
  G.rect(c, x + 22, by - 16, 3, 5, '#f4f0e4'); G.rect(c, x + 27, by - 15, 3, 4, '#e2283a'); G.rect(c, x + 32, by - 16, 3, 5, '#f4f0e4');
  G.rect(c, x + 3, by - 35, w - 6, 10, '#1a1a26');
  G.text(c, 'KOEK&ZOPIE', x + w / 2, by - 33, '#ffe9a8', { align: 'center' });
  if (lights) for (let i = -4; i < w + 4; i += 3) lights.push({ x: x + i, y: by - 26, col: LIGHT_COLS[((i + 4) / 3 | 0) % 6], ph: i });
}

function reeds(c, x, by, w, seed) {
  const r = G.rng(seed);
  for (let i = 0; i < w; i += 2) {
    const h = 10 + r() * 16, lean = (r() - 0.5) * 4;
    G.line(c, x + i, by, x + i + lean, by - h, r() > 0.5 ? '#c8a868' : '#a08048', 1);
    G.rect(c, Math.round(x + i + lean) - 1, Math.round(by - h) - 2, 2, 4, '#7a5a34');
    if (r() > 0.6) G.px(c, Math.round(x + i + lean), Math.round(by - h) - 3, '#f4f8ff');
  }
}

/* ---------- Evenementenhal Hardenberg (wereld-achtergrond eindbaas) ---------- */
BG.hall = function (doorOpen) {
  const w = 420, h = 150;
  const c = G.mk(w, h + 4), x = c.x;
  const by = h;
  // achterste hoge hal
  G.rect(x, 20, by - 120, w - 40, 120, '#3a4a6a');
  for (let i = 20; i < w - 20; i += 4) G.rect(x, i, by - 120, 1, 120, '#2e3c5a');
  G.rect(x, 16, by - 124, w - 32, 5, '#26324c');
  G.rect(x, 16, by - 126, w - 32, 3, '#f4f8ff');
  // lagere voorbouw
  G.rect(x, 0, by - 70, w, 70, '#4a5c80');
  for (let i = 0; i < w; i += 5) G.rect(x, i, by - 70, 1, 70, '#3e4e70');
  G.rect(x, 0, by - 74, w, 5, '#2a3654'); G.rect(x, 0, by - 76, w, 3, '#f4f8ff');
  // groot bord
  const label = 'EVENEMENTENHAL';
  const lw = G.textW(label, 2) + 16;
  G.rect(x, w / 2 - lw / 2, by - 118, lw, 24, '#14182a');
  G.rect(x, w / 2 - lw / 2 + 2, by - 116, lw - 4, 20, '#1e2440');
  G.text(x, label, w / 2, by - 112, '#ffe9a8', { align: 'center', scale: 2, shadow: '#a0601a' });
  G.text(x, 'HARDENBERG', w / 2, by - 134, '#bcd0ff', { align: 'center' });
  // glazen entree
  const ex = w / 2 - 70, ew = 140, ey = by - 64;
  G.rect(x, ex - 3, ey - 3, ew + 6, 64 + 3, '#1a2038');
  G.rect(x, ex, ey, ew, 64, '#ffd080');
  G.vgrad(x, ex, ey, ew, 64, [[0, '#ffe8a8'], [1, '#f0a040']], 4);
  // binnen: kerstboom en mensen
  const tx = w / 2, tb = by - 4;
  G.poly(x, [[tx, ey + 6], [tx + 18, tb], [tx - 18, tb]], '#1e5a34');
  G.poly(x, [[tx, ey + 6], [tx + 18, tb], [tx + 4, tb]], '#174a2a');
  G.rect(x, tx - 2, ey + 2, 5, 5, '#ffe680'); G.px(x, tx, ey + 1, '#ffffff');
  for (let i = 0; i < 26; i++) { const yy = ey + 10 + G.hash(i, 1, 4) * 46, f = (yy - ey) / 64; G.px(x, Math.round(tx + (G.hash(i, 2, 4) - 0.5) * 34 * f), Math.round(yy), LIGHT_COLS[i % 6]); }
  for (let i = 0; i < 16; i++) {
    const px = ex + 6 + i * 8.4 + (i > 7 ? 10 : -4), ph = 18 + (i % 3) * 3;
    if (Math.abs(px - tx) < 20) continue;
    G.rect(x, Math.round(px), tb - ph, 5, ph, ['#2a3a6a', '#6a2a3a', '#2a5a3a', '#5a4a2a', '#4a2a5a'][i % 5]);
    G.ellipse(x, Math.round(px) + 2.5, tb - ph - 3, 2.6, 2.8, ['#f2b48c', '#d89a70', '#f0c0a0', '#b8805a'][i % 4]);
  }
  // kozijnen
  for (let i = 0; i <= ew; i += 20) G.rect(x, ex + i, ey, 2, 64, '#1a2038');
  G.rect(x, ex, ey + 20, ew, 2, '#1a2038');
  // deuren
  const dx = w / 2 - 20;
  if (!doorOpen) {
    G.rect(x, dx, by - 40, 40, 40, 'rgba(160,210,255,0.55)');
    G.rect(x, dx + 19, by - 40, 2, 40, '#1a2038');
    G.rect(x, dx + 15, by - 22, 2, 6, '#c0c8d8'); G.rect(x, dx + 23, by - 22, 2, 6, '#c0c8d8');
  } else {
    G.rect(x, dx - 2, by - 40, 6, 40, 'rgba(160,210,255,0.55)'); G.rect(x, dx + 36, by - 40, 6, 40, 'rgba(160,210,255,0.55)');
  }
  // luifel met lampjes
  G.rect(x, ex - 14, ey - 12, ew + 28, 6, '#2a3654'); G.rect(x, ex - 14, ey - 14, ew + 28, 2, '#f4f8ff');
  // vlaggen
  for (const fx of [24, 50, w - 54, w - 28]) {
    G.rect(x, fx, by - 110, 2, 110, '#c0c8d8');
    G.rect(x, fx + 2, by - 108, 14, 9, fx < w / 2 ? '#c8283a' : '#2a8a4a');
    G.rect(x, fx + 2, by - 104, 14, 2, '#f4f0e4');
  }
  // kerstbomen naast de ingang
  pine(x, ex - 26, by, 36, { lights: true }); pine(x, ex + ew + 26, by, 36, {});
  // ramen voorbouw
  for (let i = 0; i < 6; i++) { windowLit(x, 64 + i * 14 - (i > 2 ? 0 : 0), by - 56, 8, 12, { frame: '#1a2038' }); windowLit(x, w - 72 - i * 14, by - 56, 8, 12, { frame: '#1a2038' }); }
  return c;
};

/* ---------- lucht ---------- */
const SKIES = {
  // 11:00 ochtend, 11:45 helder, 12:30 middagzon, 13:00 sneeuwlucht, 13:25 zware sneeuwwolken
  dorp: [[0, '#4a6fb8'], [0.45, '#86a8dc'], [0.8, '#c8d6ee'], [1, '#eaf0f8']],
  heide: [[0, '#4676be'], [0.42, '#88acdc'], [0.78, '#cad9ee'], [1, '#eef2f8']],
  ijs: [[0, '#5c80c0'], [0.4, '#9ab6dc'], [0.75, '#d4e0ee'], [1, '#f0eee8']],
  stad: [[0, '#727fa0'], [0.5, '#9ea8c0'], [0.85, '#c4cad8'], [1, '#d4d8e2']],
  plein: [[0, '#545e7c'], [0.55, '#7e88a4'], [1, '#acb2c4']],
};

function cloud(c, cx, cy, w, cols, seed) {
  const r = G.rng(seed);
  const parts = [];
  for (let i = 0; i < 6; i++) parts.push([cx + (r() - 0.5) * w, cy + (r() - 0.3) * w * 0.12, w * (0.16 + r() * 0.12), w * (0.08 + r() * 0.06)]);
  parts.forEach(p => G.ellipse(c, p[0], p[1] + 2, p[2], p[3], cols[2]));
  parts.forEach(p => G.ellipse(c, p[0], p[1], p[2], p[3], cols[1]));
  parts.forEach(p => G.ellipse(c, p[0] - p[2] * 0.2, p[1] - p[3] * 0.35, p[2] * 0.7, p[3] * 0.6, cols[0]));
}

function skyCanvas(theme) {
  // zo breed als het breedste beeld; een smaller beeld laat de rechterkant weg
  const c = G.mk(MAXW, H), x = c.x;
  G.vgrad(x, 0, 0, MAXW, H, SKIES[theme], 6);
  // het is overdag (de kerstviering begint om half twee): geen maan en sterren
  const stars = [];
  if (theme === 'plein') {
    // zware sneeuwwolken: Koning Kou is in de buurt
    cloud(x, 70, 30, 150, ['#8e98b0', '#727c96', '#5c6682'], 3);
    cloud(x, 250, 50, 140, ['#8a94ac', '#6e7892', '#58627e'], 8);
    cloud(x, 380, 24, 110, ['#949eb6', '#78829c', '#626c88'], 12);
    cloud(x, 170, 84, 90, ['#9aa4ba', '#808aa2', '#6a748e'], 14);
    cloud(x, 470, 62, 120, ['#8e98b0', '#727c96', '#5c6682'], 16);
  } else if (theme === 'stad') {
    // grijze sneeuwlucht
    cloud(x, 80, 38, 140, ['#d0d6e2', '#b4bccc', '#98a2b8'], 3);
    cloud(x, 270, 58, 130, ['#ccd2de', '#aeb6c8', '#929cb4'], 8);
    cloud(x, 370, 26, 90, ['#d4dae4', '#b8c0d0', '#9ca6bc'], 11);
    cloud(x, 475, 66, 110, ['#ccd2de', '#aeb6c8', '#929cb4'], 13);
  } else if (theme === 'ijs') {
    // lage winterzon rond het middaguur
    for (let rr = 34; rr > 14; rr -= 5) G.ellipse(x, 300, 64, rr, rr, G.mix('#c8d8ec', '#fff2cc', (34 - rr) / 34 * 0.8));
    G.ellipse(x, 300, 64, 13, 13, '#fff6dc');
    cloud(x, 110, 60, 110, ['#ffffff', '#e2eaf6', '#b8c6e0'], 5);
    cloud(x, 210, 34, 70, ['#ffffff', '#e6ecf8', '#c0cce6'], 6);
    cloud(x, 455, 44, 80, ['#ffffff', '#e2eaf6', '#b8c6e0'], 15);
  } else if (theme === 'heide') {
    cloud(x, 80, 60, 100, ['#ffffff', '#e2eaf6', '#b4c2e0'], 2);
    cloud(x, 300, 40, 80, ['#ffffff', '#e6ecf8', '#bcc8e4'], 7);
    cloud(x, 465, 74, 90, ['#ffffff', '#e2eaf6', '#b4c2e0'], 17);
  } else {
    cloud(x, 70, 40, 110, ['#ffffff', '#dfe8f6', '#b0c0e0'], 1);
    cloud(x, 290, 70, 90, ['#ffffff', '#e4ecf8', '#b8c6e4'], 4);
    cloud(x, 200, 25, 60, ['#ffffff', '#e8eefa', '#c0cce6'], 9);
    cloud(x, 455, 36, 90, ['#ffffff', '#dfe8f6', '#b0c0e0'], 18);
  }
  return { c, stars };
}

/* ---------- lagen per thema ---------- */
function layer(widthPx, f) { const w = Math.ceil(widthPx * f) + MAXW + 40; const c = G.mk(w, H); return { c, f, lights: [], smoke: [], anims: [], labels: [] }; }

function buildDorp(Lw) {
  const far = layer(Lw, 0.12), mid = layer(Lw, 0.35), near = layer(Lw, 0.62);
  // verre bomenrij
  let x = far.c.x;
  hills(x, 168, 6, 0.03, 1, '#8a9cc8', ['#e4ecfa', '#c0cce8']);
  for (let i = 0; i < far.c.width; i += 5) { const h = 8 + G.hash(i, 1, 2) * 14; G.ellipse(x, i, 170 - h / 2, 4, h / 2, '#6f82b0'); G.px(x, i - 1, 170 - h, '#e4ecfa'); }
  for (let i = 30; i < far.c.width; i += 140) { G.rect(x, i, 160, 14, 10, '#7a6a8a'); G.poly(x, [[i - 2, 160], [i + 7, 152], [i + 16, 160]], '#e8eefa'); }
  G.rect(x, 0, 178, far.c.width, H - 178, '#e6eefa');
  for (let i = 0; i < far.c.width; i += 3) if (G.hash(i, 2, 7) > 0.5) G.px(x, i, 182 + (i % 7), '#cdd8ee');
  // midden: boerderijen, Grote Kerk Dalfsen, Kasteel Rechteren, moestuin
  x = mid.c.x;
  const mw = mid.c.width;
  G.rect(x, 0, 188, mw, H - 188, '#e8f0fc');
  let px = 10;
  const by = 196;
  const plan = ['farm', 'wilg', 'house', 'church', 'tuin', 'wilg', 'farm', 'castle', 'house', 'wilg', 'farm', 'tuin', 'house', 'church2', 'farm'];
  let k = 0;
  while (px < mw - 60) {
    const what = plan[k % plan.length]; k++;
    if (what === 'farm') { saxonFarm(x, px + 10, by, mid.lights, mid.smoke); if (k < 3) mid.labels.push({ x: px + 48, name: 'Saksische boerderij' }); px += 112; }
    else if (what === 'wilg') { for (let j = 0; j < 3; j++) knotwilg(x, px + 8 + j * 16, by, 34 + j * 3, px + j); px += 56; }
    else if (what === 'house') { house(x, px, by, { w: 30, h: 28, type: 'eaves', roof: '#7a2a22', door: true, lights: true, dormer: true }, mid.lights, mid.smoke); house(x, px + 36, by, { w: 26, h: 24, type: 'gable', door: true, wall: '#9a4a36' }, mid.lights, mid.smoke); px += 76; }
    else if (what === 'church' || what === 'church2') {
      church(x, px, by, { spire: 'needle', th: 70, spireH: 40 }, mid.lights);
      mid.labels.push({ x: px + 50, name: 'Grote Kerk - Dalfsen' });
      px += 110;
    }
    else if (what === 'castle') { castleRechteren(x, px + 20, by, mid.lights); mid.labels.push({ x: px + 70, name: 'Kasteel Rechteren - Dalfsen' }); px += 170; }
    else if (what === 'tuin') {
      // moestuin De Groene Hof: rijen boerenkool onder de sneeuw
      fence(x, px, by - 22, 80, '#7a5a3a');
      for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) {
        const kx = px + 6 + i * 8 + r * 2, ky = by - 6 - r * 4;
        G.ellipse(x, kx, ky, 3, 2.5, r % 2 ? '#3a6a5a' : '#4a7a6a'); G.px(x, kx - 1, ky - 2, '#f4f8ff'); G.px(x, kx + 1, ky - 1, '#6a9a8a');
      }
      mid.labels.push({ x: px + 40, name: 'Moestuin De Groene Hof' });
      px += 92;
    }
  }
  // nabij: heggen, hekjes, lantaarns, versierde boompjes
  x = near.c.x;
  const nw = near.c.width;
  for (let i = 0; i < nw; i += 26) {
    const r = G.hash(i, 3, 3);
    if (r < 0.35) bush(x, i, 206, 24, 12, '#1e4a30', '#2a5c3c', i);
    else if (r < 0.55) near.lights.push(...pine(x, i + 10, 208, 26 + r * 10, { lights: true, star: r < 0.45 }));
    else if (r < 0.7) lamppost(x, i + 8, 208, near.lights);
    else if (r < 0.85) fence(x, i, 196, 26);
  }
  return [far, mid, near];
}

function buildHeide(Lw) {
  const far = layer(Lw, 0.1), mid = layer(Lw, 0.33), near = layer(Lw, 0.62);
  let x = far.c.x;
  // Lemelerberg: heide onder de sneeuw met jeneverbessen
  hills(x, 130, 22, 0.012, 2, '#8a7a9a', ['#f0eef8', '#cfcae0']);
  hills(x, 150, 16, 0.02, 5, '#6e5a78', ['#eceaf6', '#c8c0da']);
  {
    const fw = far.c.width, img = x.getImageData(0, 130, fw, 70), d = img.data;
    for (let y = 0; y < 70; y++) for (let i = 0; i < fw; i++) {
      const p = (y * fw + i) * 4;
      if (d[p] === 0x6e && d[p + 1] === 0x5a && G.hash(i, y, 13) > 0.94) { d[p] = 0xe6; d[p + 1] = 0xe2; d[p + 2] = 0xf0; }
    }
    x.putImageData(img, 0, 130);
  }
  for (let i = 0; i < far.c.width; i += 9) {
    const yy = 150 - 16 * (0.55 * Math.sin(i * 0.02 + 5) + 0.3 * Math.sin(i * 0.046 + 10) + 0.15 * Math.sin(i * 0.102 + 15));
    if (G.hash(i, 1, 4) > 0.45) { G.rect(x, i, Math.round(yy) - 6, 2, 6, '#2a4a3e'); G.px(x, i, Math.round(yy) - 7, '#3a5a4e'); G.px(x, i + 1, Math.round(yy) - 6, '#f4f8ff'); }
    if (G.hash(i, 2, 4) > 0.88) { G.rect(x, i + 4, Math.round(yy) + 4, 3, 2, '#f4f0e4'); G.px(x, i + 3, Math.round(yy) + 4, '#2a2422'); }
  }
  far.labels.push({ x: 160, name: 'De Lemelerberg' });
  // midden: Vecht, molen Den Oordt, Kasteel Eerde, Ommen
  x = mid.c.x;
  const mw = mid.c.width;
  G.rect(x, 0, 180, mw, H - 180, '#e8eefa');
  G.rect(x, 0, 186, mw, 10, '#7aa0d0');
  for (let i = 0; i < mw; i += 4) G.rect(x, i, 186 + (i % 3), 3, 1, '#c8e0f8');
  let px = 20;
  const by = 190;
  const plan = ['pines', 'molen', 'house', 'eerde', 'pines', 'houses', 'molen', 'pines', 'eerde', 'houses'];
  let k = 0;
  while (px < mw - 80) {
    const what = plan[k % plan.length]; k++;
    if (what === 'pines') { for (let j = 0; j < 4; j++) pine(x, px + j * 14, by, 30 + G.hash(px, j, 1) * 18, {}); px += 64; }
    else if (what === 'molen') {
      const hub = molen(x, px + 30, by);
      mid.anims.push({ type: 'sails', x: hub.x, y: hub.y, len: 40, speed: 0.6 + (k % 2) * 0.2 });
      mid.labels.push({ x: px + 30, name: 'Molen Den Oordt - Ommen' });
      px += 100;
    }
    else if (what === 'eerde') { kasteelEerde(x, px + 20, by, mid.lights); mid.labels.push({ x: px + 80, name: 'Kasteel Eerde - Ommen' }); px += 170; }
    else if (what === 'house' || what === 'houses') {
      const n = what === 'houses' ? 3 : 1;
      for (let j = 0; j < n; j++) house(x, px + j * 32, by, { w: 28, h: 26 + (j % 2) * 6, type: ['step', 'gable', 'neck'][j % 3], wall: ['#8e3e2c', '#a8523a', '#7a3a2a'][j % 3], door: true, lights: j % 2 === 0 }, mid.lights, mid.smoke);
      px += n * 32 + 14;
    }
  }
  x = near.c.x;
  const nw = near.c.width;
  for (let i = 0; i < nw; i += 22) {
    const r = G.hash(i, 5, 5);
    if (r < 0.45) pine(x, i + 10, 214, 44 + r * 30, { dark: '#163a2a', mid: '#20503a', light: '#2c6446' });
    else if (r < 0.7) bush(x, i, 208, 22, 10, '#3a2a3a', '#5a4458', i);
    else if (r < 0.8) bareTree(x, i + 10, 210, 50, '#3a2a2a', '#f4f8ff', i);
  }
  return [far, mid, near];
}

function buildIjs(Lw) {
  const far = layer(Lw, 0.1), mid = layer(Lw, 0.32), near = layer(Lw, 0.62);
  let x = far.c.x;
  const fw = far.c.width;
  G.rect(x, 0, 168, fw, H - 168, '#dde4f0');
  for (let y = 168; y < H; y += 3) G.rect(x, 0, y, fw, 1, '#ccd4e4');
  for (let i = 0; i < fw; i += 6) { const h = 18 + G.hash(i, 3, 3) * 16; if (G.hash(i, 4, 4) > 0.3) { G.rect(x, i, 168 - h, 2, h, '#7c88a6'); G.ellipse(x, i + 1, 168 - h * 0.7, 2.5, h * 0.35, '#8c98b4'); } }
  for (let i = 60; i < fw; i += 180) {
    G.rect(x, i, 156, 20, 12, '#6c7898'); G.poly(x, [[i - 3, 156], [i + 10, 146], [i + 23, 156]], '#f2f6fc');
    G.px(x, i + 4, 160, '#ffd978'); G.px(x, i + 14, 160, '#ffd978');
  }
  // kerktorentje van Bruchterveld
  G.rect(x, 210, 140, 8, 28, '#6c7898'); G.poly(x, [[209, 140], [214, 126], [219, 140]], '#6c7898'); G.px(x, 214, 124, '#ffd23a');
  far.labels.push({ x: 214, name: 'Bruchterveld' });
  // midden: oever met knotwilgen, schaatsers op de Vecht, koek-en-zopie
  x = mid.c.x;
  const mw = mid.c.width;
  G.rect(x, 0, 176, mw, H - 176, '#e8e4f4');
  G.rect(x, 0, 184, mw, 14, '#a8c8e8');
  for (let i = 0; i < mw; i += 3) { if (G.hash(i, 1, 9) > 0.6) G.px(x, i, 186 + (i % 9), '#e0f0ff'); if (G.hash(i, 2, 9) > 0.8) G.px(x, i, 190 + (i % 5), '#88a8d0'); }
  let px = 10;
  const by = 184;
  const plan = ['wilgen', 'farm', 'wilgen', 'kz', 'wilgen', 'riet', 'farm', 'wilgen'];
  let k = 0;
  while (px < mw - 80) {
    const what = plan[k % plan.length]; k++;
    if (what === 'wilgen') { for (let j = 0; j < 4; j++) knotwilg(x, px + j * 18, by, 32 + (j % 2) * 6, px * 3 + j); if (k === 1) mid.labels.push({ x: px + 30, name: 'Knotwilgen langs de Vecht' }); px += 80; }
    else if (what === 'farm') { saxonFarm(x, px + 10, by - 2, mid.lights, mid.smoke); px += 110; }
    else if (what === 'kz') { koekEnZopie(x, px, 196, mid.lights); mid.labels.push({ x: px + 32, name: 'Koek-en-zopie op de Vecht' }); px += 84; }
    else if (what === 'riet') { reeds(x, px, by + 2, 40, px); px += 50; }
  }
  for (let i = 0; i < 6; i++) mid.anims.push({ type: 'skater', x: (i * 0.17 + 0.05) * mw, y: 192, speed: 0.25 + (i % 3) * 0.12, col: ['#c8283a', '#2a5ab8', '#2a8a4a', '#d8a020', '#8a3ab8', '#e86a2a'][i] });
  x = near.c.x;
  const nw = near.c.width;
  for (let i = 0; i < nw; i += 30) {
    const r = G.hash(i, 6, 6);
    if (r < 0.5) reeds(x, i, 208, 26, i);
    else if (r < 0.65) { G.rect(x, i + 10, 186, 3, 24, '#5a3a22'); G.rect(x, i + 10, 185, 3, 1, '#f4f8ff'); }
    else if (r < 0.8) knotwilg(x, i + 12, 210, 46, i);
  }
  return [far, mid, near];
}

function buildStad(Lw) {
  const far = layer(Lw, 0.12), mid = layer(Lw, 0.36), near = layer(Lw, 0.64);
  let x = far.c.x;
  const fw = far.c.width;
  for (let i = 0; i < fw; i += 14) {
    const h = 26 + G.hash(i, 1, 1) * 26;
    G.rect(x, i, 176 - h, 13, h + 48, '#76829f');
    G.poly(x, [[i - 1, 176 - h], [i + 6, 168 - h], [i + 14, 176 - h]], '#eef2f8');
    G.px(x, i + 6, 168 - h, '#ffffff');
    for (let j = 0; j < 4; j++) if (G.hash(i, j, 2) > 0.5) G.px(x, i + 3 + (j % 2) * 6, 180 - h + j * 7, '#ffd978');
  }
  // Oude Kerk Hardenberg (silhouet)
  G.rect(x, 180, 96, 18, 80, '#66729a'); G.poly(x, [[178, 96], [189, 62], [200, 96]], '#66729a'); G.rect(x, 189, 54, 1, 8, '#c8a040');
  G.ellipse(x, 189, 112, 3.5, 3.5, '#fff2c8');
  // midden: straten van Hardenberg met verlichting en kerstboom op de markt
  x = mid.c.x;
  const mw = mid.c.width;
  G.rect(x, 0, 190, mw, H - 190, '#c8d0e8');
  let px = 0;
  const by = 196;
  const shops = ['BAKKERIJ', 'BOEKHANDEL', 'KAPPER', 'SLAGERIJ', 'BLOEMEN', 'FIETSEN', 'IJZERHANDEL', 'KAAS'];
  let k = 0, lastTop = null;
  while (px < mw - 40) {
    const w = 30 + Math.floor(G.hash(px, 1, 2) * 3) * 6, h = 34 + Math.floor(G.hash(px, 2, 2) * 3) * 8;
    const type = ['step', 'gable', 'neck', 'eaves'][k % 4];
    if (k % 7 === 4) {
      // markt met grote kerstboom
      mid.lights.push(...pine(x, px + 30, by, 70, { lights: true, star: true }));
      if (k < 8) mid.labels.push({ x: px + 30, name: 'Kerstboom op de markt' });
      G.rect(x, px + 18, by - 6, 24, 6, '#5a3a22');
      px += 64; k++; lastTop = null; continue;
    }
    if (k % 9 === 7) { church(x, px, by, { spire: 'onion', th: 62 }, mid.lights); mid.labels.push({ x: px + 40, name: 'Oude Kerk - Hardenberg' }); px += 104; k++; lastTop = null; continue; }
    house(x, px, by, { w, h, type, wall: ['#7a3a2c', '#8e4434', '#6a3428', '#9a5a44', '#5a4a5a'][k % 5], door: k % 2 === 0, lights: true, sign: k % 2 ? shops[(k >> 1) % shops.length] : null, signCol: ['#2a4a8a', '#8a2a2a', '#2a6a3a'][k % 3], darkChance: 0.15, chimney: k % 3 !== 0 }, mid.lights, mid.smoke);
    // slingers tussen de huizen
    if (lastTop) {
      for (let t = 0; t <= 1; t += 0.06) {
        const sx = lastTop[0] + (px + 2 - lastTop[0]) * t, sy = lastTop[1] + Math.sin(t * Math.PI) * 10;
        G.px(x, sx, sy, '#2a2a34');
        if (Math.round(t * 100) % 12 === 0) mid.lights.push({ x: Math.round(sx), y: Math.round(sy) + 1, col: LIGHT_COLS[(t * 100 | 0) % 6], ph: t * 9 });
      }
    }
    lastTop = [px + w - 2, by - h + 6];
    px += w + 2; k++;
  }
  x = near.c.x;
  const nw = near.c.width;
  const labels = ['WARME CHOCOMEL', 'OLIEBOLLEN', 'KERSTBOMEN', 'KNIEPERTJES', 'WAFELS', 'SNERT'];
  let i = 10, kk = 0;
  while (i < nw - 60) {
    const r = G.hash(i, 7, 7);
    if (r < 0.35) { const w = kraam(x, i, 214, labels[kk % labels.length], ['#c8283a', '#2a8a4a', '#2a5ab8'][kk % 3], near.lights); kk++; i += w + 20; }
    else if (r < 0.6) { lamppost(x, i, 212, near.lights); i += 40; }
    else if (r < 0.78) { bicycleRack(x, i, 212, 4); i += 48; }
    else { near.lights.push(...pine(x, i + 10, 214, 34, { lights: true, star: true })); i += 36; }
  }
  return [far, mid, near];
}

function buildPlein(Lw) {
  const far = layer(Lw, 0.12), mid = layer(Lw, 0.35);
  let x = far.c.x;
  for (let i = 0; i < far.c.width; i += 12) {
    const h = 20 + G.hash(i, 1, 3) * 24;
    G.rect(x, i, 180 - h, 11, h + 44, '#68728f'); G.rect(x, i, 180 - h, 11, 2, '#eef2f8');
    for (let j = 0; j < 3; j++) if (G.hash(i, j, 3) > 0.6) G.px(x, i + 4, 184 - h + j * 7, '#ffd978');
  }
  x = mid.c.x;
  G.rect(x, 0, 190, mid.c.width, H - 190, '#9aa8c8');
  for (let i = 0; i < mid.c.width; i += 60) { lamppost(x, i + 20, 196, mid.lights); bareTree(x, i + 46, 196, 44, '#2a2440', '#e8eeff', i); }
  return [far, mid];
}

BG.build = function (theme, levelW) {
  const sky = skyCanvas(theme);
  let layers;
  if (theme === 'dorp') layers = buildDorp(levelW);
  else if (theme === 'heide') layers = buildHeide(levelW);
  else if (theme === 'ijs') layers = buildIjs(levelW);
  else if (theme === 'stad') layers = buildStad(levelW);
  else layers = buildPlein(levelW);
  const night = false; // het hele spel speelt zich overdag af
  // vluchtje ganzen door de lucht
  const birds = [{ x: 420, y: 46, speed: 0.22 }, { x: 900, y: 70, speed: 0.17 }];
  return { theme, sky: sky.c, stars: sky.stars, layers, night, birds, smokeP: [] };
};

// welke bekende plek staat nu midden in beeld?
BG.labelAt = function (bg, camX) {
  for (const L of bg.layers) for (const l of L.labels) {
    const sx = l.x - camX * L.f;
    if (sx > W * 0.3 && sx < W * 0.7) return l.name;
  }
  return null;
};

BG.draw = function (ctx, bg, camX, t) {
  ctx.drawImage(bg.sky, 0, 0);
  for (const s of bg.stars) if (Math.sin(t * 2 + s.ph) > 0.6) { G.px(ctx, s.x, s.y, '#ffffff'); G.px(ctx, s.x - 1, s.y, '#8a9ad8'); G.px(ctx, s.x + 1, s.y, '#8a9ad8'); }
  // ganzen in V-formatie
  for (const b of bg.birds) {
    const bx = ((b.x - t * 60 * b.speed) % 1200 + 1200) % 1200 - 200;
    for (let i = 0; i < 7; i++) {
      const off = Math.abs(i - 3);
      const fx = bx + off * 7 + (i > 3 ? 0 : 0), fy = b.y + off * 4 * (i < 3 ? 1 : 1);
      const flap = Math.sin(t * 8 + i) > 0 ? -1 : 1;
      G.px(ctx, fx, fy, '#2a2a3a'); G.px(ctx, fx - 1, fy + flap, '#2a2a3a'); G.px(ctx, fx + 1, fy + flap, '#2a2a3a');
    }
  }
  for (const L of bg.layers) {
    const ox = Math.round(-camX * L.f);
    ctx.drawImage(L.c, ox, 0);
    for (const a of L.anims) {
      if (a.type === 'sails') drawSails(ctx, a.x + ox, a.y, t * a.speed, a.len);
      else if (a.type === 'skater') {
        const span = L.c.width;
        const sx = ((a.x + t * 30 * a.speed) % span) + ox;
        if (sx < -10 || sx > W + 10) continue;
        const ph = Math.sin(t * 4 + a.x);
        G.rect(ctx, sx, a.y - 9, 3, 5, a.col); G.rect(ctx, sx, a.y - 11, 3, 2, '#f2b48c'); G.rect(ctx, sx - 1, a.y - 12, 4, 1, a.col);
        G.line(ctx, sx + 1, a.y - 4, sx + 1 + ph * 2, a.y, '#1a1a26'); G.line(ctx, sx + 1, a.y - 4, sx + 1 - ph * 2, a.y, '#1a1a26');
        G.rect(ctx, sx - 2 + ph * 2, a.y, 4, 1, '#c0c8d8');
      }
    }
    // twinkelende lichtjes
    for (const l of L.lights) {
      const lx = l.x + ox;
      if (lx < -12 || lx > W + 12) continue;
      const on = Math.sin(t * 3 + l.ph) > -0.3;
      if (l.glow) {
        if (bg.night) { ctx.fillStyle = 'rgba(255,220,140,0.10)'; ctx.fillRect(lx - l.glow, l.y - l.glow, l.glow * 2, l.glow * 2); ctx.fillStyle = 'rgba(255,220,140,0.12)'; ctx.fillRect(lx - l.glow / 2, l.y - l.glow / 2, l.glow, l.glow); }
        continue;
      }
      G.px(ctx, lx, l.y, on ? l.col : G.shade(l.col, -0.55));
      if (on && (bg.night || l.big)) { ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(lx - 1, l.y - 1, 3, 3); }
      if (l.big) { G.px(ctx, lx - 1, l.y, '#ffe680'); G.px(ctx, lx + 1, l.y, '#ffe680'); G.px(ctx, lx, l.y - 1, '#ffe680'); G.px(ctx, lx, l.y + 1, '#ffe680'); }
    }
    // rook uit de schoorstenen
    for (const s of L.smoke) {
      const sx = s.x + ox;
      if (sx < -20 || sx > W + 20) continue;
      for (let i = 0; i < 5; i++) {
        const p = ((t * 0.35 + i * 0.2 + s.x * 0.01) % 1);
        const yy = s.y - p * 26, xx = sx + Math.sin(p * 5 + s.x) * 3 + p * 8;
        const r = 1 + p * 2.5;
        ctx.fillStyle = bg.night ? `rgba(170,180,220,${0.35 * (1 - p)})` : `rgba(255,255,255,${0.55 * (1 - p)})`;
        ctx.fillRect(Math.round(xx - r), Math.round(yy - r), Math.round(r * 2), Math.round(r * 2));
      }
    }
  }
};
