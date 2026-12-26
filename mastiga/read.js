// Reading anything: files are opened here in the browser; links go through the person's connectors.
const TAV = 'Tavily', VID = 'vidIQ', SCR = 'Scriptivox';
const libs = {};
const lib = (src, g) => libs[src] ||= new Promise((ok, no) => { if (window[g]) return ok(window[g]); const s = document.createElement('script'); s.src = src; s.onload = () => ok(window[g]); s.onerror = () => { delete libs[src]; no(Error('Não consegui carregar o leitor desse arquivo. Tenta de novo.')); }; document.head.append(s); });
const strip = html => { const d = new DOMParser().parseFromString(html, 'text/html'); d.querySelectorAll('script,style,nav,footer,noscript').forEach(e => e.remove()); d.querySelectorAll('p,div,li,h1,h2,h3,h4,tr,br').forEach(e => e.append('\n')); return d.body.textContent; };
const mb = n => (n / 1048576).toFixed(1).replace('.', ',') + ' MB';

async function readFile(f, say) {
  const n = f.name.toLowerCase(), ext = n.split('.').pop();
  if (ext === 'pdf' || f.type === 'application/pdf') return readPdf(f, say);
  if (ext === 'docx') { const m = await lib('vendor/mammoth.browser.min.js', 'mammoth'); return { text: (await m.extractRawText({ arrayBuffer: await f.arrayBuffer() })).value }; }
  if (['pptx', 'epub', 'odt', 'odp', 'xlsx'].includes(ext)) return { text: await readZip(f, ext) };
  if (f.type.startsWith('image/')) return { text: '', images: [f], look: 'foto ou print' };
  if (f.type.startsWith('video/') || ['mp4', 'webm', 'mov', 'mkv'].includes(ext)) return readVideo(f, say);
  if (f.type.startsWith('audio/')) throw Error('Áudio direto do aparelho eu não consigo ouvir. Sobe no Google Drive, libera para "qualquer pessoa com o link" e cola o link aqui.');
  if (['doc', 'ppt', 'xls'].includes(ext)) throw Error('Formato antigo do Office. Salva como .docx, .pptx ou PDF e manda de novo.');
  let t = await f.text();
  if (/\u0000/.test(t.slice(0, 2000))) throw Error('Não reconheci esse tipo de arquivo. Manda em PDF, DOCX, PPTX, EPUB, TXT, imagem ou vídeo.');
  if (ext === 'srt' || ext === 'vtt') t = t.replace(/^WEBVTT.*$/m, '').replace(/^\d+\s*$/gm, '').replace(/^.*-->.*$/gm, '').replace(/<[^>]+>/g, '').replace(/\s*\n\s*/g, ' ');
  if (ext === 'html' || ext === 'htm') t = strip(t);
  return { text: t };
}
async function readPdf(f, say) {
  const pdf = await lib('vendor/pdf.min.js', 'pdfjsLib');
  pdf.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
  let doc;
  try { doc = await pdf.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false }).promise; }
  catch (e) { throw Error(e?.name === 'PasswordException' ? 'Esse PDF tem senha. Tira a senha e manda de novo.' : 'Esse PDF está corrompido ou não abriu.'); }
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const pg = await doc.getPage(i), tc = await pg.getTextContent(); let s = '', y = null;
    for (const it of tc.items) { if (!('str' in it)) continue; const ny = it.transform[5]; if (y !== null && Math.abs(ny - y) > 2) s += Math.abs(ny - y) > it.height * 1.8 ? '\n\n' : '\n'; s += it.str + (it.hasEOL ? '' : ' '); y = ny; }
    pages.push(s.replace(/-\n(?=[a-zà-ú])/g, '').replace(/([^\n.!?:])\n(?!\n)/g, '$1 '));
    if (i % 5 === 0 || i === doc.numPages) say(`Página ${i} de ${doc.numPages}`);
  }
  const text = pages.join('\n\n');
  if (text.replace(/\s/g, '').length / doc.numPages > 60) return { text, note: doc.numPages === 1 ? '1 página' : `${doc.numPages} páginas` };
  // Scanned: photograph the pages for Claude to read.
  const images = [], max = Math.min(doc.numPages, 24);
  for (let i = 1; i <= max; i++) {
    say(`PDF escaneado: fotografando página ${i} de ${max}`);
    const pg = await doc.getPage(i), v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: 1300 / Math.max(v0.width, v0.height) });
    const c = document.createElement('canvas'); c.width = v.width; c.height = v.height;
    await pg.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
    images.push(await new Promise(r => c.toBlob(r, 'image/jpeg', .85)));
  }
  return { text, images, look: 'página escaneada', note: doc.numPages > max ? `escaneado, li as ${max} primeiras de ${doc.numPages} páginas` : `${doc.numPages} páginas escaneadas` };
}
async function readZip(f, ext) {
  const Z = await lib('vendor/jszip.min.js', 'JSZip'), z = await Z.loadAsync(await f.arrayBuffer()), xml = async p => new DOMParser().parseFromString(await z.file(p).async('string'), 'text/xml');
  const num = s => +s.match(/(\d+)\.xml$/)[1];
  if (ext === 'pptx') {
    const out = []; for (const p of Object.keys(z.files).filter(p => /^ppt\/slides\/slide\d+\.xml$/.test(p)).sort((a, b) => num(a) - num(b))) {
      const ps = [...(await xml(p)).getElementsByTagName('a:p')].map(e => [...e.getElementsByTagName('a:t')].map(t => t.textContent).join('')).filter(Boolean);
      const np = p.replace('slides/slide', 'notesSlides/notesSlide'), nt = z.file(np) ? [...(await xml(np)).getElementsByTagName('a:t')].map(t => t.textContent).join(' ') : '';
      out.push(`Slide ${num(p)}\n${ps.join('\n')}${nt.length > 5 ? '\nNotas: ' + nt : ''}`);
    } return out.join('\n\n');
  }
  if (ext === 'epub') {
    const opf = (await xml('META-INF/container.xml')).getElementsByTagName('rootfile')[0].getAttribute('full-path'), dir = opf.includes('/') ? opf.replace(/[^/]+$/, '') : '', d = await xml(opf);
    const href = {}; for (const i of d.getElementsByTagNameNS('*', 'item')) href[i.getAttribute('id')] = i.getAttribute('href');
    const out = []; for (const r of d.getElementsByTagNameNS('*', 'itemref')) { const p = dir + decodeURIComponent(href[r.getAttribute('idref')] || ''); if (z.file(p)) out.push(strip(await z.file(p).async('string'))); }
    return out.join('\n\n');
  }
  if (ext === 'xlsx') { const p = 'xl/sharedStrings.xml'; return z.file(p) ? [...(await xml(p)).getElementsByTagName('t')].map(t => t.textContent).join('\n') : ''; }
  return [...(await xml('content.xml')).getElementsByTagNameNS('*', 'p')].map(e => e.textContent).join('\n');
}
async function readVideo(f, say) {
  const v = document.createElement('video'), url = URL.createObjectURL(f); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
  const ev = n => new Promise((ok, no) => { v.addEventListener(n, ok, { once: true }); v.addEventListener('error', () => no(Error('O navegador não abre esse formato de vídeo. Manda em MP4 ou cola um link.')), { once: true }); setTimeout(() => no(Error('O vídeo demorou demais para abrir.')), 30000); });
  try {
    await ev('loadeddata'); const n = 16, images = [];
    for (let i = 0; i < n; i++) {
      say(`Capturando cena ${i + 1} de ${n}`); const p = ev('seeked'); v.currentTime = Math.max(.01, v.duration * (i + .5) / n); await p;
      const k = Math.min(1, 1100 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = v.videoWidth * k; c.height = v.videoHeight * k; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
      images.push(await new Promise(r => c.toBlob(r, 'image/jpeg', .8)));
    }
    return { text: '', images, look: 'cena de vídeo, em ordem', note: 'só a imagem. Para usar a fala, cola o link do vídeo ou manda a legenda .srt' };
  } finally { URL.revokeObjectURL(url); }
}

// ---- links ----
const pay = r => { let p = r?.payload ?? r?.structuredContent; if (p == null) p = r?.content?.find(c => c.type === 'text')?.text; if (typeof p === 'string') try { return JSON.parse(p); } catch { return p; } return p; };
const rawText = r => (r?.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n') || (typeof r?.payload === 'string' ? r.payload : JSON.stringify(r?.payload ?? ''));
async function call(server, tool, input) { const m = await cap('mcp'); if (!m) throw { code: 'no_mcp' }; return m.callTool(server, tool, input); }
async function tavily(url, deep) {
  const p = pay(await call(TAV, 'tavily_extract', { urls: [url], format: 'text', extract_depth: deep ? 'advanced' : 'basic' })), r = p?.results?.[0];
  if (!r?.raw_content) throw { code: 'empty' }; return { title: r.title, text: r.raw_content };
}
async function vidiq(url) { const p = pay(await call(VID, 'vidiq_video_transcript', { videoId: url })); if (!p?.transcription) throw { code: 'empty' }; return { text: p.transcription.replace(/\[\d+:\d\d(:\d\d)?\]\s*/g, '') }; }
async function scriptivox(url, say) {
  const body = t => t.match(/<<<TRANSCRIPT[^>]*>>>([\s\S]*?)<<<END/)?.[1]?.replace(/\[\d+:\d\d(:\d\d)?\]\s*(SPEAKER \d+:\s*)?/g, '').trim();
  let t = rawText(await call(SCR, 'transcribe_url', { url })), id = t.match(/transcription_id:\s*([\w-]{8,})/)?.[1], title = t.match(/^name:\s*(.+)$/m)?.[1], out = '';
  for (let i = 0; !body(t) && id && i < 30; i++) {
    say('Transcrevendo o áudio, isso leva alguns minutos'); const st = rawText(await call(SCR, 'transcribe_status', { transcription_id: id, wait_seconds: 25 }));
    if (/\bfailed\b/i.test(st)) throw { code: 'empty' };
    if (/\bcompleted\b/i.test(st)) t = rawText(await call(SCR, 'get_transcript', { transcription_id: id, max_chars: 100000 }));
  }
  out = body(t); if (!out) throw { code: 'empty' };
  for (let next = t.match(/next_segment:\s*(\d+)/)?.[1], g = 0; next && g < 12; g++) { const p = rawText(await call(SCR, 'get_transcript', { transcription_id: id, start_segment: +next, max_chars: 100000 })); out += '\n' + (body(p) || ''); next = p.match(/next_segment:\s*(\d+)/)?.[1]; }
  return { title, text: out };
}
async function carousel(url) {
  const r = await call(VID, 'vidiq_watch_shortform_content', { url }), imgs = (r.content || []).filter(c => c.type === 'image');
  if (!imgs.length) throw { code: 'empty' };
  return { text: '', images: imgs.map(i => new Blob([Uint8Array.from(atob(i.data), c => c.charCodeAt(0))], { type: i.mimeType || 'image/jpeg' })), look: 'slide de um carrossel de rede social, em ordem' };
}
const FIX = { no_mcp: () => 'Links só abrem com o app dentro do Claude, com a tua conta logada.', server_not_connected: s => `Conecta o ${s} em Configurações, Conectores, no Claude.`, needs_reauth: s => `O ${s} pediu login de novo. Reconecta em Configurações, Conectores.`, not_in_manifest: s => `O ${s} não foi liberado para o app.`, approval_required: s => `Faltou você permitir o ${s}.`, rate_limited: s => `O ${s} limitou por agora.` };
async function readLink(url, say) {
  let u; try { u = new URL(url); } catch { throw Error('Esse link está incompleto.'); }
  const h = u.hostname.replace(/^(www|m|mobile)\./, ''), p = u.pathname, tries = [];
  const T = (n, f) => tries.push([n, f]);
  const yt = /(^|\.)youtube\.com$|^youtu\.be$/.test(h) && (u.searchParams.get('v') || p.match(/^\/(?:shorts\/|live\/|embed\/)?([\w-]{11})$/)?.[1]);
  if (yt) {
    const w = 'https://www.youtube.com/watch?v=' + yt; let desc;
    T(TAV, async () => { const r = await tavily(w, true), i = r.text.search(/\nTranscript\n/); if (i < 0 || r.text.length - i < 400) { desc = r; throw { code: 'empty' }; } return { title: r.title, text: r.text.slice(i + 12).replace(/\nRelated\s*$/, '') }; });
    T(VID, async () => ({ title: desc?.title, ...await vidiq(w) })); T(SCR, () => scriptivox(w, say));
    T(TAV, async () => { if ((desc?.text.length || 0) < 900) throw { code: 'empty' }; return { ...desc, note: 'sem transcrição, usei só a descrição' }; });
  } else if (/instagram\.com$|tiktok\.com$/.test(h) && /\/(p|photo)\//.test(p)) {
    T(VID, () => carousel(url)); T(VID, () => vidiq(url)); T(TAV, () => tavily(url, true)); T(SCR, () => scriptivox(url, say));
  } else if (/(^|\.)(tiktok\.com|instagram\.com|facebook\.com|fb\.watch|snapchat\.com|kwai\.com)$/.test(h)) {
    T(VID, () => vidiq(url)); T(SCR, () => scriptivox(url, say)); T(TAV, () => tavily(url, true));
  } else if (/^(x|twitter)\.com$/.test(h)) {
    T(TAV, async () => { const r = await tavily(url, true); if (r.text.length < 500) throw { code: 'empty' }; return r; }); T(VID, () => vidiq(url)); T(SCR, () => scriptivox(url, say)); T(TAV, () => tavily(url, true));
  } else if (h === 'docs.google.com') {
    const id = p.match(/\/d\/([\w-]+)/)?.[1], k = p.includes('/presentation/') ? 'presentation' : 'document'; T(TAV, () => tavily(`https://docs.google.com/${k}/d/${id}/export${k === 'document' ? '?format=txt' : '/pdf'}`)); T(TAV, () => tavily(url, true));
  } else if (/drive\.google\.com|dropbox\.com|1drv\.ms|sharepoint\.com/.test(h)) {
    const id = p.match(/\/d\/([\w-]+)/)?.[1]; T(SCR, () => scriptivox(url, say)); T(TAV, () => tavily(id ? 'https://drive.google.com/uc?export=download&id=' + id : url.replace(/dl=0/, 'dl=1'), true));
  } else if (/\.(mp3|m4a|wav|ogg|mp4|mov|webm)$/i.test(p) || /podcasts\.apple\.com/.test(h)) T(SCR, () => scriptivox(url, say));
  else { T(TAV, async () => { const r = await tavily(url); if (r.text.length < 400) throw { code: 'empty' }; return r; }); T(TAV, () => tavily(url, true)); }
  const why = new Set();
  for (const [s, f] of tries) {
    try { say(`Lendo com ${s}`); const r = await f(); if ((r.text || '').trim().length < 80 && !r.images) throw { code: 'empty' }; return { ...r, title: r.title && !/^(Instagram|TikTok|Facebook)$/.test(r.title) ? r.title : null }; }
    catch (e) { console.warn(s, e?.code || e); if (FIX[e?.code]) why.add(FIX[e.code](s)); if (e?.code === 'no_mcp') break; }
  }
  throw Error([...why].join(' ') || 'Esse link não deixou ler: é privado, foi apagado ou bloqueia leitura. Cola o texto dele aqui que funciona igual.');
}
