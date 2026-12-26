// Screens: home, trail, plan, summary, tutor, review, progress.
const COL = ['#1a5cff', '#c94a08', '#08775a', '#b51f54', '#7a4a21'];
let V = { tab: 'trilhas' }, C = null, due = [], tray = [], O = { goal: 'entender', level: 'meio', size: 'completa', min: 15, focus: '' }, making = null, talkOn = null, chats = {}, draft = '';
const WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], MS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const sumOf = c => { const all = c.units.reduce((a, u) => a + u.lessons.length + 1, 0), done = c.units.reduce((a, u, i) => a + u.lessons.filter(l => c.prog[l.id]).length + (c.boss[i] ? 1 : 0), 0); return { all, done }; };
function syncSum(c) { const i = S.courses.find(x => x.id === c.id); if (i) { i.sum = sumOf(c); i.title = c.title; i.last = Date.now(); save(); } }
const MIS = [['Fazer 1 lição', 'les', 1], ['Acertar 15 exercícios', 'ok', 15], ['Emendar 6 acertos', 'combo', 6], ['Rever 8 pontos', 'rev', 8], ['Fazer 2 lições', 'les', 2], ['Acertar 25 exercícios', 'ok', 25], ['Emendar 10 acertos', 'combo', 10]];
function missions() { const d = S.days[dayKey()] || {}, h = [...dayKey()].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), used = new Set(), out = []; for (let k = 0; out.length < 3; k++) { const i = (h + k * 3) % MIS.length, m = MIS[i]; if (used.has(m[1])) { if (k > 20) break; continue; } used.add(m[1]); out.push({ i, t: m[0], v: Math.min(d[m[1]] || 0, m[2]), of: m[2] }); } return out; }
const sumDays = k => Object.values(S.days).reduce((a, d) => a + (d[k] || 0), 0);
const ACH = [
  { id: 'l1', t: 'Primeira mordida', d: '1 lição completa', i: 'star', c: '#1a5cff', f: () => sumDays('les') >= 1 }, { id: 'l25', t: 'Barriga cheia', d: '25 lições', i: 'star', c: '#0d3fc0', f: () => sumDays('les') >= 25 },
  { id: 'b1', t: 'Domador', d: 'Venceu 1 jacaré', i: 'boss', c: '#08775a', f: () => sumDays('boss') >= 1 }, { id: 'b10', t: 'Dono do rio', d: 'Venceu 10 jacarés', i: 'boss', c: '#054d3a', f: () => sumDays('boss') >= 10 },
  { id: 's3', t: 'Pegou ritmo', d: '3 dias seguidos', i: 'fire', c: '#4a2412', f: () => streak() >= 3 }, { id: 's7', t: 'Semana inteira', d: '7 dias seguidos', i: 'fire', c: '#7a2e08', f: () => streak() >= 7 }, { id: 's30', t: 'Mês fechado', d: '30 dias seguidos', i: 'fire', c: '#b51f54', f: () => streak() >= 30 },
  { id: 'c10', t: 'Embalado', d: '10 acertos seguidos', i: 'bolt', c: '#33415c', f: () => (S.best || 0) >= 10 }, { id: 'r50', t: 'Memória firme', d: '50 pontos revistos', i: 'loop', c: '#c94a08', f: () => sumDays('rev') >= 50 }, { id: 'x1000', t: 'Mil de XP', d: '1.000 XP somados', i: 'cup', c: '#a87600', f: () => totalXp() >= 1000 },
];

