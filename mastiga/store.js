// Saving: memory first, then this browser, then the person's private space (db), so it follows them across devices.
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const fmt = v => esc(v).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const cap = name => window.claude?.use ? window.claude.use(name).catch(() => null) : Promise.resolve(null);
const wait = ms => new Promise(r => setTimeout(r, ms));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (key, n) => { const [y, m, d] = key.split('-').map(Number); return dayKey(new Date(y, m - 1, d + n)); };
const keyDate = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

const Store = {
  mem: {}, db: null, base: '', ready: false, chain: {}, timer: {},
  local(id) { try { return JSON.parse(localStorage.getItem('mastiga:' + id)); } catch { return null; } },
  setLocal(id, v) { try { localStorage.setItem('mastiga:' + id, JSON.stringify(v)); } catch { /* full: the db still has it */ } },
  dirty() { return this.local('_dirty') || {}; },
  mark(id, on) { const d = this.dirty(); if (on) d[id] = 1; else delete d[id]; this.setLocal('_dirty', d); },
  async remote(id) {
    if (!this.db) return null;
    const snap = await Promise.race([this.db.doc(this.base + id).get(), wait(10000).then(() => { throw { code: 'timeout' }; })]);
    if (!snap.exists) { if (snap.metadata?.fromCache) throw { code: 'offline' }; return null; }
    return JSON.parse(JSON.stringify(snap.data()));
  },
  async get(id) {
    if (this.mem[id]) return this.mem[id];
    let v = this.local(id);
    if (!v) { if (this.connecting) await this.connecting; try { v = await this.remote(id); } catch { v = null; } if (v) this.setLocal(id, v); }
    v ||= DEMO[id] && JSON.parse(JSON.stringify(DEMO[id]));
    return v ? this.mem[id] = v : null;
  },
  put(id, v) {
    v.t = Date.now(); this.mem[id] = v; this.setLocal(id, v); this.mark(id, true);
    clearTimeout(this.timer[id]); this.timer[id] = setTimeout(() => this.push(id), 500);
  },
  push(id) {
    if (!this.ready) return;
    return this.chain[id] = (this.chain[id] || Promise.resolve()).then(async () => {
      const v = this.mem[id] || this.local(id); if (!v) return this.mark(id, false);
      const t = v.t;
      try { await this.db.doc(this.base + id).set(JSON.parse(JSON.stringify(v))); if ((this.mem[id] || v).t === t) this.mark(id, false); }
      catch (e) { console.warn('save', id, e?.code || e); }
    });
  },
  async drop(id) {
    delete this.mem[id]; clearTimeout(this.timer[id]); this.mark(id, false);
    try { localStorage.removeItem('mastiga:' + id); } catch { /* nothing to remove */ }
    if (this.ready) try { await this.db.doc(this.base + id).delete(); } catch { /* already gone */ }
  },
  // Joins what another device saved with what is here; never overwrites before a real read.
  connect() {
    return this.connecting = (async () => {
      const [db, user] = await Promise.all([cap('db'), cap('user')]);
      const me = user && await user.id().catch(() => null);
      if (!db || !me) return false;
      this.db = db; this.base = 'data/users/' + me + '/';
      let far; try { far = await this.remote('state'); } catch { this.db = null; return false; }
      this.ready = true;
      if (far) S = mergeState(S, far);
      this.mem.state = S; this.setLocal('state', S);
      for (const c of S.courses) {
        try {
          const f = await this.remote('c_' + c.id), l = this.mem['c_' + c.id] || this.local('c_' + c.id);
          if (f) { const m = l ? mergeCourse(l, f) : f; this.mem['c_' + c.id] = m; this.setLocal('c_' + c.id, m); }
          const fs = await this.remote('s_' + c.id), ls = this.mem['s_' + c.id] || this.local('s_' + c.id);
          if (fs) { const m = ls ? mergeSrs(ls, fs) : fs; this.mem['s_' + c.id] = m; this.setLocal('s_' + c.id, m); }
        } catch { /* keep the local copy */ }
      }
      for (const id of Object.keys(this.dirty())) this.push(id);
      return true;
    })();
  },
};
const maxObj = (a = {}, b = {}) => { const o = { ...a }; for (const k in b) o[k] = typeof b[k] === 'number' ? Math.max(o[k] || 0, b[k]) : o[k] ?? b[k]; return o; };
function mergeState(a, b) {
  const days = { ...a.days }; for (const k in b.days) days[k] = maxObj(days[k], b.days[k]);
  const gone = { ...a.gone, ...b.gone }, courses = [...a.courses];
  for (const c of b.courses) if (!courses.some(x => x.id === c.id)) courses.push(c);
  const newer = a.t >= b.t ? a : b;
  return { ...newer, days, gone, courses: courses.filter(c => !gone[c.id]), ach: { ...b.ach, ...a.ach }, frozen: { ...b.frozen, ...a.frozen }, best: Math.max(a.best || 0, b.best || 0), set: newer.set };
}
function mergeCourse(a, b) {
  const n = a.t >= b.t ? a : b, prog = { ...a.prog }; for (const k in b.prog) prog[k] = maxObj(prog[k], b.prog[k]);
  return { ...n, prog, boss: maxObj(a.boss, b.boss) };
}
function mergeSrs(a, b) { const items = { ...a.items }; for (const k in b.items) if (!items[k] || b.items[k].n > items[k].n) items[k] = b.items[k]; return { items, t: Math.max(a.t, b.t) }; }

