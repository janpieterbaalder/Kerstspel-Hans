'use strict';
/* =========================================================
   Topscores: online (Supabase) met een lokale reserve
   De sleutel hieronder is de openbare "publishable" sleutel;
   de database staat alleen lezen en toevoegen toe (geen wijzigen of wissen).
   ========================================================= */
const SB = {
  url: 'https://lthbhtbachhtagsiuczg.supabase.co/rest/v1/scores',
  key: 'sb_publishable_0NlgzJUImGy4QuhLuQsndA_U4Ko0VL7',
  lists: { makkelijk: null, normaal: null },
  online: { makkelijk: null, normaal: null },
  loading: {},
};

SB.local = function (diff) {
  try { return JSON.parse(localStorage.getItem('hans_scores_' + diff) || '[]'); } catch (e) { return []; }
};
SB.saveLocal = function (diff, entry) {
  const l = SB.local(diff);
  l.push(entry);
  l.sort((a, b) => b.score - a.score);
  try { localStorage.setItem('hans_scores_' + diff, JSON.stringify(l.slice(0, 10))); } catch (e) { }
};

SB.fetch = async function (diff) {
  if (SB.loading[diff]) return;
  SB.loading[diff] = true;
  try {
    const ctl = new AbortController();
    const to = setTimeout(() => ctl.abort(), 7000);
    const r = await fetch(`${SB.url}?select=name,score,reached,finished&difficulty=eq.${diff}&order=score.desc,created_at.asc&limit=10`, {
      headers: { apikey: SB.key }, signal: ctl.signal,
    });
    clearTimeout(to);
    if (!r.ok) throw new Error('status ' + r.status);
    SB.lists[diff] = await r.json();
    SB.online[diff] = true;
  } catch (e) {
    SB.lists[diff] = SB.local(diff);
    SB.online[diff] = false;
  }
  SB.loading[diff] = false;
};

SB.submit = async function (name, score, diff, reached, finished) {
  name = String(name).replace(/[^\p{L}\p{N} .\-!&]/gu, '').trim().slice(0, 12) || 'HANS-FAN';
  const entry = { name, score: Math.max(0, Math.min(999999, Math.round(score))), difficulty: diff, reached, finished };
  SB.saveLocal(diff, entry);
  try { localStorage.setItem('hans_name', name); } catch (e) { }
  try {
    const r = await fetch(SB.url, {
      method: 'POST',
      headers: { apikey: SB.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(entry),
    });
    if (!r.ok) throw new Error('status ' + r.status);
  } catch (e) { /* offline: lokaal bewaard */ }
  await SB.fetch(diff);
  return entry;
};

SB.lastName = function () { try { return localStorage.getItem('hans_name') || ''; } catch (e) { return ''; } };