// ---- drawing ----
async function draw() {
  $('#top').innerHTML = `<div class="wrap"><button class="logo" data-a="go" data-v="trilhas" aria-label="Mastiga, início">${capy({ orange: 1 })}<span>Mastiga</span></button><button class="stat" data-a="go" data-v="progresso" aria-label="Sequência de ${streak()} dias">${ic('fire')}${streak()}</button><button class="stat" data-a="go" data-v="progresso" aria-label="${S.days[dayKey()]?.xp || 0} XP hoje">${ic('bolt')}${S.days[dayKey()]?.xp || 0}</button><button class="x" data-a="sound" aria-label="${S.set.sound ? 'Desligar' : 'Ligar'} sons">${ic(S.set.sound ? 'sound' : 'mute')}</button><claude-share></claude-share></div>`;
  due = await dueItems();
  $('#tabs').innerHTML = [['trilhas', 'map', 'Trilhas'], ['revisar', 'loop', 'Revisar'], ['progresso', 'cup', 'Progresso']].map(([v, i, t]) => `<button data-a="go" data-v="${v}" ${V.tab === v ? 'aria-current="page"' : ''}>${ic(i)}${t}${v === 'revisar' && due.length ? `<i aria-label="${due.length} pendentes">${due.length}</i>` : ''}</button>`).join('');
  const app = $('#app');
  if (V.cid) { C = await Store.get('c_' + V.cid); if (!C) { V = { tab: 'trilhas' }; toast('Não achei essa trilha neste aparelho.'); return draw(); } app.innerHTML = course(C); if (V.sub === 'capi') $('.msg:last-of-type')?.scrollIntoView({ block: 'nearest' }); }
  else app.innerHTML = V.tab === 'revisar' ? review() : V.tab === 'progresso' ? await progress() : home();
  const b = $('#bite'); if (b) b.oninput = () => draft = b.value;
}
const go = (v, top = 1) => { stopTalk(); talkOn = null; V = v; const h = v.cid ? 't-' + v.cid : v.tab; if (location.hash.slice(1) !== h) location.hash = h; draw().then(() => top && scrollTo(0, 0)); };
const routed = () => { const h = location.hash.slice(1); if (h.startsWith('t-')) { if (V.cid !== h.slice(2)) go({ tab: 'trilhas', cid: h.slice(2), sub: 'trilha' }); } else if (['trilhas', 'revisar', 'progresso'].includes(h) && (V.tab !== h || V.cid)) go({ tab: h }); };
function home() {
  return `<section class="hero">${river}<div class="wrap"><div class="say"><h1>Joga qualquer coisa. Eu mastigo.</h1><p>PDF, vídeo, link de rede social, foto do caderno ou só um assunto. Sai uma trilha de lições curtas feita daquilo.</p>
  <div class="eat"><label for="bite" hidden>Link, texto ou assunto</label><textarea id="bite" placeholder="Cola um link, um texto ou escreve o que quer aprender">${esc(draft)}</textarea><div class="row"><button class="btn alt sm" data-a="file">${ic('clip')}Arquivo</button><button class="btn sun" data-a="eat">Mastigar</button></div></div>
  <div class="kinds"><span>YouTube</span><span>TikTok</span><span>Instagram</span><span>X</span><span>PDF</span><span>Word</span><span>Slides</span><span>EPUB</span><span>Foto</span><span>Site</span></div></div><div class="art">${scene}</div></div></section>
  <div class="wrap"><section class="sec"><h2>Tuas trilhas</h2>${S.courses.length ? `<div class="grid">${[...S.courses].sort((a, b) => (b.last || 0) - (a.last || 0)).map(c => `<button class="course" style="background:${COL[c.color % 5]}" data-a="open" data-v="${esc(c.id)}"><h3>${esc(c.title)}</h3><div><span>${c.sum?.done || 0} de ${c.sum?.all || 0} etapas</span><div class="bar" style="margin-top:6px"><b style="width:${100 * (c.sum?.done || 0) / (c.sum?.all || 1)}%"></b></div></div></button>`).join('')}</div>` : '<p class="mut">Nenhuma trilha ainda. Joga o primeiro material ali em cima.</p>'}</section>
  <section class="sec two"><div><h2>Missões de hoje</h2>${missions().map(m => `<div class="mis">${medal(m.v >= m.of ? 'check' : 'bolt', m.v >= m.of ? '#08775a' : '#1a5cff')}<b>${m.t}</b><span class="mut">${m.v} de ${m.of}</span><div class="bar"><b style="width:${100 * m.v / m.of}%"></b></div></div>`).join('')}</div>
  <div><h2>${due.length ? `${due.length} ${due.length === 1 ? 'ponto pede' : 'pontos pedem'} revisão` : 'Memória em dia'}</h2><p class="mut" style="margin-bottom:14px">${due.length ? 'São os que você está prestes a esquecer. Rever agora rende mais do que amanhã.' : 'Cada exercício que você faz volta sozinho, um pouco antes da hora de esquecer.'}</p>${due.length ? '<button class="btn" data-a="review">Revisar agora</button>' : ''}</div></section></div>`;
}
const nextStep = c => { for (const [u, x] of c.units.entries()) { for (const [l, y] of x.lessons.entries()) if (!c.prog[y.id]) return { u, l }; if (!c.boss[u]) return { u, l: -1 }; } return null; };
function course(c) {
  const col = COL[c.color % 5], tabs = [['trilha', 'Trilha'], ['plano', 'Plano'], ['resumo', 'Resumo'], ['capi', 'Perguntar']], s = sumOf(c);
  return `<section class="chead" style="background:${col}"><div class="wrap"><button class="txt" data-a="go" data-v="trilhas">Todas as trilhas</button><h1>${esc(c.title)}</h1><p>${esc(c.resumo)}</p><div class="sub">${tabs.map(([v, t]) => `<button data-a="sub" data-v="${v}" ${V.sub === v ? 'aria-current="page"' : ''}>${t}</button>`).join('')}</div></div></section><div class="wrap">${V.sub === 'plano' ? planView(c) : V.sub === 'resumo' ? notes(c) : V.sub === 'capi' ? chat(c) : trail(c)}</div>`;
}
function trail(c) {
  const nx = nextStep(c), off = [0, 60, 110, 130, 100, 50];
  return c.units.map((u, i) => { let k = 0; const mv = () => `style="--c:${COL[(c.color + i) % 5]};margin-left:min(${off[k++ % 6]}px,calc(100% - 270px))"`;
    return `<section class="unit"><header style="background:${COL[(c.color + i) % 5]}"><div><h2>${esc(u.title)}</h2><p>${u.lessons.filter(l => c.prog[l.id]).length} de ${u.lessons.length} lições${c.boss[i] ? ', jacaré vencido' : ''}</p></div><button class="btn alt sm" data-a="pod" data-u="${i}">${ic('ear')}Ouvir</button></header><div class="trail">${u.lessons.map((l, j) => { const p = c.prog[l.id], now = nx && nx.u === i && nx.l === j; return `<button class="node ${p ? 'done' : now ? 'now' : 'lock'}" ${mv()} data-a="lesson" data-u="${i}" data-l="${j}"><span class="o">${ic(p ? 'check' : now ? 'star' : 'star')}</span><span><b>${esc(l.title)}</b><small>${p ? '★'.repeat(p.st) + '☆'.repeat(3 - p.st) : now ? 'Começar aqui' : '5 min'}</small></span></button>`; }).join('')}<button class="node ${c.boss[i] ? 'done' : nx && nx.u === i && nx.l < 0 ? 'now' : 'lock'}" ${mv()} data-a="boss" data-u="${i}"><span class="o">${ic('boss')}</span><span><b>Jacaré da unidade</b><small>${c.boss[i] ? 'Vencido' : nx && nx.u === i && nx.l < 0 ? 'Encarar' : 'Já sabe? Vence e pula a unidade'}</small></span></button></div></section>`; }).join('') + (nx ? '' : '<div class="empty">' + capy({ mood: 'joy' }) + '<h2>Trilha inteira mastigada</h2><p>Agora é deixar a revisão manter isso vivo.</p></div>');
}
// ---- study plan: spreads what is left over the chosen weekdays ----
const COST = { l: 6, b: 8, r: 3 };
function schedule(c) {
  const p = c.plan, todo = []; c.units.forEach((u, i) => { for (const l of u.lessons) if (!c.prog[l.id]) todo.push({ t: l.title, m: COST.l }); if (!c.boss[i]) todo.push({ t: `Jacaré: ${u.title}`, m: COST.b }); });
  const total = todo.reduce((a, x) => a + x.m, 0), days = []; let k = dayKey(), g = 0;
  while (todo.length && g++ < 730) { if (p.wd.includes(keyDate(k).getDay())) { const it = []; let left = Math.max(p.min, 6) - (days.length ? COST.r : 0); if (days.length) it.push({ t: 'Revisão do que está vencendo', m: COST.r }); do { it.push(todo[0]); left -= todo.shift().m; } while (todo.length && todo[0].m <= left); days.push({ k, it }); } k = addDays(k, 1); }
  let need = null; if (p.end) { let n = 0; for (let d = dayKey(); d <= p.end; d = addDays(d, 1)) if (p.wd.includes(keyDate(d).getDay())) n++; need = n ? Math.ceil(total / n + COST.r) : -1; }
  return { days, total, need };
}
const nice = k => { const d = keyDate(k); return [k === dayKey() ? 'Hoje' : k === addDays(dayKey(), 1) ? 'Amanhã' : WD[d.getDay()], `${d.getDate()} ${MS[d.getMonth()]}`]; };
function planView(c) {
  const p = c.plan, r = schedule(c), last = r.days.at(-1)?.k;
  const late = p.end && last > p.end;
  return `<section class="sec two"><div><h2>${last ? `Termina em ${nice(last)[1]}` : 'Trilha concluída'}</h2><p class="mut">${last ? `Faltam cerca de ${r.total} minutos de estudo, em ${r.days.length} ${r.days.length === 1 ? 'dia' : 'dias'}. Se pular um dia, o plano se refaz sozinho.` : 'Fica só a revisão.'}</p>${p.end && last ? `<p style="margin-top:12px"><b>${r.need < 0 ? 'Não há dia de estudo até a data escolhida. Marca mais dias.' : late ? `Não fecha até ${nice(p.end)[1]}. Precisa de ${r.need} minutos por dia.` : `Fecha até ${nice(p.end)[1]}. Mantém esse ritmo.`}</b></p>${late && r.need > 0 ? `<button class="btn sm" style="margin-top:12px" data-a="pmin" data-v="${r.need}">Ajustar para ${r.need} min</button>` : ''}` : ''}</div>
  <div class="form"><div><b>Minutos por dia</b><div class="pick">${[...new Set([10, 15, 20, 30, 45, 60, p.min])].sort((a, b) => a - b).map(m => `<button data-a="pmin" data-v="${m}" aria-pressed="${p.min === m}">${m}</button>`).join('')}</div></div><div><b>Dias da semana</b><div class="wd">${WD.map((d, i) => `<button data-a="pwd" data-v="${i}" aria-pressed="${p.wd.includes(i)}">${d}</button>`).join('')}</div></div><div><b><label for="pend">Data da prova ou meta</label></b><input type="date" id="pend" min="${dayKey()}" value="${esc(p.end || '')}"></div></div></section>
  <section class="sec">${r.days.slice(0, 40).map(d => { const [a, b] = nice(d.k); return `<div class="day"><b>${a}<small>${b}</small></b><ul>${d.it.map(x => `<li>${esc(x.t)}<span>${x.m} min</span></li>`).join('')}</ul></div>`; }).join('')}${r.days.length > 40 ? `<p class="mut" style="padding:14px 0">E mais ${r.days.length - 40} dias.</p>` : ''}</section>`;
}
function notes(c) {
  return `<section class="sec row"><button class="btn sm" data-a="copy">Copiar resumo</button></section>${c.units.map(u => `<section class="sec"><h2>${esc(u.title)}</h2><p style="max-width:68ch">${fmt(u.resumo)}</p><dl>${u.termos.map(t => `<dt>${esc(t.t)}</dt><dd>${esc(t.d)}</dd>`).join('')}</dl></section>`).join('')}
  <section class="sec"><h2>De onde veio</h2>${(c.sources || []).map(s => `<p style="overflow-wrap:anywhere">${/^https:\/\//.test(s.url || '') ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>` : esc(s.name)}${s.note ? ` <span class="mut">(${esc(s.note)})</span>` : ''}</p>${(s.refs || []).map(r => `<p class="small"><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.title || r.url)}</a></p>`).join('')}`).join('')}<p style="margin-top:18px"><button class="txt" style="padding-left:0" data-a="del">Apagar esta trilha</button></p></section>`;
}
function chat(c) {
  const h = chats[c.id] ||= []; const sug = [`Me explica "${c.units[0].termos[0]?.t || c.title}" com um exemplo`, 'Qual a ideia mais importante daqui?', 'Me faz uma pergunta difícil sobre isso'];
  return `<div class="chat">${h.length ? h.map(m => `<div class="msg ${m.role === 'user' ? 'me' : ''}">${esc(m.content)}</div>`).join('') : `<div class="msg">Leio o teu material antes de responder. O que ficou estranho?</div><div class="pick">${sug.map(s => `<button data-a="sug">${esc(s)}</button>`).join('')}</div>`}</div><form class="ask" id="askf"><label for="chatbox" hidden>Tua pergunta</label><input type="text" id="chatbox" placeholder="Pergunta sobre ${esc(c.title)}" autocomplete="off"><button class="btn sm">Enviar</button></form>`;
}
function review() {
  return due.length ? `<div class="wrap empty">${capy()}<h1>${due.length} ${due.length === 1 ? 'ponto' : 'pontos'} para rever</h1><p style="max-width:46ch">A rodada tem até 15 e mistura as tuas trilhas de propósito. Errou, volta amanhã. Acertou, o intervalo cresce.</p><button class="btn" data-a="review">Começar</button></div>` : `<div class="wrap empty">${capy({ mood: 'joy' })}<h1>Nada vencendo hoje</h1><p style="max-width:46ch">Faz uma lição e os exercícios dela entram aqui amanhã, depois em 3 dias, depois em 7.</p><button class="btn" data-a="go" data-v="trilhas">Ir para as trilhas</button></div>`;
}
async function progress() {
  const w = Array.from({ length: 7 }, (_, i) => addDays(dayKey(), i - 6)), xs = w.map(k => S.days[k]?.xp || 0), mx = Math.max(S.set.goal, ...xs), lv = level(), prev = Array.from({ length: 7 }, (_, i) => S.days[addDays(dayKey(), i - 13)]?.xp || 0).reduce((a, b) => a + b, 0), cur = xs.reduce((a, b) => a + b, 0);
  const mast = []; for (const c of S.courses) { const it = Object.values((await srs(c.id)).items); if (it.length) mast.push({ t: c.title, n: it.length, f: it.filter(x => x.iv >= 7).length }); }
  return `<div class="wrap"><section class="sec"><h1>Nível ${lv.l}</h1><div class="bar" style="margin:14px 0 6px"><b style="width:${100 * (lv.x - lv.from) / (lv.to - lv.from)}%"></b></div><p class="mut">Faltam ${lv.to - lv.x} XP para o nível ${lv.l + 1}</p></section>
  <section class="sec big"><div><b>${streak()}</b>dias seguidos</div><div><b>${freezes()}</b>folgas guardadas</div><div><b>${sumDays('les')}</b>lições feitas</div><div><b>${S.best || 0}</b>recorde de acertos seguidos</div></section>
  <section class="sec"><h2>${prev && cur > prev ? `Semana melhor que a anterior: ${cur} contra ${prev} XP` : `${cur} XP nos últimos 7 dias`}</h2><div class="week">${w.map((k, i) => `<div class="${xs[i] >= S.set.goal ? 'hit2' : ''} ${i === 6 ? 't' : ''}">${xs[i] || ''}<b style="height:${Math.round(78 * xs[i] / mx)}%"></b><span>${i === 6 ? 'hoje' : WD[keyDate(k).getDay()]}</span></div>`).join('')}</div><div style="margin-top:20px"><b>Meta por dia, em XP</b><div class="pick" style="margin-top:8px">${[20, 40, 70, 120].map(g => `<button data-a="goal" data-v="${g}" aria-pressed="${S.set.goal === g}">${g}</button>`).join('')}</div></div></section>
  ${mast.length ? `<section class="sec"><h2>Quanto está firme na memória</h2>${mast.map(m => `<div style="margin-bottom:14px"><div class="row" style="justify-content:space-between"><b>${esc(m.t)}</b><span class="mut">${m.f} de ${m.n} pontos</span></div><div class="bar"><b style="width:${100 * m.f / m.n}%"></b></div></div>`).join('')}<p class="mut small">Firme quer dizer que o próximo intervalo já passa de 7 dias.</p></section>` : ''}
  <section class="sec"><h2>Medalhas</h2><div class="meds">${ACH.map(a => `<div class="med ${S.ach[a.id] ? '' : 'off'}">${medal(a.i, a.c)}<b>${a.t}</b>${a.d}</div>`).join('')}</div></section></div>`;
}

// ---- bringing material in ----
const sheet = html => { const s = $('#sheet'); s.hidden = false; s.innerHTML = `<div class="box" role="dialog" aria-modal="true">${html}</div>`; };
function takeText() {
  const t = draft.trim(); if (!t) return false;
  const urls = t.match(/https?:\/\/[^\s<>"]+/g) || (/^(www\.)?[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(t) ? ['https://' + t] : []), rest = t.replace(/https?:\/\/[^\s<>"]+/g, '').trim();
  for (const u of new Set(urls)) add({ kind: 'link', name: u, url: u });
  if (!urls.length || rest.length > 200) { const b = rest || t; add(b.length < 200 ? { kind: 'tema', name: b } : { kind: 'texto', name: b.slice(0, 60) + '...', text: b }); } else if (rest) O.focus = rest;
  draft = ''; const b = $('#bite'); if (b) b.value = ''; return true;
}
function add(x) { x.id = uid(); x.st = 'Na fila'; tray.push(x); run(x); }
async function run(x) {
  x.err = null; x.ok = false; const say = m => { x.st = m; const e = document.getElementById('st-' + x.id); if (e) e.textContent = m; };
  try {
    let r = x.kind === 'file' ? await readFile(x.file, say) : x.kind === 'link' ? await readLink(x.url, say) : x.kind === 'tema' ? await writeTopic(x.name, say) : { text: x.text };
    if (r.images) r.text = [r.text, await look(r.images, r.look, say)].filter(Boolean).join('\n\n');
    r.text = (r.text || '').trim(); if (r.text.length < 80) throw Error('Veio quase sem texto. Não dá para montar lição com isso.');
    Object.assign(x, { text: r.text, title: r.title, note: r.note, refs: r.refs, ok: true, st: `${r.text.split(/\s+/).length.toLocaleString('pt-BR')} palavras${r.note ? ', ' + r.note : ''}` });
  } catch (e) { x.err = e?.message || 'Não consegui ler.'; x.st = x.err; }
  if (tray.includes(x) && !making) trayView();
}
function trayView() {
  if (!tray.length) { $('#sheet').hidden = true; return; }
  const y = $('#sheet .box')?.scrollTop || 0, busy = tray.some(x => !x.ok && !x.err), ok = tray.some(x => x.ok), pick = (k, o) => `<div class="pick">${o.map(([v, t]) => `<button data-a="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(O[k]) === String(v)}">${t}</button>`).join('')}</div>`, foc = $('#focus') === document.activeElement;
  sheet(`<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h2>Montar a trilha</h2><button class="x" data-a="cancel" aria-label="Fechar">${ic('x')}</button></div><div style="margin:8px 0 6px">${tray.map(x => `<div class="src ${x.err ? 'bad' : ''}">${x.ok ? `<span style="color:var(--ok)">${ic('check')}</span>` : ic(x.kind === 'link' ? 'link' : 'doc')}<div><b>${esc(x.title || x.name)}</b><small id="st-${x.id}" aria-live="polite">${esc(x.st)}</small></div><div class="row" style="gap:0;flex-wrap:nowrap">${x.err ? `<button class="txt" data-a="retry" data-v="${x.id}">Tentar de novo</button>` : ''}<button class="x" data-a="rm" data-v="${x.id}" aria-label="Remover">${ic('x')}</button></div></div>`).join('')}</div><button class="txt" style="padding-left:0" data-a="file">Juntar mais um arquivo</button>
  <div class="form" style="margin-top:10px"><div><b>Pra quê?</b>${pick('goal', [['entender', 'Entender'], ['prova', 'Passar em prova'], ['usar', 'Usar na prática']])}</div><div><b>Quanto você já sabe?</b>${pick('level', [['zero', 'Nada'], ['meio', 'Um pouco'], ['forte', 'Bastante']])}</div><div><b>Tamanho</b>${pick('size', [['rapida', 'Rápida'], ['completa', 'Completa'], ['profunda', 'Profunda']])}</div><div><b>Minutos por dia</b>${pick('min', [[10, '10'], [15, '15'], [30, '30'], [60, '60']])}</div><div><b><label for="focus">Quer foco em algo? (opcional)</label></b><input type="text" id="focus" value="${esc(O.focus)}" placeholder="Ex.: só o capítulo 3, ou o que cai no Enem"></div>
  <button class="btn sun wide" data-a="make" ${ok && !busy ? '' : 'disabled'}>${busy ? 'Lendo o material...' : ok ? 'Criar trilha' : 'Preciso de um material que abra'}</button></div>`);
  $('#sheet .box').scrollTop = y; const f = $('#focus'); f.oninput = () => O.focus = f.value; if (foc) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); }
}
async function make() {
  const src = tray.filter(x => x.ok); if (!src.length || making) return; const job = making = {};
  sheet(`<div class="chew">${capy({ chew: 1 })}<h2>Mastigando</h2><p class="mut" id="mk" aria-live="polite">Separando o material</p><ul class="live" id="lv"></ul><button class="txt" data-a="stop">Cancelar</button></div>`);
  const say = m => { const e = $('#mk'); if (e && making === job) e.textContent = m; };
  try {
    let segs = toSegs(src.map(x => (src.length > 1 ? `Fonte: ${x.title || x.name}\n` : '') + x.text).join('\n\n')); let cut = '';
    if (segs.length > 400) { segs = segs.slice(0, 400); cut = 'li os primeiros 1,2 milhão de caracteres'; }
    const j = await makeTrail(segs, O, say, (t, l) => { if (making !== job) return; const e = document.createElement('li'); if (l) e.className = 'l'; e.textContent = t; $('#lv')?.append(e); e.scrollIntoView({ block: 'nearest' }); });
    if (making !== job) return;
    const id = uid(), color = (S.courses.length ? S.courses.at(-1).color + 1 : 0) % 5;
    const c = { id, ...j, color, o: { ...O }, sources: src.map(x => ({ name: x.title || x.name, url: x.url || '', note: [x.note, cut].filter(Boolean).join(', '), refs: x.refs || [] })), nsegs: segs.length, prog: {}, boss: {}, plan: { min: +O.min, wd: [0, 1, 2, 3, 4, 5, 6] } };
    for (let i = 0; i * PER < segs.length; i++) Store.put(`m_${id}_${i}`, { parts: segs.slice(i * PER, i * PER + PER) });
    Store.put('c_' + id, c); S.courses.push({ id, title: c.title, color, sum: sumOf(c), last: Date.now() }); save();
    tray = []; O.focus = ''; making = null; $('#sheet').hidden = true; Snd.win(); go({ tab: 'trilhas', cid: id, sub: 'trilha' });
    getLesson(c, 0, 0).catch(() => {}); // first lesson ready by the time they tap
  } catch (e) { if (making !== job) return; making = null; trayView(); toast(e?.message || 'Não deu para criar a trilha.'); }
}
function waiting(t) { sheet(`<div class="chew">${capy({ chew: 1 })}<h2>${esc(t)}</h2><p class="mut">Leva de 20 segundos a 1 minuto na primeira vez. Depois fica guardado.</p><button class="txt" data-a="nowait">Deixar para depois</button></div>`); }
let hold = 0;
async function open(title, load, then) { const h = ++hold; const slow = setTimeout(() => h === hold && waiting(title), 150); try { const d = await load(); clearTimeout(slow); if (h !== hold) return; $('#sheet').hidden = true; then(d); } catch (e) { clearTimeout(slow); if (h !== hold) return; $('#sheet').hidden = true; toast(e?.message || 'Não deu certo. Tenta de novo.'); } }

