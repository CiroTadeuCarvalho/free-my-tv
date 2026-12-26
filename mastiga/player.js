// The lesson player. P is plain data, so a reload can put the learner back on the same step.
let P = null, AC;
const Snd = {
  tone(list) { if (!S.set.sound) return; try { AC ||= new AudioContext(); AC.resume(); let t = AC.currentTime; for (const [f, d, type = 'sine'] of list) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d); t += d * .7; } } catch { /* no audio here */ } },
  ok() { this.tone([[587, .12], [880, .2]]); }, no() { this.tone([[220, .16, 'triangle'], [165, .24, 'triangle']]); }, tap() { this.tone([[440, .05]]); },
  win() { this.tone([[523, .13], [659, .13], [784, .13], [1047, .38]]); },
};
const LET = 'ABCDEFG';
const stepOf = (st, cid, ref, retry) => { const s = { st, cid, ref, retry: !!retry }; if (st.k === 'mcq') s.pm = shuffle(st.o.map((_, i) => i)); if (st.k === 'gap') s.pm = shuffle([...st.a, ...st.x]); if (st.k === 'ord') do s.pm = shuffle(st.i.map((_, i) => i)); while (s.pm.every((v, i) => v === i)); if (st.k === 'par') { s.pl = shuffle(st.p.map((_, i) => i)); s.pr = shuffle(st.p.map((_, i) => i)); } return s; };
const blank = st => st.k === 'gap' ? { w: st.a.map(() => null) } : st.k === 'ord' ? { o: [] } : st.k === 'par' ? { done: [], err: 0, l: null } : st.k === 'abre' ? { t: '' } : { v: null };
function play(mode, steps, x) { P = { mode, steps, i: 0, ok: 0, n: 0, combo: 0, best: 0, xp: 0, start: Date.now(), phase: 'ask', hp: steps.length, max: steps.length, lives: 3, a: blank(steps[0].st), ...x }; $('#sheet').hidden = true; drawPlay(); }
function closePlay() { stopTalk(); P = null; $('#play').hidden = true; $('#play').innerHTML = ''; document.body.style.overflow = ''; draw(); }

