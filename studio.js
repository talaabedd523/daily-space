'use strict';
// Private editor. Nothing here is readable without the private link and passcode,
// and nothing can be changed without the owner's own GitHub key.
const $ = s => document.querySelector(s), page = $('#page');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const id = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');
const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* asks again next time */ } }, del: k => { try { localStorage.removeItem(k); } catch { /* none */ } } };
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const un64 = s => Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0));
const te = new TextEncoder(), td = new TextDecoder();
const OWNER = location.hostname.split('.')[0], REPO = location.pathname.split('/')[1];
const TK = 'studio.key.' + REPO, LK = 'studio.link.' + REPO;
let K, C, token = '', sha = '', dirty = false, busy = false, gone = [];
const files = {};   // id -> { url, blob, sent }

async function gh(path, opt = {}) {
  const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/${path}`, { cache: 'no-store', ...opt, headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token } });
  if (!r.ok) throw Object.assign(Error('github'), { status: r.status });
  return r.json();
}
const why = e => ({ 401: 'GitHub no longer accepts the key. Make a new one and connect again.', 403: "The key isn't allowed to change this app. Check that it has Contents: Read and write.", 404: "The key can't see this app. Check that you picked the right repository.", 409: 'This was changed on another device. Reload this page, then try again.', 422: 'This was changed on another device. Reload this page, then try again.' }[e.status] || "Couldn't reach GitHub. Check your internet and try again.");

function login(msg = '') {
  const have = Box.secretFrom(location.hash) || ls.get(LK);
  page.innerHTML = `<div class="top"><div><h1>Studio</h1><p class="mute">Where you add things to his app.</p></div></div><form id="in" class="stack">${have ? '' : '<label>Your private link<input id="slink" autocomplete="off" autocapitalize="off" spellcheck="false"></label>'}<label>Passcode<input id="scode" type="password" inputmode="numeric" autocomplete="off" maxlength="4"></label><p role="alert" style="color:var(--rose)">${esc(msg)}</p><button class="btn wide">Open</button></form>`;
  $('#in').onsubmit = async e => {
    e.preventDefault();
    const s = have || Box.secretFrom($('#slink').value); if (!s) return login('That link looks incomplete.');
    try {
      const r = await fetch('data/content.bin', { cache: 'no-store' }); if (!r.ok) throw 0;
      const key = await Box.key(s, $('#scode').value), raw = await r.arrayBuffer();
      try { C = JSON.parse(td.decode(await Box.open(key, raw))); } catch { return login("That code or link isn't right."); }
      K = key; ls.set(LK, s);
    } catch { return login("Couldn't load. Check your internet and try again."); }
    const t = ls.get(TK);
    if (t) try { token = td.decode(await Box.open(K, un64(t))); return await connect(); } catch (e) { return ask(e.status ? why(e) : ''); }
    ask();
  };
}
async function connect() {
  const f = await gh('data/content.bin');      // the newest copy, straight from GitHub
  C = JSON.parse(td.decode(await Box.open(K, un64(f.content)))); sha = f.sha;
  for (const k of ['messages', 'duaas', 'photos', 'occ']) C[k] ||= [];
  C.letter ||= {};
  draw();
  for (const p of C.photos) if (!files[p.id]) try { const r = await fetch('data/' + p.id + '.bin'); files[p.id] = { sent: true, url: URL.createObjectURL(new Blob([await Box.open(K, await r.arrayBuffer())], { type: 'image/jpeg' })) }; const im = document.querySelector(`img[data-id="${p.id}"]`); if (im) im.src = files[p.id].url; } catch { /* still publishing */ }
}
function ask(msg = '') {
  page.innerHTML = `<div class="top"><div><h1>One-time setup</h1><p class="mute">This key lets only you change the app.</p></div></div><ol><li>Open <a class="link" target="_blank" rel="noopener" href="https://github.com/settings/personal-access-tokens/new?name=${encodeURIComponent(REPO)}&contents=write&expires_in=366">GitHub's new key page</a>. The name and one-year limit are filled in for you.</li><li>Under Repository access, choose <b>Only select repositories</b>, then <b>${esc(REPO)}</b>.</li><li>Under Permissions, check that <b>Contents</b> says <b>Read and write</b>.</li><li>Click <b>Generate token</b>, copy the key, and paste it here.</li></ol><form id="tk" class="stack" style="margin-top:20px"><label>GitHub key<input id="gkey" type="password" autocomplete="off"></label><p role="alert" style="color:var(--rose)">${esc(msg)}</p><button class="btn wide">Connect</button></form><p class="mute small" style="margin-top:16px">It is stored only on this device, locked with your passcode. Never send it to anyone.</p>`;
  $('#tk').onsubmit = async e => { e.preventDefault(); token = $('#gkey').value.trim(); if (!token) return; try { await connect(); ls.set(TK, b64(await Box.seal(K, te.encode(token)))); } catch (x) { ask(why(x)); } };
}
const area = (k, i, f, l, v, ar) => `<label>${l}<textarea data-k="${k}" data-i="${i}" data-f="${f}" dir="${ar ? 'rtl' : 'auto'}" ${ar ? 'lang="ar" style="font:20px/1.9 var(--ar)"' : ''}>${esc(v)}</textarea></label>`;
const opt = (l, v) => l.map(([k, t]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('');
const POS = [['', 'Middle'], ['0% 50%', 'Left side'], ['100% 50%', 'Right side'], ['50% 0%', 'Top'], ['50% 100%', 'Bottom']];
const del = (k, i) => `<button class="link" data-del="${k}" data-i="${i}" style="color:var(--rose)">Remove</button>`;
function draw() {
  $('#bar').hidden = false; mark();
  page.innerHTML = `<div class="top"><div><h1>Studio</h1><p class="mute">Change anything, then send it to the app.</p></div></div>
  <section style="margin-top:0"><div class="between"><h2>Messages</h2><button class="link" data-add="messages">Add a message</button></div>${C.messages.map((m, i) => [m, i]).reverse().map(([m, i]) => `<div class="card"><label>When is it for?<select data-k="messages" data-i="${i}" data-f="occ"><option value="">Any day</option>${C.occ.map(o => `<option value="${esc(o.id)}" ${o.id === m.occ ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select></label>${area('messages', i, 'text', 'Message', m.text)}${del('messages', i)}</div>`).join('') || '<p class="empty">No messages yet.</p>'}</section>
  <section><div class="between"><h2>Occasions</h2><button class="link" data-add="occ">Add an occasion</button></div><p class="mute small">The first-time, win and late-night ones also appear by themselves at the right moment.</p><div class="card">${C.occ.map((o, i) => `<div class="row"><input class="grow" aria-label="Occasion name" data-k="occ" data-i="${i}" data-f="name" dir="auto" value="${esc(o.name)}">${del('occ', i)}</div>`).join('')}</div></section>
  <section><div class="between"><h2>Photos</h2><button class="link" data-pick="photo">Add photos</button></div><input type="file" id="photo" accept="image/*" multiple hidden><div class="grid">${C.photos.map((p, i) => `<div><img data-id="${p.id}" src="${files[p.id]?.url || 'icon.png'}" alt="Photo ${i + 1}"><label style="margin-top:8px">Caption<input data-k="photos" data-i="${i}" data-f="cap" dir="auto" value="${esc(p.cap)}"></label><label style="margin-top:8px">Also show it on<select data-k="photos" data-i="${i}" data-f="spot">${opt([['', 'Only the gallery'], ['front', 'Today page'], ['letter', 'Your letter'], ['work', 'Work page'], ['calendar', 'Calendar page'], ['gym', 'Gym page'], ...C.occ.map(o => [o.id, o.name])], p.spot || '')}</select></label><label style="margin-top:8px">If it gets cropped, keep the<select data-k="photos" data-i="${i}" data-f="pos">${opt([...(p.pos && !POS.some(x => x[0] === p.pos) ? [[p.pos, 'Spot already chosen']] : []), ...POS], p.pos || '')}</select></label>${del('photos', i)}</div>`).join('')}</div>${C.photos.length ? '' : '<p class="empty">No photos yet.</p>'}</section>
  <section><div class="between"><h2>Duaas</h2><button class="link" data-add="duaas">Add a duaa</button></div>${C.duaas.map((d, i) => [d, i]).reverse().map(([d, i]) => `<div class="card">${area('duaas', i, 'ar', 'Arabic', d.ar, 1)}${area('duaas', i, 'en', 'English or a note, if you like', d.en)}${del('duaas', i)}</div>`).join('') || '<p class="empty">No duaas yet.</p>'}</section>
  <section><h2>Letter for when he's overwhelmed</h2><div class="card"><label>Title, if you want one<input data-l="title" dir="auto" value="${esc(C.letter.title)}"></label><label>Letter<textarea data-l="text" dir="auto" style="min-height:260px">${esc(C.letter.text)}</textarea></label><div><b style="font-weight:400">${C.letter.voice ? 'A voice note is attached.' : 'No voice note yet.'}</b><br><button class="link" data-pick="voice">${C.letter.voice ? 'Replace it' : 'Add a voice note'}</button>${C.letter.voice ? ' <button class="link" id="novoice" style="color:var(--rose);margin-left:16px">Remove it</button>' : ''}</div><input type="file" id="voice" accept="audio/*,.m4a,.mp3" hidden></div></section>
  <section><h2>Details</h2><div class="card"><label>What the app calls him<input data-c="name" dir="auto" value="${esc(C.name)}"></label><label>Your name<input data-c="from" dir="auto" value="${esc(C.from)}"></label><label>Your number for the call buttons<input data-c="phone" type="tel" autocomplete="tel" placeholder="With country code, starting with +" value="${esc(C.phone)}"></label><p class="mute small">The buttons stay hidden until you add a number. They show under the lonely, reassurance, proud, win and late-night messages, and your letter.</p><label>Graduation date<input data-c="grad" type="date" value="${esc(C.grad)}"></label></div></section>`;
}
const mark = m => { $('#state').textContent = m || (dirty ? 'Not sent yet' : 'Everything is in the app'); $('#publish').disabled = !dirty || busy; };
const touch = () => { dirty = true; mark(); };
page.addEventListener('input', e => { const d = e.target.dataset, v = e.target.value; if (d.k) { C[d.k][d.i][d.f] = v; delete C[d.k][d.i].ph; if (d.f === 'spot' && v) C.photos.forEach((p, i) => { if (i !== +d.i && p.spot === v) { p.spot = ''; page.querySelector(`[data-f=spot][data-i="${i}"]`).value = ''; } }); } else if (d.l) C.letter[d.l] = v; else if (d.c) C[d.c] = v; else return; touch(); });
page.addEventListener('click', e => {
  const b = e.target.closest('button'), d = b?.dataset; if (!b || busy) return;
  if (d.add) { C[d.add].push(d.add === 'duaas' ? { id: id(), ar: '', en: '' } : d.add === 'occ' ? { id: id(), name: '' } : { id: id(), text: '', occ: '' }); touch(); draw(); [...document.querySelectorAll(d.add === 'occ' ? '[data-k=occ]' : `textarea[data-k="${d.add}"]`)].at(d.add === 'occ' ? -1 : 0).focus(); }
  if (d.del) { const [x] = C[d.del].splice(d.i, 1); if (d.del === 'photos') { if (files[x.id]?.sent) gone.push(x.id); delete files[x.id]; } touch(); draw(); }
  if (d.pick) $('#' + d.pick).click();
  if (b.id === 'novoice') { drop(); touch(); draw(); }
});
const drop = () => { const v = C.letter.voice; if (v) { if (!files[v.id] || files[v.id].sent) gone.push(v.id); delete files[v.id]; delete C.letter.voice; } };
page.addEventListener('change', async e => {
  const el = e.target; if (el.type !== 'file' || !el.files.length) return;
  if (el.id === 'voice') { const f = el.files[0]; if (f.size > 15e6) return mark('That recording is over 15 MB. Try a shorter one.'); drop(); const v = { id: id(), type: f.type || 'audio/mp4' }; files[v.id] = { blob: f }; C.letter.voice = v; touch(); return draw(); }
  let bad = 0;
  for (const f of el.files) try { const { blob, w, h } = await shrink(f), p = { id: id(), cap: '', w, h }; files[p.id] = { blob, url: URL.createObjectURL(blob) }; C.photos.push(p); } catch { bad++; }
  touch(); draw(); if (bad) mark(`${bad} ${bad === 1 ? "photo couldn't" : "photos couldn't"} be read. Try a JPEG or a screenshot of it.`);
});
// redrawing also strips the location and other hidden details from photos
async function shrink(f) {
  const im = new Image(), u = URL.createObjectURL(f); im.src = u; await im.decode();
  const s = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
  return new Promise((ok, no) => c.toBlob(b => b ? ok({ blob: b, w: c.width, h: c.height }) : no(), 'image/jpeg', .85));
}
const put = (path, bytes, s) => gh(path, { method: 'PUT', body: JSON.stringify({ message: 'Update', content: b64(bytes), ...(s ? { sha: s } : {}) }) });
$('#publish').onclick = async () => {
  if (busy) return;
  C.messages = C.messages.filter(m => m.text.trim()); C.occ = C.occ.filter(o => o.name.trim()); C.duaas = C.duaas.filter(d => (d.ar || d.en || '').trim());
  if (C.phone && !/^\+\d{7,15}$/.test(C.phone.replace(/[\s().-]/g, ''))) return mark('Check your number. It should start with + and the country code.');
  busy = true; page.inert = true;
  try {
    if ((await gh('data/content.bin')).sha !== sha) throw { status: 409 };
    const need = [...C.photos, C.letter.voice].filter(p => p && files[p.id]?.blob && !files[p.id].sent);
    for (const [i, p] of need.entries()) { mark(`Sending file ${i + 1} of ${need.length}`); await put(`data/${p.id}.bin`, await Box.seal(K, new Uint8Array(await files[p.id].blob.arrayBuffer()))); files[p.id].sent = true; }
    mark('Finishing');
    sha = (await put('data/content.bin', await Box.seal(K, te.encode(JSON.stringify(C))), sha)).content.sha;
    for (const g of gone.splice(0)) try { const f = await gh(`data/${g}.bin`); await gh(`data/${g}.bin`, { method: 'DELETE', body: JSON.stringify({ message: 'Update', sha: f.sha }) }); } catch { /* unused file, harmless */ }
    dirty = false; busy = false; draw(); mark('Sent. It shows in the app in a minute or two.');
  } catch (e) { busy = false; mark(); $('#state').textContent = why(e); }
  page.inert = false;
};
addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });
login();
