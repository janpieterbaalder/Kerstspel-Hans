'use strict';
/* =========================================================
   Chiptune-muziek en geluidseffecten (Web Audio)
   Alle liedjes zijn traditionele kerstliederen (vrij van rechten),
   eigen arrangementen. De eindbaasmuziek is zelf gecomponeerd.
   ========================================================= */
const SND = {
  ctx: null, master: null, mus: null, fx: null, muted: false, waves: {}, noise: null,
  song: null, songName: null, timer: null, tempoMul: 1,
};

SND.init = function () {
  if (SND.ctx) { if (SND.ctx.state === 'suspended') SND.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  const ctx = SND.ctx = new AC();
  SND.master = ctx.createGain(); SND.master.gain.value = SND.muted ? 0 : 0.55; SND.master.connect(ctx.destination);
  SND.mus = ctx.createGain(); SND.mus.gain.value = 0.32; SND.mus.connect(SND.master);
  SND.fx = ctx.createGain(); SND.fx.gain.value = 0.6; SND.fx.connect(SND.master);
  const pulse = (duty) => {
    const n = 48, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    return ctx.createPeriodicWave(re, im);
  };
  SND.waves = { p12: pulse(0.125), p25: pulse(0.25), p50: pulse(0.5) };
  const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  SND.noise = buf;
  SND.timer = setInterval(SND.tick, 25);
};

SND.setMuted = function (m) {
  SND.muted = m;
  if (SND.master) SND.master.gain.setTargetAtTime(m ? 0 : 0.55, SND.ctx.currentTime, 0.02);
  try { localStorage.setItem('hans_mute', m ? '1' : '0'); } catch (e) { }
};
try { SND.muted = localStorage.getItem('hans_mute') === '1'; } catch (e) { }

const NOTE_IDX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midi(n) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(n);
  if (!m) return null;
  return 12 * (parseInt(m[3]) + 1) + NOTE_IDX[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
const freq = m => 440 * Math.pow(2, (m - 69) / 12);

function tone(type, f, t, dur, vol, o = {}) {
  const ctx = SND.ctx;
  const osc = ctx.createOscillator();
  if (SND.waves[type]) osc.setPeriodicWave(SND.waves[type]); else osc.type = type;
  osc.frequency.setValueAtTime(f, t);
  if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t + (o.slideT || dur));
  if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vibRate || 5.5; lg.gain.value = o.vib; l.connect(lg); lg.connect(osc.frequency); l.start(t + 0.08); l.stop(t + dur + 0.1); }
  const g = ctx.createGain();
  const a = o.attack ?? 0.005, r = o.release ?? 0.04;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + a);
  if (o.decay) g.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol * (o.sustain ?? 0.4)), t + a + o.decay);
  g.gain.setValueAtTime(o.decay ? Math.max(0.0001, vol * (o.sustain ?? 0.4)) : vol, t + Math.max(a, dur - r));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = osc;
  if (o.lp) { const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = o.lp; osc.connect(flt); node = flt; }
  node.connect(g); g.connect(o.dest || SND.fx);
  osc.start(t); osc.stop(t + dur + 0.05);
}
function noise(t, dur, vol, o = {}) {
  const ctx = SND.ctx;
  const src = ctx.createBufferSource(); src.buffer = SND.noise;
  const flt = ctx.createBiquadFilter(); flt.type = o.type || 'bandpass'; flt.frequency.setValueAtTime(o.f || 3000, t); flt.Q.value = o.q || 1;
  if (o.fTo) flt.frequency.exponentialRampToValueAtTime(o.fTo, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(flt); flt.connect(g); g.connect(o.dest || SND.fx);
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
}

/* ---------- liedjes ----------
   notatie: NOOT-lengte (in achtsten), R = rust, K/S/H = drums */
const SONGS = {
  // Komt allen tezamen (Adeste Fideles) — titelscherm
  titel: {
    eighth: 0.21, tracks: [
      { w: 'p25', v: 0.5, vib: 3, n: 'G4-2 G4-4 D4-2 G4-2 A4-4 D4-4 B4-2 A4-2 B4-2 C5-2 B4-4 A4-2 G4-2 G4-4 F#4-2 E4-2 F#4-2 G4-2 A4-2 B4-2 F#4-4 E4-3 D4-1 D4-8 D5-4 C5-2 B4-2 C5-4 B4-4 A4-2 B4-2 G4-2 A4-2 F#4-3 E4-1 D4-2' },
      { w: 'triangle', v: 0.55, n: 'R-2 G2-4 D3-4 D3-4 A2-4 G2-4 C3-4 D3-4 G2-4 C3-4 E3-4 D3-4 G2-4 D3-4 A2-4 D3-4 D2-2 R-2 G2-4 D3-4 C3-4 G2-4 D3-4 G2-4 D3-4 A2-2' },
      { w: 'p12', v: 0.18, n: 'R-2 B4-8 A4-8 G4-8 G4-8 E4-8 D4-8 C#4-8 A3-6 F#4-8 E4-8 D4-8 C4-8' },
    ]
  },
  // Jingle Bells — Dalfsen
  jingle: {
    eighth: 0.15, tracks: [
      { w: 'p25', v: 0.5, n: 'B4-2 B4-2 B4-4 B4-2 B4-2 B4-4 B4-2 D5-2 G4-3 A4-1 B4-8 C5-2 C5-2 C5-3 C5-1 C5-2 B4-2 B4-2 B4-1 B4-1 B4-2 A4-2 A4-2 B4-2 A4-4 D5-4 B4-2 B4-2 B4-4 B4-2 B4-2 B4-4 B4-2 D5-2 G4-3 A4-1 B4-8 C5-2 C5-2 C5-3 C5-1 C5-2 B4-2 B4-2 B4-1 B4-1 D5-2 D5-2 C5-2 A4-2 G4-8' },
      { w: 'triangle', v: 0.6, n: 'G2-2 D3-2 G2-2 D3-2 G2-2 D3-2 G2-2 D3-2 G2-2 D3-2 G2-2 D3-2 G2-2 D3-2 G2-2 D3-2 C3-2 G2-2 C3-2 G2-2 G2-2 D3-2 G2-2 D3-2 A2-2 E3-2 A2-2 E3-2 D3-2 A2-2 D3-2 A2-2 G2-2 D3-2 G2-2 D3-2 G2-2 D3-2 G2-2 D3-2 G2-2 D3-2 G2-2 D3-2 G2-2 D3-2 G2-2 D3-2 C3-2 G2-2 C3-2 G2-2 G2-2 D3-2 G2-2 D3-2 D3-2 A2-2 D3-2 A2-2 G2-2 D3-2 G2-4' },
      { w: 'drum', v: 0.3, n: 'K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-1 H-1 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-1 H-1 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-1 H-1 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-1 H-1 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-1 H-1 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-1 H-1 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-1 H-1 K-2 H-2 S-2 H-2 K-2 H-2 S-2 S-1 S-1' },
    ]
  },
  // Deck the Halls — Ommen
  deck: {
    eighth: 0.16, tracks: [
      { w: 'p25', v: 0.48, n: 'G4-3 F4-1 E4-2 D4-2 C4-2 D4-2 E4-2 C4-2 D4-1 E4-1 F4-1 D4-1 E4-3 D4-1 C4-2 B3-2 C4-4 G4-3 F4-1 E4-2 D4-2 C4-2 D4-2 E4-2 C4-2 D4-1 E4-1 F4-1 D4-1 E4-3 D4-1 C4-2 B3-2 C4-4 D4-3 E4-1 F4-2 D4-2 E4-3 F4-1 G4-2 D4-2 E4-1 F#4-1 G4-2 A4-1 B4-1 C5-2 B4-2 A4-2 G4-4 G4-3 F4-1 E4-2 D4-2 C4-2 D4-2 E4-2 C4-2 A4-1 A4-1 A4-1 A4-1 G4-3 F4-1 E4-2 D4-2 C4-4' },
      { w: 'triangle', v: 0.6, n: 'C3-4 G2-4 C3-4 G2-4 G2-4 D3-4 C3-2 G2-2 C3-4 C3-4 G2-4 C3-4 G2-4 G2-4 D3-4 C3-2 G2-2 C3-4 G2-4 D3-4 C3-4 G2-4 D3-4 A2-4 G2-4 D3-4 C3-4 G2-4 C3-4 G2-4 F2-4 C3-4 G2-4 C3-4' },
      { w: 'drum', v: 0.28, n: 'K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-1 S-1 S-2' },
    ]
  },
  // Stille Nacht — de bevroren Vecht (schaatswals)
  stille: {
    eighth: 0.2, tracks: [
      { w: 'p50', v: 0.36, vib: 4, n: 'G4-3 A4-1 G4-2 E4-6 G4-3 A4-1 G4-2 E4-6 D5-4 D5-2 B4-6 C5-4 C5-2 G4-6 A4-4 A4-2 C5-3 B4-1 A4-2 G4-3 A4-1 G4-2 E4-6 A4-4 A4-2 C5-3 B4-1 A4-2 G4-3 A4-1 G4-2 E4-6 D5-4 D5-2 F5-3 D5-1 B4-2 C5-6 E5-6 C5-3 G4-1 E4-2 G4-3 F4-1 D4-2 C4-6 R-6' },
      { w: 'triangle', v: 0.55, n: 'C3-3 G2-3 C3-3 G2-3 C3-3 G2-3 C3-3 G2-3 G2-3 D3-3 G2-3 D3-3 C3-3 G2-3 C3-3 G2-3 F2-3 C3-3 F2-3 C3-3 C3-3 G2-3 C3-3 G2-3 F2-3 C3-3 F2-3 C3-3 C3-3 G2-3 C3-3 G2-3 G2-3 D3-3 G2-3 D3-3 C3-3 G2-3 C3-3 E3-3 C3-3 G2-3 G2-3 D3-3 C3-3 G2-3 C3-6' },
      { w: 'p12', v: 0.14, n: 'E4-6 G4-6 E4-6 G4-6 B4-6 D5-6 G4-6 E4-6 F4-6 A4-6 E4-6 G4-6 F4-6 A4-6 E4-6 G4-6 B4-6 G4-6 E4-6 G4-6 E4-6 B3-6 E4-6 R-6' },
    ]
  },
  // We Wish You a Merry Christmas — Hardenberg
  wish: {
    eighth: 0.15, tracks: [
      { w: 'p25', v: 0.5, n: 'D4-2 G4-2 G4-1 A4-1 G4-1 F#4-1 E4-2 E4-2 E4-2 A4-2 A4-1 B4-1 A4-1 G4-1 F#4-2 D4-2 D4-2 B4-2 B4-1 C5-1 B4-1 A4-1 G4-2 E4-2 D4-1 D4-1 E4-2 A4-2 F#4-2 G4-4 D4-2 G4-2 G4-2 G4-2 F#4-4 F#4-2 G4-2 F#4-2 E4-2 D4-4 A4-2 B4-2 A4-2 G4-2 D5-2 D4-2 D4-1 D4-1 E4-2 A4-2 F#4-2 G4-4' },
      { w: 'triangle', v: 0.6, n: 'R-2 G2-2 D3-2 D3-2 C3-2 G2-2 G2-2 A2-2 E3-2 E3-2 D3-2 A2-2 A2-2 B2-2 F#3-2 F#3-2 E3-2 B2-2 B2-2 C3-2 D3-2 D3-2 G2-2 D3-2 D3-2 G2-2 D3-2 D3-2 D3-2 A2-2 A2-2 E3-2 B2-2 B2-2 D3-2 A2-2 A2-2 G2-2 D3-2 D3-2 D3-2 A2-2 A2-2 C3-2 D3-2 D3-2 G2-2 D3-2' },
      { w: 'drum', v: 0.28, n: 'R-2 K-2 H-2 H-2 K-2 H-2 S-2 K-2 H-2 H-2 K-2 H-2 S-2 K-2 H-2 H-2 K-2 H-2 S-2 K-2 H-2 H-2 K-2 H-2 S-2 K-2 H-2 H-2 K-2 H-2 S-2 K-2 H-2 H-2 K-2 H-2 S-2 K-2 H-2 H-2 K-2 H-2 S-2 K-2 H-2 H-2 K-2 S-1 S-1' },
    ]
  },
  // eindbaas: eigen compositie in a-klein
  baas: {
    eighth: 0.13, tracks: [
      { w: 'p25', v: 0.42, n: 'A4-1 C5-1 E5-1 A5-1 G5-2 E5-2 F5-1 E5-1 D5-1 C5-1 D5-2 E5-2 G4-1 B4-1 D5-1 G5-1 F5-2 D5-2 E5-1 D5-1 C5-1 B4-1 C5-4 F4-1 A4-1 C5-1 F5-1 E5-2 C5-2 D5-1 C5-1 B4-1 A4-1 B4-2 C5-2 E4-1 G#4-1 B4-1 E5-1 D5-2 B4-2 C5-1 B4-1 A4-1 G#4-1 A4-4' },
      { w: 'triangle', v: 0.65, n: 'A2-1 A2-1 E3-1 A2-1 A2-1 A2-1 E3-1 A2-1 A2-1 A2-1 E3-1 A2-1 A2-1 A2-1 E3-1 A2-1 G2-1 G2-1 D3-1 G2-1 G2-1 G2-1 D3-1 G2-1 G2-1 G2-1 D3-1 G2-1 G2-1 G2-1 D3-1 G2-1 F2-1 F2-1 C3-1 F2-1 F2-1 F2-1 C3-1 F2-1 F2-1 F2-1 C3-1 F2-1 F2-1 F2-1 C3-1 F2-1 E2-1 E2-1 B2-1 E2-1 E2-1 E2-1 B2-1 E2-1 E2-1 E2-1 B2-1 E2-1 E2-1 G#2-1 B2-1 E3-1' },
      { w: 'drum', v: 0.32, n: 'K-1 H-1 S-1 H-1 K-1 K-1 S-1 H-1 K-1 H-1 S-1 H-1 K-1 K-1 S-1 S-1 K-1 H-1 S-1 H-1 K-1 K-1 S-1 H-1 K-1 H-1 S-1 H-1 K-1 K-1 S-1 S-1 K-1 H-1 S-1 H-1 K-1 K-1 S-1 H-1 K-1 H-1 S-1 H-1 K-1 K-1 S-1 S-1 K-1 H-1 S-1 H-1 K-1 K-1 S-1 H-1 K-1 H-1 S-1 H-1 S-1 S-1 S-1 S-1' },
    ]
  },
  // kaart tussen de levels (Komt allen tezamen, kort en vrolijk)
  kaart: {
    eighth: 0.17, tracks: [
      { w: 'p25', v: 0.42, n: 'G4-2 G4-4 D4-2 G4-2 A4-4 D4-4 B4-2 A4-2 B4-2 C5-2 B4-4 A4-2 G4-2' },
      { w: 'triangle', v: 0.55, n: 'G2-2 G2-4 B2-4 D3-4 F#2-4 G2-4 C3-4 D3-4 G2-2 R-2' },
    ]
  },
  // feest in de Evenementenhal
  feest: {
    eighth: 0.17, tracks: [
      { w: 'p25', v: 0.46, vib: 3, n: 'G4-2 G4-4 D4-2 G4-2 A4-4 D4-4 B4-2 A4-2 B4-2 C5-2 B4-4 A4-2 G4-2 G4-4 F#4-2 E4-2 F#4-2 G4-2 A4-2 B4-2 F#4-4 E4-3 D4-1 D4-8 D5-4 C5-2 B4-2 C5-4 B4-4 A4-2 B4-2 G4-2 A4-2 F#4-3 E4-1 D4-2' },
      { w: 'triangle', v: 0.55, n: 'R-2 G2-4 D3-4 D3-4 A2-4 G2-4 C3-4 D3-4 G2-4 C3-4 E3-4 D3-4 G2-4 D3-4 A2-4 D3-4 D2-2 R-2 G2-4 D3-4 C3-4 G2-4 D3-4 G2-4 D3-4 A2-2' },
      { w: 'drum', v: 0.22, n: 'R-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 H-2 S-2 H-2 K-2 S-2 H-2' },
    ]
  },
};

function parseTrack(str) {
  return str.trim().split(/\s+/).map(tok => {
    const i = tok.lastIndexOf('-');
    const name = tok.slice(0, i), len = parseFloat(tok.slice(i + 1));
    if (name === 'R') return [null, len];
    if (name === 'K' || name === 'S' || name === 'H') return [name, len];
    return [midi(name), len];
  });
}
for (const k in SONGS) SONGS[k].tracks.forEach(t => { t.notes = parseTrack(t.n); });

SND.play = function (name) {
  if (SND.songName === name && SND.song) return;
  SND.stop();
  SND.songName = name;
  if (!SND.ctx || !SONGS[name]) return;
  const now = SND.ctx.currentTime + 0.08;
  SND.song = { def: SONGS[name], tracks: SONGS[name].tracks.map(t => ({ t, i: 0, next: now })) };
};
SND.stop = function () { SND.song = null; SND.songName = null; };

SND.tick = function () {
  const s = SND.song;
  if (!s || !SND.ctx) return;
  const ctx = SND.ctx, ahead = ctx.currentTime + 0.18;
  const e8 = s.def.eighth / SND.tempoMul;
  for (const tr of s.tracks) {
    // zorg dat de tracks niet achterlopen na een pauze van het tabblad
    if (tr.next < ctx.currentTime - 0.5) tr.next = ctx.currentTime + 0.05;
    while (tr.next < ahead) {
      const [n, len] = tr.t.notes[tr.i];
      const dur = len * e8;
      if (n !== null) {
        if (tr.t.w === 'drum') {
          if (n === 'K') { tone('sine', 150, tr.next, 0.12, tr.t.v * 1.6, { slide: 45, slideT: 0.1, dest: SND.mus }); }
          else if (n === 'S') noise(tr.next, 0.09, tr.t.v * 0.9, { f: 1800, q: 0.7, dest: SND.mus });
          else noise(tr.next, 0.035, tr.t.v * 0.6, { f: 8000, q: 1.2, type: 'highpass', dest: SND.mus });
        } else {
          tone(tr.t.w, freq(n), tr.next, Math.max(0.05, dur * 0.92), tr.t.v * 0.5, { dest: SND.mus, vib: tr.t.vib, release: Math.min(0.08, dur * 0.3), decay: tr.t.w === 'triangle' ? 0 : 0.12, sustain: 0.6 });
        }
      }
      tr.next += dur;
      tr.i = (tr.i + 1) % tr.t.notes.length;
    }
  }
};

/* ---------- geluidseffecten ---------- */
SND.sfx = function (name) {
  if (!SND.ctx || SND.muted) return;
  const t = SND.ctx.currentTime + 0.005;
  switch (name) {
    case 'jump': tone('p25', 300, t, 0.16, 0.22, { slide: 680, slideT: 0.13 }); break;
    case 'bigjump': tone('p25', 220, t, 0.32, 0.24, { slide: 1050, slideT: 0.28 }); tone('p12', 440, t + 0.05, 0.25, 0.1, { slide: 1400 }); break;
    case 'star': tone('triangle', 1760, t, 0.07, 0.35); tone('p25', 2637, t + 0.06, 0.16, 0.16, { decay: 0.1, sustain: 0.2 }); tone('triangle', 3520, t + 0.12, 0.12, 0.12); break;
    case 'stomp': tone('p50', 420, t, 0.12, 0.25, { slide: 90 }); noise(t, 0.08, 0.25, { f: 900 }); break;
    case 'bump': tone('p50', 140, t, 0.08, 0.25, { slide: 90 }); break;
    case 'break': noise(t, 0.25, 0.45, { f: 2500, fTo: 300, q: 0.6 }); tone('p50', 200, t, 0.1, 0.15, { slide: 60 }); break;
    case 'power': [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone('p25', f, t + i * 0.05, 0.1, 0.2)); break;
    case 'oneup': [784, 988, 1175, 1568, 1319, 1568].forEach((f, i) => tone('triangle', f, t + i * 0.08, 0.12, 0.35)); break;
    case 'hurt': [660, 520, 400, 300].forEach((f, i) => tone('p50', f, t + i * 0.06, 0.07, 0.22)); break;
    case 'horn':
      tone('sawtooth', 98, t, 0.95, 0.32, { attack: 0.12, lp: 700, vib: 2.5, vibRate: 5, slide: 104, slideT: 0.6, release: 0.25 });
      tone('sawtooth', 147, t + 0.02, 0.9, 0.16, { attack: 0.15, lp: 900, vib: 3, release: 0.25 });
      noise(t, 0.5, 0.05, { f: 400, q: 0.5 });
      break;
    case 'check':
      tone('sawtooth', 98, t, 0.5, 0.28, { attack: 0.08, lp: 700, release: 0.15 });
      tone('sawtooth', 147, t + 0.45, 0.7, 0.28, { attack: 0.08, lp: 800, vib: 3, release: 0.25 });
      break;
    case 'clock': tone('sine', 1320, t, 0.6, 0.3, { decay: 0.4, sustain: 0.1 }); tone('sine', 990, t + 0.25, 0.8, 0.3, { decay: 0.5, sustain: 0.1 }); tone('sine', 2640, t, 0.3, 0.08); break;
    case 'candle': noise(t, 0.2, 0.15, { f: 5000, q: 0.5, type: 'highpass' }); tone('triangle', 1568, t + 0.05, 0.3, 0.2, { decay: 0.2, sustain: 0.3 }); tone('triangle', 2093, t + 0.12, 0.35, 0.15, { decay: 0.2, sustain: 0.3 }); break;
    case 'honk': tone('p25', 340, t, 0.09, 0.22, { slide: 270 }); tone('p25', 330, t + 0.12, 0.11, 0.22, { slide: 250 }); break;
    case 'throw': noise(t, 0.12, 0.2, { f: 1200, fTo: 3000, q: 0.8 }); break;
    case 'shatter': noise(t, 0.3, 0.3, { f: 6000, q: 0.5, type: 'highpass' }); for (let i = 0; i < 5; i++) tone('triangle', 2000 + Math.random() * 2500, t + i * 0.03, 0.08, 0.1); break;
    case 'splash': noise(t, 0.4, 0.35, { f: 800, fTo: 200, q: 0.6 }); break;
    case 'poof': noise(t, 0.2, 0.25, { f: 1500, fTo: 400 }); break;
    case 'bosshit': tone('p50', 160, t, 0.25, 0.35, { slide: 50 }); noise(t, 0.3, 0.35, { f: 600, fTo: 150 }); break;
    case 'bossroar': tone('sawtooth', 70, t, 0.7, 0.3, { slide: 110, slideT: 0.5, lp: 500, vib: 8 }); noise(t, 0.6, 0.15, { f: 300 }); break;
    case 'thud': tone('sine', 90, t, 0.25, 0.5, { slide: 35 }); noise(t, 0.2, 0.3, { f: 200 }); break;
    case 'select': tone('p25', 880, t, 0.05, 0.18); break;
    case 'confirm': tone('p25', 880, t, 0.06, 0.2); tone('p25', 1320, t + 0.07, 0.1, 0.2); break;
    case 'pause': tone('p25', 660, t, 0.06, 0.2); tone('p25', 990, t + 0.08, 0.06, 0.2); break;
    case 'clear': {
      const m = [[67, 1], [72, 1], [76, 1], [79, 2], [76, 1], [79, 3], [81, 1], [79, 1], [77, 1], [76, 1], [74, 1], [72, 4]];
      let tt = t; m.forEach(([n, l]) => { tone('p25', freq(n), tt, l * 0.11, 0.25); tone('triangle', freq(n - 12), tt, l * 0.11, 0.3); tt += l * 0.12; });
      break;
    }
    case 'gameover': { const m = [72, 67, 64, 69, 71, 69, 68, 70, 68, 67]; m.forEach((n, i) => tone('p50', freq(n), t + i * 0.16, 0.15, 0.2)); tone('triangle', freq(48), t + 1.6, 0.8, 0.3); break; }
    case 'tick': tone('p12', 1800, t, 0.03, 0.1); break;
    case 'win': [67, 71, 74, 79, 83, 86].forEach((n, i) => { tone('p25', freq(n), t + i * 0.1, 0.4, 0.18); tone('triangle', freq(n - 24), t + i * 0.1, 0.4, 0.25); }); break;
    case 'wind': noise(t, 1.2, 0.12, { f: 500, fTo: 900, q: 0.4 }); break;
  }
};