function body(s, a, fb) {
  const st = s.st, dis = fb ? 'disabled' : '';
  if (st.k === 'card') return `<div class="lesson-card">${st.h ? `<h2>${fmt(st.h)}</h2>` : ''}<p>${fmt(st.p)}</p>${st.ex ? `<div class="eg"><span class="tag">Exemplo</span><br>${fmt(st.ex)}</div>` : ''}<div><button class="btn alt sm" data-a="say">${ic('sound')}Ouvir</button></div></div>`;
  const q = `<h2 id="q">${fmt(st.k === 'gap' ? 'Complete a frase' : st.q)}</h2>`;
  if (st.k === 'mcq' || st.k === 'erro') {
    const idx = st.k === 'mcq' ? s.pm : st.s.map((_, i) => i), o = st.k === 'mcq' ? st.o : st.s;
    return q + `<div class="opts">${idx.map((i, n) => `<button class="opt ${a.v === i ? 'sel' : ''} ${fb && i === st.a ? 'good' : fb && a.v === i ? 'bad' : ''}" data-a="pick" data-v="${i}" aria-pressed="${a.v === i}" ${dis}><kbd>${LET[n]}</kbd><span>${fmt(o[i])}</span></button>`).join('')}</div>`;
  }
  if (st.k === 'vf') return `<p class="tag">Verdadeiro ou falso?</p>` + q + `<div class="opts">${[true, false].map((v, n) => `<button class="opt ${a.v === v ? 'sel' : ''} ${fb && v === st.a ? 'good' : fb && a.v === v ? 'bad' : ''}" data-a="pick" data-v="${v}" aria-pressed="${a.v === v}" ${dis}><kbd>${LET[n]}</kbd>${v ? 'Verdadeiro' : 'Falso'}</button>`).join('')}</div>`;
  if (st.k === 'gap') { const parts = st.q.split('___'); return q + `<p class="sent">${parts.map((p, i) => fmt(p) + (i < parts.length - 1 ? `<button class="slot ${fb ? (a.w[i] !== null && s.pm[a.w[i]] === st.a[i] ? 'good' : 'bad') : ''}" data-a="unslot" data-v="${i}" ${dis} aria-label="Lacuna ${i + 1}">${a.w[i] !== null ? esc(s.pm[a.w[i]]) : '&nbsp;'}</button>` : '')).join('')}</p><div class="bank">${s.pm.map((w, i) => `<button class="opt ${a.w.includes(i) ? 'gone' : ''}" data-a="word" data-v="${i}" ${a.w.includes(i) ? 'disabled' : dis}>${esc(w)}</button>`).join('')}</div>`; }
  if (st.k === 'par') { const b = (i, side) => `<button class="opt ${a.done.includes(i) ? 'good gone' : a.l && a.l[0] === side && a.l[1] === i ? 'sel' : ''}" data-a="pair" data-s="${side}" data-v="${i}" ${a.done.includes(i) ? 'disabled' : dis}>${fmt(st.p[i][side])}</button>`; return q + `<div class="pairs">${s.pl.map((l, n) => b(l, 'a') + b(s.pr[n], 'b')).join('')}</div>`; }
  if (st.k === 'ord') return q + `<p class="mut">Toque na ordem, da primeira para a última.</p><div class="opts">${s.pm.map(i => { const n = a.o.indexOf(i); return `<button class="opt ${n >= 0 ? 'sel' : ''} ${fb ? (n === i ? 'good' : 'bad') : ''}" data-a="ord" data-v="${i}" ${dis}><kbd>${fb ? i + 1 : n >= 0 ? n + 1 : ''}</kbd><span>${fmt(st.i[i])}</span></button>`; }).join('')}</div>`;
  if (st.k === 'abre') return `<p class="tag">Com as tuas palavras</p>` + q + `<div><textarea id="open" rows="5" placeholder="Escreve como se explicasse para um amigo" ${dis} aria-labelledby="q">${esc(a.t)}</textarea><div class="row" style="margin-top:8px"><button class="btn alt sm" id="mic" data-a="mic" hidden>${ic('mic')}<span>Falar</span></button></div></div>`;
}
const ready = (st, a) => st.k === 'card' || (st.k === 'gap' ? a.w.every(x => x !== null) : st.k === 'ord' ? a.o.length === st.i.length : st.k === 'par' ? a.done.length === st.p.length : st.k === 'abre' ? a.t.trim().length > 3 : a.v !== null);
const answerText = s => { const { st } = s; return st.k === 'gap' ? st.a.join(', ') : st.k === 'mcq' ? st.o[st.a] : st.k === 'vf' ? (st.a ? 'Verdadeiro' : 'Falso') : st.k === 'erro' ? st.s[st.a] : ''; };
const given = (s, a) => s.st.k === 'mcq' ? s.st.o[a.v] : s.st.k === 'erro' ? s.st.s[a.v] : s.st.k === 'vf' ? (a.v ? 'Verdadeiro' : 'Falso') : s.st.k === 'gap' ? a.w.map(i => s.pm[i]).join(', ') : s.st.k === 'ord' ? a.o.map(i => s.st.i[i]).join(' > ') : a.t || '';