const Acts = {
  go(b) { go({ tab: b.dataset.v }); }, open(b) { go({ tab: 'trilhas', cid: b.dataset.v, sub: 'trilha' }); }, sub(b) { stopTalk(); V.sub = b.dataset.v; draw(); },
  sound() { S.set.sound = !S.set.sound; save(); draw(); }, goal(b) { S.set.goal = +b.dataset.v; save(); draw(); },
  file() { $('#file').click(); }, eat() { if (takeText()) trayView(); else $('#file').click(); },
  opt(b) { O[b.dataset.k] = b.dataset.v; trayView(); }, rm(b) { tray = tray.filter(x => x.id !== b.dataset.v); trayView(); }, retry(b) { const x = tray.find(x => x.id === b.dataset.v); x.err = null; x.st = 'Tentando de novo'; trayView(); run(x); },
  cancel() { tray = []; $('#sheet').hidden = true; }, make, stop() { making = null; trayView(); }, nowait() { hold++; $('#sheet').hidden = true; },
  lesson(b) { const c = C, u = +b.dataset.u, l = +b.dataset.l, x = c.units[u].lessons[l]; open(x.title, () => getLesson(c, u, l), d => { play('lesson', d.steps.map((s, i) => stepOf(s, c.id, x.id + ':' + i)), { cid: c.id, ui: u, li: l }); const n = l + 1 < c.units[u].lessons.length ? [u, l + 1] : c.units[u + 1] ? [u + 1, 0] : null; if (n && c.id !== 'demo') setTimeout(() => getLesson(c, ...n).catch(() => {}), 3000); }); },
  boss(b) { const c = C, u = +b.dataset.u; open('Chamando o jacaré', () => getBoss(c, u), d => play('boss', d.steps.map((s, i) => stepOf(s, c.id, `boss${u}:${i}`)), { cid: c.id, ui: u })); },
  async review() { const steps = []; for (const x of due) { if (steps.length >= 15) break; const [a, i] = x.ref.split(':'), d = await Store.get(a.startsWith('boss') ? `b_${x.cid}_${a.slice(4)}` : `l_${x.cid}_${a}`); if (d?.steps[i]) steps.push(stepOf(d.steps[i], x.cid, x.ref)); } steps.length ? play('review', shuffle(steps)) : toast('Não achei os exercícios neste aparelho.'); },
  pod(b) { const c = C, u = +b.dataset.u; open('Gravando a conversa', () => getPod(c, u), d => { talkOn = d.lines; sheet(`<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h2>${esc(c.units[u].title)}</h2><button class="x" data-a="podx" aria-label="Fechar">${ic('x')}</button></div><div style="margin:12px 0"><button class="btn" data-a="podplay" id="pp">${ic('play')}<span>Tocar</span></button></div><div class="pod">${d.lines.map(l => `<p class="${l.s}">${esc(l.t)}</p>`).join('')}</div>`); }); },
  async podplay(b) { const lines = talkOn, end = () => { b.dataset.on = ''; b.innerHTML = ic('play') + '<span>Tocar</span>'; document.querySelector('.pod .on')?.classList.remove('on'); }; if (b.dataset.on) { stopTalk(); return end(); } b.dataset.on = '1'; b.innerHTML = ic('stop') + '<span>Parar</span>'; try { await talk(lines, i => { document.querySelector('.pod .on')?.classList.remove('on'); const p = document.querySelectorAll('.pod p')[i]; p?.classList.add('on'); p?.scrollIntoView({ block: 'nearest' }); }); } catch (e) { if (e?.code === 'not_granted' || e?.code === 'rate_limited' || e?.message === 'sem voz') toast('A voz não está disponível agora. Dá para ler a conversa.'); } end(); },
  podx() { stopTalk(); talkOn = null; $('#sheet').hidden = true; },
  pmin(b) { C.plan.min = +b.dataset.v; Store.put('c_' + C.id, C); draw(); }, pwd(b) { const v = +b.dataset.v, w = C.plan.wd; if (w.includes(v)) { if (w.length === 1) return toast('Deixa pelo menos um dia.'); C.plan.wd = w.filter(x => x !== v); } else w.push(v); Store.put('c_' + C.id, C); draw(); },
  async copy() { const t = `${C.title}\n${C.resumo}\n\n` + C.units.map(u => `${u.title}\n${u.resumo}\n${u.termos.map(x => `- ${x.t}: ${x.d}`).join('\n')}`).join('\n\n'); try { await navigator.clipboard.writeText(t); toast('Resumo copiado.'); } catch { toast('O navegador não deixou copiar.'); } },
  sug(b) { send(b.textContent); },
  del() { sheet(`<h2>Apagar "${esc(C.title)}"?</h2><p style="margin:10px 0 18px">Some a trilha, o progresso nela e a revisão dela. Teu XP e tua sequência ficam.</p><div class="row"><button class="btn sm" data-a="delyes">Apagar</button><button class="btn alt sm" data-a="nowait">Manter</button></div>`); },
  async delyes() { const c = C; S.gone[c.id] = 1; S.courses = S.courses.filter(x => x.id !== c.id); save(); $('#sheet').hidden = true; go({ tab: 'trilhas' }); const ids = ['c_' + c.id, 's_' + c.id, ...c.units.flatMap((u, i) => [`b_${c.id}_${i}`, `p_${c.id}_${i}`, ...u.lessons.map(l => `l_${c.id}_${l.id}`)]), ...Array.from({ length: Math.ceil((c.nsegs || 0) / PER) }, (_, i) => `m_${c.id}_${i}`)]; for (const i of ids) await Store.drop(i); },
  ...PlayActs,
};
async function send(q) {
  q = q.trim(); const c = C, h = chats[c.id]; if (!q || h.busy) return; h.busy = true; h.push({ role: 'user', content: q }, { role: 'assistant', content: 'Procurando no teu material...' }); await draw();
  const show = t => { h.at(-1).content = t; if (V.sub === 'capi' && C?.id === c.id) { const m = document.querySelectorAll('.msg'); if (m.length) { m[m.length - 1].textContent = t; m[m.length - 1].scrollIntoView({ block: 'nearest' }); } } };
  try { const r = await tutor(c, h.slice(0, -1).map(({ role, content }) => ({ role, content })), ({ text }) => show(text)); show(r.text); } catch (e) { h.splice(-2); toast(e.message); await draw(); const b = $('#chatbox'); if (b) b.value = q; }
  h.busy = false; $('#chatbox')?.focus();
}
addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) Acts[b.dataset.a]?.(b); });
addEventListener('submit', e => { if (e.target.id === 'askf') { e.preventDefault(); send($('#chatbox').value); } });
addEventListener('change', e => { if (e.target.id === 'pend') { C.plan.end = e.target.value || null; Store.put('c_' + C.id, C); draw(); } if (e.target.id === 'file') { files(e.target.files); e.target.value = ''; } });
function files(l) { if (making || P) return; takeText(); for (const f of l) add({ kind: 'file', name: f.name, file: f }); if (tray.length) trayView(); }
let dg = 0; addEventListener('dragenter', e => { if (e.dataTransfer?.types.includes('Files')) { dg++; $('#drop').hidden = false; } }); addEventListener('dragleave', () => { if (--dg <= 0) { dg = 0; $('#drop').hidden = true; } }); addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); dg = 0; $('#drop').hidden = true; if (e.dataTransfer.files.length) files(e.dataTransfer.files); else { const t = e.dataTransfer.getData('text'); if (t && !P) { draft = t; if (takeText()) trayView(); } } });
addEventListener('paste', e => { if (e.clipboardData?.files.length) { e.preventDefault(); files(e.clipboardData.files); } });
addEventListener('hashchange', routed);

// ---- start ----
const start = d => {
  if (d?.V) { V = d.V; draft = d.draft || ''; O = d.O || O; chats = d.chats || {}; } const h = location.hash.slice(1); if (!d?.V && h.startsWith('t-')) V = { tab: 'trilhas', cid: h.slice(2), sub: 'trilha' }; else if (!d?.V && ['revisar', 'progresso'].includes(h)) V = { tab: h };
  const first = V.cid && !S.courses.some(c => c.id === V.cid);
  Store.connect().then(() => { useFreeze(); for (const c of S.courses) { const k = Store.mem['c_' + c.id]; if (k) c.sum = sumOf(k); } if (!P && $('#sheet').hidden) { const t = document.activeElement?.id; draw().then(() => { if (t) document.getElementById(t)?.focus(); }); } });
  if (!first) draw(); if (d?.P) { P = d.P; P.busy = 0; drawPlay(); }
};
window.claude?.hot?.snapshot(() => ({ V, P, draft, O, chats: JSON.parse(JSON.stringify(chats)) }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