const fresh = () => ({ t: 0, days: {}, gone: {}, frozen: {}, courses: [{ id: 'demo', title: DEMO.c_demo.title, color: 0, sum: { done: 0, all: 3 } }], ach: {}, best: 0, set: { sound: true, goal: 40 } });
let S = Store.local('state') || fresh(); Store.mem.state = S;
const save = () => Store.put('state', S);
const today = () => S.days[dayKey()] ||= { xp: 0, ok: 0, n: 0, les: 0, boss: 0, rev: 0, combo: 0 };
const totalXp = () => Object.values(S.days).reduce((a, d) => a + d.xp, 0);
const level = () => { const x = totalXp(); let l = 1; while (x >= 50 * l * (l + 1)) l++; return { l, from: 50 * (l - 1) * l, to: 50 * l * (l + 1), x }; };
function streak() {
  let k = dayKey(), n = 0; const on = d => S.days[d]?.xp > 0;
  if (!on(k)) k = addDays(k, -1);
  while (on(k) || S.frozen[k]) { if (on(k)) n++; k = addDays(k, -1); }
  return n;
}
// One free day per 7 studied, used by itself when a single day is missed.
function freezes() { return Math.min(2, 1 + Math.floor(Object.values(S.days).filter(d => d.xp > 0).length / 7) - Object.keys(S.frozen).length); }
function useFreeze() {
  const y = addDays(dayKey(), -1), b = addDays(y, -1);
  if (!(S.days[y]?.xp > 0) && !S.frozen[y] && (S.days[b]?.xp > 0 || S.frozen[b]) && freezes() > 0) { S.frozen[y] = 1; save(); toast('Ontem passou em branco. Usei uma folga e tua sequência está de pé.'); }
}
let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 3600); }

// Spaced repetition: an SM-2 variant with whole days.
async function srs(cid) { return await Store.get('s_' + cid) || (Store.mem['s_' + cid] = { items: {}, t: 0 }); }
async function grade(cid, ref, q) { // q: 0 wrong, 1 guess, 2 knew
  const d = await srs(cid), it = d.items[ref] || { iv: 0, e: 2.3, r: 0, l: 0, n: 0 };
  if (q === 0) { it.iv = 1; it.e = Math.max(1.4, it.e - .2); it.r = 0; it.l++; }
  else if (q === 1) { it.iv = Math.max(1, Math.round(it.iv * .5)); it.e = Math.max(1.4, it.e - .1); }
  else { it.r++; it.iv = it.r === 1 ? 1 : it.r === 2 ? 3 : it.r === 3 ? 7 : Math.min(240, Math.round(it.iv * it.e)); it.e = Math.min(2.8, it.e + .05); }
  it.due = addDays(dayKey(), it.iv); it.n = Date.now(); d.items[ref] = it; Store.put('s_' + cid, d);
}
async function dueItems() {
  const now = dayKey(), out = [];
  for (const c of S.courses) { const d = await srs(c.id); for (const r in d.items) if (d.items[r].due <= now) out.push({ cid: c.id, ref: r, due: d.items[r].due }); }
  return out.sort((a, b) => a.due < b.due ? -1 : 1);
}
// Source text lives in 3,000-character passages, 25 per document.
const SEG = 3000, PER = 25;
function toSegs(text) {
  const out = []; let cur = '';
  for (const p of text.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').split(/\n+|(?<=[.!?])\s+(?=[A-ZÀ-Ú0-9])/)) {
    let q = p.trim(); if (!q) continue;
    while (q.length > SEG) { if (cur) { out.push(cur); cur = ''; } out.push(q.slice(0, SEG)); q = q.slice(SEG); }
    if (cur.length + q.length > SEG) { out.push(cur); cur = q; } else cur += (cur ? '\n' : '') + q;
  }
  if (cur) out.push(cur); return out;
}
async function getSegs(c) { const out = []; for (let i = 0; i * PER < (c.nsegs || 0); i++) { const d = await Store.get(`m_${c.id}_${i}`); out.push(...(d?.parts || Array(PER).fill(''))); } return out; }