function drawPlay(keep) {
  if (!P) return; const el = $('#play'), top = keep && el.querySelector('.pbody')?.scrollTop, act = keep && document.activeElement?.dataset; document.body.style.overflow = 'hidden'; el.hidden = false;
  if (P.phase === 'end') return drawEnd();
  const s = P.steps[P.i], st = s.st, fb = P.phase === 'fb', boss = P.mode === 'boss', left = boss ? P.hp / P.max : 0;
  el.innerHTML = `<div class="ptop"><button class="x" data-a="quit" aria-label="Sair">${ic('x')}</button><div class="bar" role="progressbar" aria-label="Progresso" aria-valuenow="${P.i}" aria-valuemax="${P.steps.length}"><b style="width:${100 * (P.i + (fb ? 1 : 0)) / P.steps.length}%"></b></div>${boss ? `<span class="stat" aria-label="${P.lives} vidas">${ic('heart')}${P.lives}</span>` : `<strong title="Acertos seguidos">${P.combo > 1 ? P.combo + 'x' : ''}</strong>`}</div>
  <div class="pbody"><div class="in">${boss ? `<div class="fight"><div class="${fb && !P.right ? 'hit' : ''}">${capy({ mood: fb ? (P.right ? 'joy' : 'sad') : '' })}</div><div class="${fb && P.right ? 'hit' : ''}"><b>Jacaré</b><div class="bar"><b style="width:${left * 100}%"></b></div>${caiman()}</div></div>` : ''}${s.retry ? '<p class="tag">Voltou porque você errou antes</p>' : P.mode === 'review' ? `<p class="mut small">${esc(S.courses.find(c => c.id === s.cid)?.title || '')}</p>` : ''}${body(s, P.a, fb)}</div></div>
  <div class="pfoot ${fb && st.k !== 'card' ? (P.right ? 'ok' : 'no') : ''}">${foot(s, fb)}</div>`;
  if (keep) { el.querySelector('.pbody').scrollTop = top; if (act?.a) el.querySelector(`[data-a="${act.a}"][data-v="${act.v}"]${act.s ? `[data-s="${act.s}"]` : ''}`)?.focus({ preventScroll: true }); }
  const t = $('#open'); if (t && !fb) { t.oninput = () => { P.a.t = t.value; $('.pfoot .go').disabled = !ready(st, P.a); }; cap('dictation').then(d => { if (d && $('#mic')) $('#mic').hidden = false; }); }
  if (fb) $('.pfoot .go')?.focus({ preventScroll: true }); else if (!keep) el.focus({ preventScroll: true });
}
function foot(s, fb) {
  const st = s.st;
  if (P.busy) return `<button class="btn go" disabled>Corrigindo...</button>`;
  if (!fb) return st.k === 'abre' ? `<button class="btn go" data-a="check" ${ready(st, P.a) ? '' : 'disabled'}>Corrigir</button><div style="text-align:center"><button class="txt" data-a="skipopen">Pular essa</button></div>` : `<button class="btn go" data-a="${st.k === 'card' ? 'next' : 'check'}" ${ready(st, P.a) ? '' : 'disabled'}>${st.k === 'card' ? 'Entendi' : 'Conferir'}</button>`;
  const j = P.judge, r = answerText(s);
  let why = j ? `${j.certo ? `<p>${esc(j.certo)}</p>` : ''}${j.falta ? `<p><b>Faltou:</b> ${esc(j.falta)}</p>` : ''}<p><b>Modelo:</b> ${esc(st.r)}</p>` : `${!P.right && r ? `<p><b>${st.k === 'erro' ? 'O trecho errado' : 'Resposta'}:</b> ${fmt(r)}</p>` : ''}${st.w ? `<p>${fmt(st.w)}</p>` : ''}`;
  if (P.selfask) return `<h3>Compara com o modelo</h3><div class="why"><p>${esc(st.r)}</p>${P.err ? `<p class="small">${esc(P.err)}</p>` : ''}</div><div class="row"><button class="btn sm" data-a="self" data-v="1">Bati com ele</button><button class="btn alt sm" data-a="self" data-v="0">Faltou coisa</button></div>`;
  return `<div aria-live="assertive"><h3>${j ? `Nota ${Math.round(j.nota)}` : P.right ? (P.combo >= 5 ? `Certo. ${P.combo} seguidas` : 'Certo') : 'Não foi dessa vez'}</h3><div class="why">${why}${P.more ? `<p style="margin-top:8px" id="more">${esc(P.more)}</p>` : ''}</div></div>
  <div class="row">${P.right && !j && !s.retry && s.ref ? `<button class="btn alt sm" data-a="guess" ${P.g === 1 ? 'disabled' : ''}>${P.g === 1 ? 'Anotado, volta antes' : 'Foi chute'}</button>` : ''}${P.more ? '' : `<button class="btn alt sm" data-a="explain">Explica de outro jeito</button>`}</div><button class="btn go" data-a="next">Continuar</button>`;
}
async function check() {
  const s = P.steps[P.i], st = s.st, a = P.a; if (P.phase !== 'ask' || P.busy || !ready(st, a)) return;
  if (st.k === 'abre') {
    P.busy = 1; drawPlay(1); const run = P;
    try { P.judge = await judge(st, a.t); if (P !== run) return; P.right = P.judge.nota >= 60; } catch (e) { if (P !== run) return; P.selfask = 1; P.err = e.message; }
    P.busy = 0; P.phase = 'fb'; if (!P.selfask) settle(); return drawPlay(1);
  }
  P.right = st.k === 'gap' ? a.w.every((w, i) => s.pm[w] === st.a[i]) : st.k === 'ord' ? a.o.every((v, i) => v === i) : st.k === 'par' ? a.err < 2 : a.v === st.a;
  P.phase = 'fb'; settle(); drawPlay(1);
}
function settle() {
  const s = P.steps[P.i], d = today();
  P.n++; d.n++;
  if (P.right) { P.ok++; P.combo++; P.best = Math.max(P.best, P.combo); P.xp += 2 + (P.combo >= 5 ? 1 : 0); d.ok++; d.combo = Math.max(d.combo || 0, P.combo); if (P.mode === 'boss') P.hp--; Snd.ok(); }
  else { P.combo = 0; if (P.mode === 'boss') P.lives--; else if (s.st.k !== 'abre' && P.steps.filter(x => x.ref === s.ref && x.cid === s.cid).length < 3) P.steps.push(stepOf(s.st, s.cid, s.ref, true)); Snd.no(); }
  P.g = P.right ? 2 : 0;
  if (P.mode === 'review' && !s.retry) d.rev++;
}
async function next() {
  const s = P.steps[P.i];
  if (P.phase === 'fb' && s.ref && !s.retry && s.st.k !== 'abre') grade(s.cid, s.ref, P.g);
  stopTalk(); Object.assign(P, { judge: null, more: null, selfask: 0, err: null });
  if (P.mode === 'boss' && (P.lives <= 0 || P.i + 1 >= P.steps.length)) return finish(P.lives > 0);
  if (P.i + 1 >= P.steps.length) return finish(true);
  P.i++; P.phase = 'ask'; P.a = blank(P.steps[P.i].st); drawPlay(); $('#play .pbody').scrollTop = 0;
}
async function finish(won) {
  const d = today(), before = streak(), hadToday = d.xp > 0, first = P.steps.filter(s => !s.retry && s.st.k !== 'card').length, slips = P.steps.filter(s => s.retry).length, perfect = won && P.ok === P.n;
  P.won = won; P.acc = P.n ? Math.round(100 * P.ok / P.n) : 100; P.secs = Math.round((Date.now() - P.start) / 1000);
  if (won) P.xp += (P.mode === 'boss' ? 40 : 10) + (perfect ? 10 : 0);
  if (P.mode !== 'review' && won) {
    const c = await Store.get('c_' + P.cid);
    if (c) {
      if (P.mode === 'lesson') { const l = c.units[P.ui].lessons[P.li], o = c.prog[l.id] || { n: 0, st: 0 }; c.prog[l.id] = { n: o.n + 1, st: Math.max(o.st, slips === 0 ? 3 : slips <= 2 ? 2 : 1) }; d.les++; }
      else { c.boss[P.ui] = Math.max(c.boss[P.ui] || 0, P.lives); for (const l of c.units[P.ui].lessons) c.prog[l.id] ||= { n: 0, st: 1 }; d.boss++; }
      Store.put('c_' + c.id, c); syncSum(c);
    }
  }
  d.xp += P.xp; S.best = Math.max(S.best || 0, P.best); P.news = [];
  if (!hadToday && d.xp > 0) P.news.push(before + 1 > 1 ? `Sequência: ${streak()} dias` : 'Sequência começou hoje');
  for (const m of missions()) if (m.v >= m.of && !d['m' + m.i]) { d['m' + m.i] = 1; d.xp += 15; P.news.push(`Missão cumprida: ${m.t}. +15 XP`); }
  for (const a of ACH) if (!S.ach[a.id] && a.f()) { S.ach[a.id] = dayKey(); P.news.push(`Medalha nova: ${a.t}`); }
  save(); P.phase = 'end'; won ? Snd.win() : Snd.no(); drawPlay(); if (won) confetti();
}
function drawEnd() {
  const boss = P.mode === 'boss', t = !P.won ? 'O jacaré levou essa' : boss ? 'Jacaré fora do rio' : P.mode === 'review' ? 'Revisão em dia' : P.acc === 100 ? 'Sem um erro' : 'Lição mastigada';
  $('#play').innerHTML = `<div class="ptop"></div><div class="pbody"><div class="in end">${P.won ? capy({ mood: 'joy' }) : boss ? caiman().replace('<svg', '<svg class="cap"') : capy({ mood: 'sad' })}<h1>${t}</h1>${P.won ? '' : '<p>Os erros entraram na revisão. Refaz as lições que pegaram e volta aqui.</p>'}<div class="nums"><div><b>${P.xp}</b>XP</div><div><b>${P.acc}%</b>acertos</div><div><b>${P.secs / 60 | 0}:${String(P.secs % 60).padStart(2, '0')}</b>tempo</div></div>${P.news.map(n => `<p><b>${esc(n)}</b></p>`).join('')}</div></div>
  <div class="pfoot"><button class="btn go" data-a="done">${P.won ? 'Continuar' : 'Voltar para a trilha'}</button>${!P.won ? `<div style="text-align:center"><button class="txt" data-a="boss" data-u="${P.ui}">Tentar de novo</button></div>` : ''}</div>`; $('.pfoot .go').focus();
}
function confetti() { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const c = document.createElement('div'); c.className = 'conf'; c.innerHTML = Array.from({ length: 60 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${['#1a5cff', '#ffc72e', '#e8590c', '#0b8f6a', '#c2255c'][i % 5]};--dx:${Math.random() * 160 - 80}px;animation-delay:${Math.random() * .7}s"></i>`).join(''); document.body.append(c); setTimeout(() => c.remove(), 3600); }

// Voice: Claude's when the page has it, the browser's otherwise.
let tts; const getTts = async () => tts === undefined ? tts = await cap('tts') : tts;
function stopTalk() { try { tts?.stop(); } catch { /* not speaking */ } try { speechSynthesis.cancel(); } catch { /* no voice */ } }
async function talk(lines, onLine) {
  const t = await getTts();
  if (t) { const off = onLine && t.onLine?.(({ line }) => onLine(line)); try { await t.speak(lines.map(l => ({ text: l.t.slice(0, 1900), voice: l.s === 'b' ? 'airy' : 'rounded', language: 'pt-BR' }))); } finally { if (typeof off === 'function') off(); } return; }
  if (!window.speechSynthesis) throw Error('sem voz');
  for (let i = 0; i < 15 && !speechSynthesis.getVoices().length; i++) await wait(100); // browsers list voices late
  if (!speechSynthesis.getVoices().length) throw Error('sem voz');
  const vs = speechSynthesis.getVoices().filter(v => /^pt/i.test(v.lang)); let n = 0;
  for (const l of lines) { onLine?.(n++); await new Promise((ok, no) => { const u = new SpeechSynthesisUtterance(l.t); u.lang = 'pt-BR'; if (vs.length) u.voice = vs[l.s === 'b' ? vs.length - 1 : 0]; u.pitch = l.s === 'b' ? 1.25 : .95; u.onend = ok; u.onerror = no; speechSynthesis.speak(u); }); }
}
let ear; async function mic() {
  const d = ear?.d; if (ear?.on) return d.stop();
  if (!d) return;
  try { await d.start(); } catch (e) { if (e?.code === 'not_granted') $('#mic').hidden = true; else toast('O microfone não abriu.'); }
}
cap('dictation').then(d => { if (!d) return; ear = { d, on: false }; d.onFinal(({ text }) => { const t = $('#open') || $('#chatbox'); if (t) { t.value = (t.value ? t.value.trimEnd() + ' ' : '') + text; t.dispatchEvent(new Event('input')); } }); d.onState(({ state }) => { ear.on = state === 'listening'; const m = $('#mic span'); if (m) m.textContent = ear.on ? 'Parar' : 'Falar'; }); });

const PlayActs = {
  pick(b) { P.a.v = P.steps[P.i].st.k === 'vf' ? b.dataset.v === 'true' : +b.dataset.v; Snd.tap(); drawPlay(1); },
  word(b) { const i = P.a.w.indexOf(null); if (i >= 0) P.a.w[i] = +b.dataset.v; Snd.tap(); drawPlay(1); },
  unslot(b) { P.a.w[+b.dataset.v] = null; drawPlay(1); },
  ord(b) { const v = +b.dataset.v, i = P.a.o.indexOf(v); i >= 0 ? P.a.o.splice(i) : P.a.o.push(v); Snd.tap(); drawPlay(1); },
  pair(b) { const s = b.dataset.s, v = +b.dataset.v, l = P.a.l; if (!l || l[0] === s) P.a.l = [s, v]; else { P.a.l = null; if (l[1] === v) { P.a.done.push(v); Snd.tap(); } else { P.a.err++; Snd.tone([[180, .12, 'triangle']]); toast('Esses dois não casam.'); } } drawPlay(1); if (P.a.done.length === P.steps[P.i].st.p.length) check(); },
  check, next, mic,
  guess() { P.g = 1; drawPlay(1); },
  self(b) { P.right = b.dataset.v === '1'; P.selfask = 0; P.judge = null; settle(); next(); },
  skipopen() { next(); },
  async explain(b) { const run = P, i = P.i, s = P.steps[i]; b.disabled = true; b.textContent = 'Pensando...'; let m; try { m = (await again(await Store.get('c_' + s.cid), s.st, given(s, P.a))).text; } catch (e) { m = e.message; } if (P === run && P.i === i && P.phase === 'fb') { P.more = m; drawPlay(1); $('#more').scrollIntoView({ block: 'nearest' }); } },
  async say(b) { const s = P.steps[P.i].st; if (b.dataset.on) { b.dataset.on = ''; return stopTalk(); } b.dataset.on = '1'; try { await talk([{ s: 'a', t: `${s.h}. ${s.p} ${s.ex}`.replace(/\*\*/g, '') }]); } catch (e) { if (b.dataset.on && b.isConnected) toast('A voz não está disponível aqui.'); } b.dataset.on = ''; },
  quit() { if (P.i === 0 || confirmQuit) { confirmQuit = 0; closePlay(); } else { confirmQuit = 1; toast('Toca de novo no X para sair. O progresso desta rodada se perde.'); setTimeout(() => confirmQuit = 0, 3600); } },
  done() { closePlay(); },
};
let confirmQuit = 0;
addEventListener('keydown', e => {
  if (!P || !$('#sheet').hidden || e.target.matches('textarea,input') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Enter' && !e.target.closest('.ptop,.pfoot,[data-a=say],[data-a=mic]')) { const g = $('.pfoot .go:not(:disabled)'); if (g) { e.preventDefault(); g.click(); } }
  else if (P.phase === 'ask') { const n = /^[1-7]$/.test(e.key) ? +e.key - 1 : LET.toLowerCase().indexOf(e.key.toLowerCase()); if (n >= 0 && e.key.length === 1) { const o = document.querySelectorAll('.pbody .opt')[n]; if (o && !o.disabled) { o.click(); document.activeElement?.blur(); } } }
});
