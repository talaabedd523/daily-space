'use strict';
/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// each line gets its own direction, so Arabic and English lines can be mixed
const lines = t => String(t ?? '').split('\n').map(l => `<span class="ln" dir="auto">${esc(l.trim()) || '&nbsp;'}</span>`).join('');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => iso(new Date());
const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
const apart = (a, b) => Math.round((day(b) - day(a)) / 864e5);
const fmt = (d, o) => d.toLocaleDateString('en-GB', o);
const clock = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`; };
const near = s => { const n = apart(today(), s); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : n > 1 && n < 7 ? fmt(day(s), { weekday: 'long' }) : fmt(day(s), { weekday: 'short', day: 'numeric', month: 'short' }); };
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TYPES = { task: 'To do', deadline: 'Deadline', meeting: 'Meeting' };
const COLORS = [['#a98bff', 'Violet'], ['#f0527a', 'Rose'], ['#f0ad4e', 'Amber'], ['#4fc3ae', 'Teal'], ['#6fb0ff', 'Blue'], ['#d9d0dc', 'Silver'], ['#e07be0', 'Orchid'], ['#a5cf5b', 'Lime']];
const color = c => /^#[0-9a-f]{6}$/i.test(c) ? c : COLORS[0][0];
const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const ICON = {
  today: svg('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>'),
  work: svg('<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12h18"/>'),
  calendar: svg('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  gym: svg('<path d="M7 7v10M17 7v10M4 9.5v5M20 9.5v5M7 12h10"/>'),
  us: svg('<path d="M12 20S4 15 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3C20 15 12 20 12 20Z"/>'),
  gear: svg('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
  pen: svg('<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>'), back: svg('<path d="m15 5-7 7 7 7"/>'), next: svg('<path d="m9 5 7 7-7 7"/>'), close: svg('<path d="m6 6 12 12M18 6 6 18"/>')
};
// Stand-in picture until a real photo is added: two lit windows under one sky.
const scene = n => {
  const p = [['#1a0f33', '#6e1433'], ['#2b1a55', '#a43a5e'], ['#100a1e', '#3a2766'], ['#3d0c1e', '#8d5ad6']][n % 4], id = 'g' + n + uid();
  return `<svg viewBox="0 0 400 460" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Photo placeholder"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${p[0]}"/><stop offset="1" stop-color="${p[1]}"/></linearGradient></defs><path fill="url(#${id})" d="M0 0h400v460H0z"/><circle cx="${280 - n * 40}" cy="112" r="40" fill="#f6dfe6"/><g fill="#fff" opacity=".75"><circle cx="60" cy="70" r="1.8"/><circle cx="130" cy="130" r="1.5"/><circle cx="350" cy="60" r="1.8"/><circle cx="200" cy="50" r="1.3"/><circle cx="330" cy="190" r="1.5"/><circle cx="90" cy="200" r="1.3"/></g><path d="M0 300q90-70 200-20t200-20v200H0z" fill="#1c1028"/><path d="M50 250h90v210H50zM262 226h96v234h-96z" fill="#0f0916"/><path d="M50 250h20v210H50zM262 226h20v234h-20z" fill="#241533"/><g fill="#ffc98f"><path d="M88 276h28v34H88zM304 254h28v34h-28z"/></g><path d="M102 276v34M88 293h28M318 254v34M304 271h28" stroke="#0f0916" stroke-width="3"/><path d="M0 390q200-50 400 0v70H0z" fill="#0b080c"/></svg>`;
};

/* ---------- his data: stays on this phone ---------- */
const PRE = window.PREVIEW || null, KEY = PRE ? 'space.preview' : 'space.data', LINK = PRE ? 'space.pk' : 'space.key';
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } }, del(k) { try { localStorage.removeItem(k); } catch { /* no storage */ } } };
const fresh = () => ({ v: 1, biz: null, items: [], thoughts: [], water: {}, goal: 4, gym: { unit: 'kg', time: '18:00', days: [] }, logs: [], live: null, cal: {}, seen: null, times: ['10:00', '13:00', '16:00', '19:00', '21:30'] });
let S = fresh();
try { const o = JSON.parse(store.get(KEY)); if (o && o.v === 1) S = { ...S, ...o }; } catch { /* first visit */ }
// to-dos carry no date; anything dated is a deadline or a meeting, and thoughts belong to no business
for (const i of S.items) if (i.type === 'task' && i.date) i.type = 'deadline';
for (const t of S.thoughts) t.biz = '';
let warned = false;
const save = () => { if (!store.set(KEY, JSON.stringify(S)) && !warned) { warned = true; toast("This phone isn't letting the app save. Turn off Private Browsing."); } };

let C = null, K = null, PH = [];          // the shared content, the key, photo URLs
let V = { tab: 'today', biz: null, month: today().slice(0, 7), date: today(), hide: null, us: 'msg' };
const biz = id => (S.biz || []).find(b => b.id === id);
const colorOf = id => color(biz(id)?.color);

/* ---------- unlock ---------- */
const load = async f => {
  if (PRE) return Uint8Array.from(atob(PRE.files[f]), c => c.charCodeAt(0));
  const r = await fetch('data/' + f); if (!r.ok) throw Object.assign(Error('fetch'), { net: true });
  return r.arrayBuffer();
};
const secret = () => PRE ? PRE.k : Box.secretFrom(location.hash) || store.get(LINK) || '';
let pin = '', lockMsg = '', busy = false;
function lock() {
  const el = $('#lock'); el.hidden = false; $('#app').hidden = true;
  if (!secret()) {
    el.innerHTML = `<h1>Almost there</h1><form data-f="link" class="stack"><label>Paste your private link here, once.<input id="plink" autocomplete="off" autocapitalize="off" spellcheck="false"></label><button class="btn wide">Continue</button><p role="alert">${esc(lockMsg)}</p></form>`;
    return;
  }
  el.innerHTML = `<h1>Welcome back</h1><div class="pins" aria-label="${pin.length} of 4 digits entered">${[0, 1, 2, 3].map(i => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join('')}</div><p role="alert">${esc(lockMsg || (busy ? 'Opening' : 'Enter your passcode'))}</p><div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-a="pin" data-v="${n}">${n}</button>`).join('')}<span></span><button data-a="pin" data-v="0">0</button><button class="x" data-a="unpin">Delete</button></div>`;
}
async function press(n) {
  if (busy || pin.length > 3) return;
  lockMsg = ''; pin += n;
  if (pin.length < 4) return lock();
  busy = true; lock();
  try {
    const raw = await load('content.bin');
    const key = await Box.key(secret(), pin);
    let text; try { text = new TextDecoder().decode(await Box.open(key, raw)); } catch { throw Error('code'); }
    K = key; C = JSON.parse(text); store.set(LINK, secret()); open();
  } catch (e) { lockMsg = e.message === 'code' ? "That code isn't right. Try again." : "Couldn't load. Check your internet and try again."; }
  busy = false; pin = '';
  if (!C) lock();
}
function open() {
  if (!S.biz) S.biz = (C.biz || []).map(b => ({ id: uid(), name: b.name, sub: b.sub || '', color: color(b.color) }));
  if (!S.seen) S.seen = [...ids()];
  save();
  document.title = C.app; $('meta[name=apple-mobile-web-app-title]')?.setAttribute('content', C.app);
  $('#lock').hidden = true; $('#lock').innerHTML = ''; $('#app').hidden = false;
  try { navigator.storage?.persist?.().catch(() => {}); } catch { /* optional */ }
  render(); photos();
  if (!S.met) { S.met = 1; save(); const l = forOcc('first'); if (l.length) msgSheet(C.occ.find(o => o.id === 'first').name, l); }
}
async function photos() {
  const list = C.photos || [], old = PH;
  PH = list.map(p => ({ ...p, url: old.find(o => o.id === p.id)?.url || '' }));
  await Promise.all(PH.map(async p => { if (!p.url) try { p.url = URL.createObjectURL(new Blob([await Box.open(K, await load(p.id + '.bin'))], { type: 'image/jpeg' })); } catch { /* shown as placeholder */ } }));
  if (PH.length) render();
}
// new words and photos, whenever the app comes back to the app
async function refresh() {
  if (!K || PRE) return;
  try { const n = JSON.parse(new TextDecoder().decode(await Box.open(K, await load('content.bin')))); if (JSON.stringify(n) !== JSON.stringify(C)) { C = n; if (!$('dialog[open]') && !typing()) render(); photos(); } } catch { /* offline: keep what we have */ }
}
const typing = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
const ids = () => ['messages', 'duaas', 'photos'].flatMap(k => (C[k] || []).map(x => x.id));
const isNew = id => !S.seen.includes(id);
const img = (p, cls = '') => `<img class="${cls}" src="${p.url}" alt="${esc(p.cap || 'A photo of us')}"${/^\d{1,3}% \d{1,3}%$/.test(p.pos) ? ` style="object-position:${p.pos}"` : ''}>`;
const at = spot => PH.find(p => p.spot === spot && p.url);
// a chosen photo for this spot, any photo otherwise, and the drawing only while there are none
const pic = (n, cls = '', spot = '') => { const l = PH.filter(p => p.url), p = at(spot) || l[n % l.length]; return p ? img(p, cls) : noPics() ? (cls ? `<div class="${cls}">${scene(n)}</div>` : scene(n)) : cls ? `<div class="${cls} wait"></div>` : ''; };
const spotPic = spot => { const p = at(spot); return p ? img(p, 'spot') : ''; };
const noPics = () => !(C.photos || []).length;

/* ---------- messages by occasion ---------- */
// first, win and night also appear by themselves; the Today card uses only messages that fit any day
const forOcc = o => (C.messages || []).filter(m => m.occ === o), known = m => (C.occ || []).some(o => o.id === m.occ);
const anyDay = () => (C.messages || []).filter(m => !known(m) || m.occ === 'proud' || m.occ === 'future');
const isLate = () => { if (V.late) return true; const h = new Date().getHours(); return h >= 23 || h < 5; };
const turn = l => l.length ? l[nth() % l.length] : null;
const msgCard = m => `<div class="msg${isNew(m.id) || V.fresh?.includes(m.id) ? ' new' : ''}${m.ph ? ' ph' : ''}">${lines(m.text)}</div>`;
const msgSheet = (title, l, extra = '', spot = '') => sheet(`<div class="stack"><div class="between"><h2 dir="auto">${esc(title)}</h2><button class="icon" data-a="shut" aria-label="Close">${ICON.close}</button></div>${spotPic(spot)}<div>${l.map(msgCard).join('')}</div>${extra}</div>`);
const phone = () => { const n = String(C.phone || '').replace(/[^\d+]/g, ''); return /^\+?\d{7,15}$/.test(n) ? n : ''; };
// hidden until a number is set; the preview shows it so its owner can see where it goes
const callBtn = (style = '', help = '', verb = 'Call') => { const n = phone(), t = `${verb} ${esc(C.from)}${help}`; return n ? `<a class="btn wide" style="${style}" href="tel:${n}">${t}</a>` : PRE ? `<button class="btn wide" style="${style}" data-a="nocall">${t}</button>` : ''; };
const tellBtns = () => callBtn('', '', 'Tell');
const winNote = () => { const m = turn(forOcc('win')); return m ? spotPic('win') + msgCard(m) + tellBtns() : ''; };

/* ---------- pieces ---------- */
const nth = () => Math.floor(day(today()) / 864e5 + .5);
const sortKey = i => (i.date || '9999') + (i.time || '99');
const openItems = () => S.items.filter(i => !i.done).sort((a, b) => sortKey(a) < sortKey(b) ? -1 : 1);
const itemRow = (i, noBiz) => {
  const late = !i.done && i.date && (i.date < today() || (i.date === today() && i.time && i.time < new Date().toTimeString().slice(0, 5)));
  return `<li class="item ${i.done ? 'done' : ''}" style="--c:${colorOf(i.biz)}"><button class="tick" data-a="tick" data-id="${i.id}" aria-label="${i.done ? 'Mark not done' : 'Mark done'}: ${esc(i.title)}"><i></i></button><button class="open" data-a="edit" data-id="${i.id}"><b dir="auto">${esc(i.title)}</b><span class="meta">${noBiz || !biz(i.biz) ? '' : `<span class="dot"></span><span>${esc(biz(i.biz).name)}</span>`}${noBiz && i.type === 'task' ? '' : `<span>${TYPES[i.type]}</span>`}${i.date ? `<span class="${late ? 'late' : ''}">${near(i.date)}${i.time ? ', ' + clock(i.time) : ''}</span>` : ''}</span></button><button class="icon pen" data-a="edit" data-id="${i.id}" aria-label="Edit ${esc(i.title)}">${ICON.pen}</button></li>`;
};
const head = (t, ar, n, spot) => `<header class="top"><div><h1>${t}</h1><p class="ar" lang="ar">${ar}</p></div>${pic(n, 'pic', spot)}</header>`;
const left = d => { const n = apart(today(), d); return n > 0 ? `<b>${n} ${n === 1 ? 'day' : 'days'}</b> to graduation` : n === 0 ? '<b>Graduation day, mabrook!</b>' : '<b>Graduated, alhamdulillah</b>'; };

const PAGES = {
  today() {
    const h = (new Date().getHours() + 19) % 24 + 5, // before 5 AM still counts as the evening
      t = today(), w = S.water[t] || 0, goal = S.goal, full = Math.min(w, goal);
    const next = openItems().filter(i => i.date && i.date <= plus(t, 7)).slice(0, 4), some = [...next, ...openItems().filter(i => i.type === 'task')].slice(0, 4);
    const g = S.gym.days.find(d => d.wd === new Date().getDay()), m = isLate() && turn(forOcc('night')) || turn(anyDay());
    return `<div class="hero">${pic(nth(), '', 'front')}${noPics() ? '<span class="tag">Your photo goes here</span>' : ''}<button class="icon" data-a="settings" aria-label="Reminders and settings">${ICON.gear}</button><div class="say"><p class="ar" lang="ar" dir="rtl" style="text-align:left">${h < 12 ? 'صباح الخير' : 'مساء الخير'}</p><h1>${h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}, ${esc(C.name)}</h1>${C.grad ? `<p class="grad">${left(C.grad)}</p>` : ''}</div></div>
    ${m ? `<button class="note" ${known(m) ? `data-a="occ" data-id="${esc(m.occ)}"` : 'data-a="us" data-v="msg"'}><p class="${m.text.length > 280 ? 'long' : ''}">${lines(m.text)}</p><span>From ${esc(C.from)}${m.text.length > 280 ? '. Tap to read it all' : ''}</span></button>` : ''}
    <section><div class="between"><h2>Water</h2><div class="row"><button class="link" data-a="unwater" ${w ? '' : 'hidden'}>Undo</button><button class="link" data-a="goal">Edit goal</button></div></div><div class="water"><div class="bots">${Array.from({ length: goal }, (_, i) => `<button data-a="${i < full ? 'unwater' : 'water'}" aria-label="Bottle ${i + 1}, ${i < full ? 'finished. Tap to undo' : 'not finished yet. Tap when done'}">${bottle(i < full)}</button>`).join('')}</div><div><p class="big">${w * .5} L</p><p class="mute small">${w >= goal ? 'Goal reached, alhamdulillah' : `of ${goal * .5} L today`}</p></div></div><button class="btn soft wide" style="margin-top:14px" data-a="water">I finished a 500 ml bottle</button></section>
    <section><div class="between"><h2>Coming up</h2><button class="link" data-a="go" data-v="calendar">Calendar</button></div>${some.length ? `<ul>${some.map(i => itemRow(i)).join('')}</ul>` : `<p class="empty">Nothing waiting for you. Tap + to add a to-do, deadline or meeting.</p>`}</section>
    ${g ? `<section><div class="between"><div><h2>${esc(g.name)}</h2><p class="mute small">Gym today at ${clock(S.gym.time)}, ${g.ex.length} ${g.ex.length === 1 ? 'exercise' : 'exercises'}</p></div><button class="btn soft" data-a="${S.live ? 'resume' : 'start'}" data-id="${g.id}">${S.live ? 'Resume' : 'Start'}</button></div></section>` : ''}
    <button class="over" data-a="letter"><div><b>I'm overwhelmed</b><span>Open this when it all feels like too much</span></div>${ICON.next.replace('<svg', '<svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"')}</button>`;
  },
  work() {
    if (V.biz && biz(V.biz)) return one(biz(V.biz));
        return `${head('Work', 'الأعمال', 2, 'work')}<div class="biz">${S.biz.map(b => { const o = openItems().filter(i => i.biz === b.id), n = o.find(i => i.date), k = o.filter(i => !i.date).length; return `<button style="--c:${color(b.color)}" data-a="biz" data-id="${b.id}"><div><b dir="auto">${esc(b.name)}</b>${b.sub ? `<span>${esc(b.sub)}</span>` : ''}</div><span>${[k && `${k} to do`, n && `next: ${near(n.date).replace(/^(To|Ye)/, x => x.toLowerCase())}`].filter(Boolean).join(', ').replace(/^n/, 'N') || 'All clear'}</span></button>`; }).join('')}<button class="new" data-a="newbiz">Add a business</button></div>
    <section><h2>Get it out of your head</h2><p class="mute small" style="margin:4px 0 12px">Drop any thought here. Sort it later, or never.</p>${jot}${thoughts(S.thoughts)}</section>`;
  },
  calendar() {
    const [y, m] = V.month.split('-').map(Number), first = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate(), lead = (first.getDay() + 6) % 7;
    const show = S.items.filter(i => i.date && (!V.hide || i.biz === V.hide)), on = d => show.filter(i => i.date === d).sort((a, b) => sortKey(a) < sortKey(b) ? -1 : 1);
    const list = on(V.date), wait = pending();
    return `${head('Calendar', 'التقويم', 7, 'calendar')}<div class="chips"><button class="chip" data-a="filter" data-id="" aria-pressed="${!V.hide}">All</button>${S.biz.map(b => `<button class="chip" style="--c:${color(b.color)}" data-a="filter" data-id="${b.id}" aria-pressed="${V.hide === b.id}"><span class="dot"></span>${esc(b.name)}</button>`).join('')}</div>
    <div class="between" style="margin-top:16px"><button class="icon" data-a="month" data-v="-1" aria-label="Previous month">${ICON.back}</button><button data-a="thisday"><h2>${fmt(first, { month: 'long', year: 'numeric' })}</h2></button><button class="icon" data-a="month" data-v="1" aria-label="Next month">${ICON.next}</button></div>
    <div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<span>${d}</span>`).join('')}${'<i></i>'.repeat(lead)}${Array.from({ length: n }, (_, k) => { const d = `${V.month}-${pad(k + 1)}`, l = on(d), cs = [...new Set(l.filter(i => !i.done).map(i => colorOf(i.biz)))].slice(0, 5); return `<button data-a="date" data-v="${d}" class="${d === today() ? 'today' : ''}" aria-pressed="${d === V.date}" aria-label="${fmt(day(d), { day: 'numeric', month: 'long' })}, ${l.length} ${l.length === 1 ? 'item' : 'items'}">${k + 1}<i>${cs.map(c => `<span class="dot" style="--c:${c};padding:0"></span>`).join('')}</i></button>`; }).join('')}</div>
    <section><h2>${fmt(day(V.date), { weekday: 'long', day: 'numeric', month: 'long' })}</h2>${C.grad === V.date ? '<p class="empty" style="color:var(--rose)">Graduation day</p>' : ''}${list.length ? `<ul>${list.map(i => itemRow(i)).join('')}</ul>` : '<p class="empty">Nothing on this day.</p>'}</section>
    ${wait.length ? `<div class="push"><h3>${wait.length} ${wait.length === 1 ? "date isn't" : "dates aren't"} in your Apple Calendar yet</h3><p class="small">Add ${wait.length === 1 ? 'it' : 'them'} and your iPhone will remind you.</p><button class="btn" data-a="ics" data-v="items">Add to Apple Calendar</button></div>` : ''}`;
  },
  gym() {
    if (S.live) return live();
    const G = S.gym;
    if (!G.days.length) return `${head('Gym', 'الجيم', 6, 'gym')}<p>How many days a week do you want to train?</p><div class="chips wrap" style="margin-top:16px">${[1, 2, 3, 4, 5, 6, 7].map(n => `<button class="chip" style="min-width:56px;justify-content:center" data-a="days" data-v="${n}">${n}</button>`).join('')}</div><p class="mute small" style="margin-top:16px">You can rename the days, move them and add your exercises next.</p>`;
    const names = [...new Map(S.logs.map(l => [l.ex.toLowerCase(), l.ex])).values()].map(n => [n, best(n)]).filter(x => x[1]);
    return `${head('Gym', 'الجيم', 6, 'gym')}<div class="between"><p class="mute">${G.days.length} ${G.days.length === 1 ? 'day' : 'days'} a week</p><div class="seg" role="group" aria-label="Weight unit">${['kg', 'lb'].map(u => `<button style="min-width:52px" data-a="unit" data-v="${u}" aria-pressed="${G.unit === u}">${u}</button>`).join('')}</div></div>
    ${G.days.map(d => `<div class="day"><div class="between"><div><h2 dir="auto">${esc(d.name)}</h2><span class="mute small">${DAYS[d.wd]}</span></div>${d.ex.length ? `<button class="btn ${d.wd === new Date().getDay() ? '' : 'soft'}" data-a="start" data-id="${d.id}">Start</button>` : ''}</div><div style="margin-top:10px">${d.ex.map(e => { const b = best(e.name); return `<button class="ex" data-a="exedit" data-id="${d.id}" data-e="${e.id}" aria-label="Edit ${esc(e.name)}"><span><span dir="auto">${esc(e.name)}</span>${b ? ` <span class="pr">PR ${kg(b.w)}</span>` : ''}<br><span class="mute small">${e.sets} sets of ${e.reps}${e.w ? ', ' + kg(e.w) : ''}</span></span><span class="icon pen">${ICON.pen}</span></button>`; }).join('')}</div><div class="acts"><button class="btn soft" data-a="exnew" data-id="${d.id}">Add exercise</button><button class="btn soft" data-a="dayedit" data-id="${d.id}">Edit day</button><button class="btn soft red" data-a="dayask" data-id="${d.id}">Remove</button></div></div>`).join('')}
    ${G.days.length < 7 ? '<button class="btn soft wide" style="margin-top:12px" data-a="dayadd">Add another day</button>' : ''}
    ${names.length ? `<section><h2>Personal records</h2><ul>${names.map(([n, b]) => `<li class="item"><button class="open between" data-a="history" data-v="${esc(n)}"><span><b dir="auto">${esc(n)}</b><span class="mute small">${near(b.date)}</span></span><span class="big" style="font-size:22px">${kg(b.w)}</span></button></li>`).join('')}</ul></section>` : '<p class="empty">Your PRs appear here by themselves after your first workout.</p>'}`;
  },
  us() {
    const ms = (C.messages || []).filter(m => !known(m)).reverse(), oc = (C.occ || []).filter(o => forOcc(o.id).length), ds = [...(C.duaas || [])].reverse(), n = id => isNew(id) || V.fresh?.includes(id) ? ' new' : '';
    return `<header class="top"><div><h1>${esc(C.app)}</h1><p class="ar" lang="ar">${esc(C.appAr)}</p></div></header>
    <div class="reel" tabindex="0" role="group" aria-label="Photos of us">${PH.length ? PH.map((p, i) => `<figure><button data-a="photo" data-i="${i}" style="aspect-ratio:${+p.w || 4}/${+p.h || 3}" aria-label="Open photo ${i + 1} of ${PH.length}${p.cap ? ': ' + esc(p.cap) : ''}">${p.url ? `<img src="${p.url}" alt="">` : ''}</button>${p.cap ? `<figcaption dir="auto">${esc(p.cap)}</figcaption>` : ''}</figure>`).join('') : [0, 1, 2].map(i => `<figure>${scene(i)}<figcaption>Your photo ${i + 1} goes here</figcaption></figure>`).join('')}</div>
    <button class="over" data-a="letter"><div><b>I'm overwhelmed</b><span>A letter from ${esc(C.from)}</span></div>${ICON.next.replace('<svg', '<svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"')}</button>
    <section><div class="seg" role="group" aria-label="Show"><button data-a="us" data-v="msg" aria-pressed="${V.us === 'msg'}">Messages</button><button data-a="us" data-v="dua" aria-pressed="${V.us === 'dua'}">Duaas</button></div>
    ${V.us === 'msg' ? (oc.length ? `<ul class="occ">${oc.map(o => `<li><button data-a="occ" data-id="${esc(o.id)}"><b dir="auto">${esc(o.name)}</b>${forOcc(o.id).some(m => n(m.id)) ? '<span class="pr">New</span>' : ICON.next}</button></li>`).join('')}</ul>` : '') + ms.map(msgCard).join('') || '<p class="empty">Messages will appear here.</p>' : ds.map(d => `<div class="duaa${n(d.id)}${d.ph ? ' ph' : ''}">${d.ar ? `<p class="a" lang="ar" dir="rtl">${esc(d.ar)}</p>` : ''}${d.en ? `<p class="e" dir="auto">${esc(d.en)}</p>` : ''}</div>`).join('') || '<p class="empty">Duaas will appear here.</p>'}</section>`;
  }
};
const bottle = f => `<svg viewBox="0 0 34 84" aria-hidden="true"><defs><clipPath id="bt"><path d="M12 12h10v7q8 4 8 12v43q0 8-7 8H11q-7 0-7-8V31q0-8 8-12z"/></clipPath></defs><rect x="10" y="2" width="14" height="8" rx="2.5" fill="${f ? '#b49aff' : '#4a3a50'}"/><g clip-path="url(#bt)"><path fill="#231927" d="M0 10h34v74H0z"/><g class="f" style="transform:scaleY(${f ? 1 : 0})"><path fill="#7d5fe0" d="M0 26q8-5 17 0t17 0v58H0z"/><path fill="#a98bff" d="M0 26q8-5 17 0t17 0v4q-8 5-17 0T0 30z"/></g><path fill="#fff" opacity=".13" d="M8 30h5v44H8z"/></g></svg>`;
const jot = `<form class="jot" data-f="jot"><input id="jot" aria-label="A thought" placeholder="What's on your mind?" dir="auto" autocomplete="off"><button class="btn">Keep</button></form>`;
const thoughts = l => `<ul>${[...l].reverse().map(t => `<li class="thought"><p dir="auto">${esc(t.text)}</p><div class="meta"><span>${near(t.at)}</span><button class="link small" data-a="totask" data-id="${t.id}">Make it a to-do</button><button class="link small" data-a="thedit" data-id="${t.id}">Edit</button><button class="link small" data-a="thdel" data-id="${t.id}" style="color:var(--mute)">Delete</button></div></li>`).join('')}</ul>`;
function one(b) {
  const all = S.items.filter(i => i.biz === b.id), part = todo => {
    const l = all.filter(i => (i.type === 'task') === todo), d = l.filter(i => i.done).sort((x, y) => (y.doneAt || 0) - (x.doneAt || 0)), o = l.filter(i => !i.done);
    if (!todo) o.sort((x, y) => sortKey(x) < sortKey(y) ? -1 : 1);
    return (o.length ? `<ul>${o.map(i => itemRow(i, 1)).join('')}</ul>` : `<p class="empty">${todo ? 'Nothing to do yet.' : 'No dates yet. Anything you add here also shows on your calendar.'}</p>`) + (d.length ? `<details><summary class="mute">Done (${d.length})</summary><ul>${d.slice(0, 50).map(i => itemRow(i, 1)).join('')}</ul></details>` : '');
  };
  return `<header class="top" style="--c:${color(b.color)}"><button class="icon" style="margin-left:-12px" data-a="biz" data-id="" aria-label="Back to all businesses">${ICON.back}</button><div><h1 dir="auto">${esc(b.name)}</h1>${b.sub ? `<p class="mute">${esc(b.sub)}</p>` : ''}</div><button class="link" data-a="bizedit" data-id="${b.id}">Edit</button></header>
  <section style="margin-top:8px"><h2 style="margin-bottom:12px">To Do List</h2><form class="jot" data-f="todo" data-id="${b.id}"><input id="todo" aria-label="New to-do" placeholder="Add a to-do" dir="auto" autocomplete="off" maxlength="200"><button class="btn">Add</button></form>${part(true)}</section>
  <section><div class="between"><h2>Deadlines/Meetings</h2></div><div class="two"><button class="btn soft" data-a="newdate" data-v="deadline">Add deadline</button><button class="btn soft" data-a="newdate" data-v="meeting">Add meeting</button></div>${part(false)}</section>`;
}

/* ---------- gym ---------- */
const LB = 2.2046226218, r1 = n => Math.round(n * 10) / 10;
const out = w => S.gym.unit === 'lb' ? r1(w * LB) : r1(w), into = v => { const n = parseFloat(String(v).replace(',', '.')); return n > 0 ? (S.gym.unit === 'lb' ? n / LB : n) : 0; };
const kg = w => `${out(w)} ${S.gym.unit}`;
const best = (name, before) => { let b = null; for (const l of S.logs) if (l.ex.toLowerCase() === name.toLowerCase() && l !== before) for (const s of l.sets) if (s.w > 0 && s.r > 0 && (!b || s.w > b.w + 1e-6 )) b = { w: s.w, r: s.r, date: l.date }; return b; };
const last = name => [...S.logs].reverse().find(l => l.ex.toLowerCase() === name.toLowerCase());
const SPREAD = { 1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6], 7: [1, 2, 3, 4, 5, 6, 0] };
function start(id) {
  const d = S.gym.days.find(x => x.id === id); if (!d) return;
  if (!d.ex.length) { V.tab = 'gym'; render(); return toast('Add an exercise to this day first.'); }
  S.live = { day: d.name, date: today(), ex: d.ex.map(e => { const p = last(e.name)?.sets || []; return { name: e.name, sets: Array.from({ length: e.sets }, (_, i) => ({ w: p[i]?.w ?? e.w ?? 0, r: p[i]?.r ?? e.reps, ok: false })) }; }) };
  V.tab = 'gym'; save(); render(); scrollTo(0, 0);
}
const live = () => `<header class="top"><div><h1>${esc(S.live.day)}</h1><p class="mute">Tick each set as you finish it.</p></div></header>${S.live.ex.map((e, x) => { const b = best(e.name); return `<div class="day"><div class="between"><h2 dir="auto">${esc(e.name)}</h2><span class="pr">${b ? 'PR ' + kg(b.w) : 'First time'}</span></div><div class="set mute small" style="margin-top:4px"><span></span><span style="text-align:center">${S.gym.unit}</span><span style="text-align:center">reps</span><span></span></div>${e.sets.map((s, i) => `<div class="set"><span class="mute">${i + 1}</span><input id="w${x}-${i}" data-live="w" data-x="${x}" data-i="${i}" inputmode="decimal" aria-label="Set ${i + 1} weight" value="${s.w ? out(s.w) : ''}" placeholder="0"><input id="r${x}-${i}" data-live="r" data-x="${x}" data-i="${i}" inputmode="numeric" aria-label="Set ${i + 1} reps" value="${s.r || ''}"><button class="ok" data-a="set" data-x="${x}" data-i="${i}" aria-pressed="${s.ok}" aria-label="Set ${i + 1} done">${s.ok ? '✓' : ''}</button></div>`).join('')}<button class="link" data-a="addset" data-x="${x}">Add a set</button></div>`; }).join('')}<div class="stack" style="margin-top:20px"><button class="btn wide" data-a="finish">Finish workout</button><button class="link" style="text-align:center;color:var(--mute)" data-a="quit">Discard this workout</button></div>`;
function finish() {
  const got = S.live.ex.map(e => ({ ex: e.name, sets: e.sets.filter(s => s.ok && s.r > 0).map(s => ({ w: s.w, r: s.r })) })).filter(e => e.sets.length);
  if (!got.length) return toast('Tick at least one finished set first.');
  const prs = [];
  for (const g of got) { const b = best(g.ex), top = Math.max(...g.sets.map(s => s.w)); if (top > 0 && (!b || top > b.w + 1e-6)) prs.push([g.ex, top, b]); }
  for (const g of got) S.logs.push({ id: uid(), date: S.live.date, ...g });
  S.live = null; save(); render(); scrollTo(0, 0);
  const real = prs.filter(p => p[2]);
  sheet(`<div class="stack"><h2>${real.length ? (real.length > 1 ? 'New PRs, mashallah!' : 'New PR, mashallah!') : 'Workout saved'}</h2>${prs.map(p => `<div class="between"><span dir="auto">${esc(p[0])}</span><span class="big">${kg(p[1])}</span></div>${p[2] ? `<p class="mute small" style="margin-top:-14px">Before: ${kg(p[2].w)}</p>` : ''}`).join('')}${prs.length > real.length ? '<p class="mute small">First-time weights are your starting PRs.</p>' : ''}${real.length ? winNote() : ''}<button class="btn wide ${real.length ? 'soft' : ''}" data-a="shut">Done</button></div>`);
}

/* ---------- sheets ---------- */
function sheet(h) { const d = $('#sheet'); d.innerHTML = h; if (!d.open) d.showModal(); d.scrollTop = 0; }
const shut = () => $('#sheet').close();
const sel = (id, l, opts, v) => `<label>${l}<select id="${id}">${opts.map(([k, t]) => `<option value="${esc(k)}" ${String(k) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const rem = t => t ? [['none', 'No reminder'], ['0', 'At that time'], ['30', '30 minutes before'], ['60', '1 hour before'], ['1440', '1 day before'], ['4320', '3 days before']] : [['none', 'No reminder'], ['0', 'That morning, 9 AM'], ['1440', 'The day before, 9 AM'], ['4320', '3 days before, 9 AM']];
let E = null;
function itemSheet(i) {
  E = { ...i };
  sheet(`<form data-f="item"><div class="between"><h2>${i.id ? 'Edit' : 'Add something'}</h2><button type="button" class="icon" data-a="shut" aria-label="Close">${ICON.close}</button></div>
  <label>What is it?<input id="i-title" dir="auto" autocomplete="off" maxlength="200" value="${esc(i.title)}" required></label>
  <div class="seg" role="group" aria-label="Type">${Object.entries(TYPES).map(([k, t]) => `<button type="button" data-a="etype" data-v="${k}" aria-pressed="${i.type === k}">${t}</button>`).join('')}</div>
  <div class="chips wrap" role="group" aria-label="Business">${S.biz.map(b => `<button type="button" class="chip" style="--c:${color(b.color)}" data-a="ebiz" data-id="${b.id}" aria-pressed="${i.biz === b.id}"><span class="dot"></span>${esc(b.name)}</button>`).join('')}</div>
  <div id="when" class="stack" ${i.type === 'task' ? 'hidden' : ''}><div class="two"><label>Date<input id="i-date" type="date" value="${esc(i.date)}"></label><label>Time, if any<input id="i-time" type="time" value="${esc(i.time)}"></label></div>
  <div id="remwrap">${sel('i-rem', 'Reminder', rem(i.time), i.remind)}</div></div>
  <label>Notes<textarea id="i-note" dir="auto">${esc(i.note)}</textarea></label>
  <p id="i-err" role="alert" style="color:var(--rose)" hidden></p>
  <button class="btn wide">Save</button>${i.id ? '<button type="button" class="link" style="text-align:center;color:var(--rose)" data-a="idel">Delete</button>' : ''}</form>`);
}
const blank = () => ({ title: '', type: V.tab === 'calendar' ? 'deadline' : 'task', biz: V.tab === 'work' && V.biz || V.tab === 'calendar' && V.hide || S.biz[0]?.id || '', date: V.tab === 'calendar' ? V.date : '', time: '', remind: '1440', note: '' });
function exSheet(d, e) {
  const known = [...new Set([...S.gym.days.flatMap(x => x.ex.map(y => y.name)), 'Bench press', 'Incline dumbbell press', 'Shoulder press', 'Lateral raise', 'Tricep pushdown', 'Pull up', 'Lat pulldown', 'Barbell row', 'Bicep curl', 'Face pull', 'Squat', 'Leg press', 'Romanian deadlift', 'Deadlift', 'Leg curl', 'Leg extension', 'Calf raise', 'Plank'])];
  sheet(`<form data-f="ex" data-id="${d.id}" data-e="${e?.id || ''}"><div class="between"><h2>${e ? 'Edit exercise' : 'Add an exercise'}</h2><button type="button" class="icon" data-a="shut" aria-label="Close">${ICON.close}</button></div><label>Exercise<input id="x-name" list="exs" dir="auto" autocomplete="off" required maxlength="60" value="${esc(e?.name)}"></label><datalist id="exs">${known.map(k => `<option value="${esc(k)}">`).join('')}</datalist><div class="two" style="grid-template-columns:repeat(3,minmax(0,1fr))"><label>Sets<input id="x-sets" inputmode="numeric" value="${e?.sets || 3}"></label><label>Reps<input id="x-reps" inputmode="numeric" value="${e?.reps || 10}"></label><label>${S.gym.unit === 'lb' ? 'Weight, lb' : 'Weight, kg'}<input id="x-w" inputmode="decimal" placeholder="0" value="${e?.w ? out(e.w) : ''}"></label></div><button class="btn wide">Save</button>${e ? '<button type="button" class="link" style="text-align:center;color:var(--rose)" data-a="exdel">Remove from this day</button>' : ''}</form>`);
}
const bizSheet = b => { E = { color: b?.color || COLORS.find(c => !S.biz.some(x => x.color === c[0]))?.[0] || COLORS[0][0] }; sheet(`<form data-f="biz" data-id="${b?.id || ''}"><div class="between"><h2>${b ? 'Edit business' : 'Add a business'}</h2><button type="button" class="icon" data-a="shut" aria-label="Close">${ICON.close}</button></div><label>Name<input id="b-name" dir="auto" required maxlength="50" autocomplete="off" value="${esc(b?.name)}"></label><label>What it is, or your role<input id="b-sub" dir="auto" maxlength="60" autocomplete="off" value="${esc(b?.sub)}"></label><div class="chips wrap" role="group" aria-label="Color">${COLORS.map(([c, n]) => `<button type="button" class="chip" style="--c:${c}" data-a="ecolor" data-v="${c}" aria-pressed="${E.color === c}"><span class="dot"></span>${n}</button>`).join('')}</div><button class="btn wide">Save</button>${b ? `<button type="button" class="link" style="text-align:center;color:var(--rose)" data-a="bizask" data-id="${b.id}">Delete business</button>` : ''}</form>`); };
const ask = (title, text, yes, a, id) => sheet(`<div class="stack"><h2 dir="auto">${esc(title)}</h2><p>${esc(text)}</p><button class="btn bur wide" data-a="${a}" data-id="${esc(id)}">${yes}</button><button class="btn soft wide" data-a="shut">Keep it</button></div>`);
function settings() {
  const n = pending().length;
  sheet(`<div class="stack"><div class="between"><h2>Reminders</h2><button class="icon" data-a="shut" aria-label="Close">${ICON.close}</button></div>
  <p class="mute small">Each button opens your Apple Calendar once. After that, your iPhone reminds you by itself.</p>
  <h3>Water, every day</h3><div class="two" style="grid-template-columns:repeat(auto-fit,minmax(125px,1fr))">${S.times.map((t, i) => `<label>${['First', 'Second', 'Third', 'Fourth', 'Fifth'][i]}<input type="time" id="wt${i}" data-time="${i}" value="${t}"></label>`).join('')}</div>
  <button class="btn wide" data-a="ics" data-v="water">${S.cal.water ? 'Add water reminders again' : 'Add water reminders'}</button>
  <hr><h3>Gym days</h3>${S.gym.days.length ? `<label>Workout time<input type="time" id="gt" data-time="gym" value="${S.gym.time}"></label><button class="btn wide" data-a="ics" data-v="gym">${S.cal.gym ? 'Add gym reminders again' : 'Add gym reminders'}</button>` : '<p class="mute">Set up your gym days first.</p>'}
  ${S.cal.water || S.cal.gym ? '<p class="mute small">If you change times or days, delete the old repeating events in Apple Calendar before adding them again.</p>' : ''}
  <hr><h3>Deadlines and meetings</h3>${n ? `<button class="btn wide" data-a="ics" data-v="items">Add ${n} new ${n === 1 ? 'date' : 'dates'}</button>` : '<p class="mute">Everything is up to date.</p>'}
  <hr><h2>Backup</h2><p class="mute small">Your tasks, thoughts and workouts are only on this phone. Save a copy now and then, or before you change phones.</p><div class="two"><button class="btn soft" data-a="backup">Save a copy</button><button class="btn soft" data-a="restore">Restore</button></div><input type="file" id="rfile" accept=".json,application/json" hidden>${PRE ? '<hr><h2>Testing</h2><p class="mute small">Only in this preview. He never sees this part.</p><button class="btn soft wide" data-a="late">Show the late-night page</button><button class="btn soft wide" data-a="again">Start over as a new user</button>' : ''}</div>`);
}
function letter() {
  const l = C.letter || {}, d = (C.duaas || []).at(-1), el = $('#letter');
  el.innerHTML = `<article><div style="display:flex;justify-content:flex-end"><button class="icon" data-a="shutletter" aria-label="Close the letter">${ICON.close}</button></div>${pic(1, 'photo', 'letter')}${l.title ? `<h1 dir="auto">${esc(l.title)}</h1>` : ''}<div id="voice"></div><div class="txt">${lines(l.text)}</div>${callBtn('margin-top:28px')}${d?.ar ? `<p class="duaa a" style="background:#0b080c55;margin-top:32px;font:400 22px/2 var(--ar);white-space:pre-line" lang="ar" dir="rtl">${esc(d.ar)}</p>` : ''}<button class="btn wide" style="margin-top:32px;background:#fff;color:#3d0c1e" data-a="shutletter">I'm okay now</button></article>`;
  el.showModal(); el.scrollTop = 0;
  if (l.voice) load(l.voice.id + '.bin').then(b => Box.open(K, b)).then(b => { const a = document.createElement('audio'); a.controls = true; a.src = URL.createObjectURL(new Blob([b], { type: l.voice.type })); a.setAttribute('aria-label', 'Voice note from ' + C.from); $('#voice')?.append(a); }).catch(() => {});
}
const toastEl = $('#toast'); let tt;
function toast(m, undo) { const t = toastEl, host = $('dialog[open]') || document.body; host.append(t); t.innerHTML = `<span>${esc(m)}</span>${undo ? '<button>Undo</button>' : ''}`; t.hidden = false; if (undo) $('button', t).onclick = () => { undo(); t.hidden = true; save(); render(); }; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, undo ? 5000 : 2800); }
function removeFrom(k, id, m) { const was = S[k]; S[k] = was.filter(x => x.id !== id); save(); render(); toast(m, () => S[k] = was); }

/* ---------- Apple Calendar ---------- */
const sig = i => [i.title, i.type, i.date, i.time, i.remind].join('|');
const pending = () => S.items.filter(i => !i.done && i.date >= today() && i.date && S.cal[i.id] !== sig(i));
const ie = s => String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
const fold = l => { const o = []; let s = '', n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { o.push(s); s = ' '; n = 1; } s += ch; n += b; } return [...o, s].join('\r\n'); };
const cd = s => s.replace(/-/g, ''), ct = (d, t) => cd(d) + 'T' + t.replace(':', '') + '00';
const later = (d, t, min) => { const x = day(d), [h, m] = t.split(':').map(Number); x.setHours(h, m + min); return ct(iso(x), pad(x.getHours()) + ':' + pad(x.getMinutes())); };
const alarm = (trig, s) => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + ie(s), 'TRIGGER:' + trig, 'END:VALARM'];
function ics(kind) {
  const now = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Daily space//EN', 'CALSCALE:GREGORIAN'];
  const ev = (id, sum, when, al, extra = []) => L.push('BEGIN:VEVENT', `UID:${id}-${Date.now().toString(36)}@daily-space`, 'DTSTAMP:' + now, 'SUMMARY:' + ie(sum), ...when, ...extra, ...(al ? alarm(al, sum) : []), 'END:VEVENT');
  if (kind === 'water') S.times.forEach((t, i) => ev('water' + i, i < 4 ? 'Drink water: finish a 500 ml bottle' : 'Last call for water today', ['DTSTART:' + ct(today(), t), 'DTEND:' + later(today(), t, 5)], 'PT0S', ['RRULE:FREQ=DAILY', 'TRANSP:TRANSPARENT']));
  if (kind === 'gym') S.gym.days.forEach(d => { const s = plus(today(), (d.wd - new Date().getDay() + 7) % 7); ev('gym' + d.id, 'Gym: ' + d.name, ['DTSTART:' + ct(s, S.gym.time), 'DTEND:' + later(s, S.gym.time, 60)], '-PT30M', ['RRULE:FREQ=WEEKLY']); });
  if (kind === 'items') pending().forEach(i => { const b = biz(i.biz), m = +i.remind, name = (b ? b.name + ': ' : '') + i.title;
    ev(i.id, name, i.time ? ['DTSTART:' + ct(i.date, i.time), 'DTEND:' + later(i.date, i.time, i.type === 'meeting' ? 60 : 15)] : ['DTSTART;VALUE=DATE:' + cd(i.date), 'DTEND;VALUE=DATE:' + cd(plus(i.date, 1))], i.remind === 'none' ? '' : i.time ? (m ? `-PT${m}M` : 'PT0S') : m ? `-PT${m / 60 - 9}H` : 'PT9H', i.note ? ['DESCRIPTION:' + ie(i.note)] : []); });
  return [...L, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
function addCal(kind) {
  const text = ics(kind), file = new URL('calendar.html', location.href.split('#')[0]).href + '#' + encodeURIComponent(text);
  const ios = /iPhone|iPad/.test(navigator.userAgent), app = navigator.standalone === true;
  const url = PRE ? '' : ios && app ? file.replace(/^https:/, 'x-safari-https:') : file;
  E = { kind, done: kind === 'items' ? pending().map(i => [i.id, sig(i)]) : [] };
  sheet(`<div class="stack"><div class="between"><h2>Add to Apple Calendar</h2><button class="icon" data-a="shut" aria-label="Close">${ICON.close}</button></div>${PRE ? '<p>In the finished app, this opens Apple Calendar on his iPhone. It can\'t open from this preview.</p>' : `<p>Your iPhone opens a page in Safari. Tap <b>Open in Calendar</b>, then <b>Add All</b>.</p><a class="btn wide" href="${esc(url)}" target="_blank" rel="noopener">Continue</a>`}<button class="btn soft wide" data-a="icsdone">I've added ${kind === 'items' && E.done.length === 1 ? 'it' : 'them'}</button>${PRE ? '' : '<button class="link" style="text-align:center" data-a="share">Not opening? Send the file instead</button>'}</div>`);
}
async function share(name, text, type) {
  const f = new File([text], name, { type });
  try { if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }), true; } catch (e) { if (e.name === 'AbortError') return false; }
  if (PRE) { toast("Files can't be saved from this preview."); return false; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); return true;
}

/* ---------- actions ---------- */
const A = {
  pin: d => press(d.v), unpin() { pin = pin.slice(0, -1); lockMsg = ''; if (!busy) lock(); },
  go(d) { V.tab = d.v; V.biz = null; V.fresh = null; if (d.v === 'calendar') { V.date = today(); V.month = V.date.slice(0, 7); } if (d.v === 'us') seen(); render(); scrollTo(0, 0); },
  us(d) { const move = V.tab !== 'us'; V.tab = 'us'; V.us = d.v; if (move) seen(); render(); if (move) scrollTo(0, 0); },
  water() { const t = today(), w = S.water[t] = (S.water[t] || 0) + 1; save(); render(); if (w === S.goal) toast(`That was your ${w * .5} L, mashallah!`); },
  goal() { E = { goal: S.goal }; A.goalby({ v: 0 }); },
  goalby(d) { const n = E.goal = Math.min(10, Math.max(1, E.goal + +d.v)); sheet(`<div class="stack"><div class="between"><h2>Daily water goal</h2><button class="icon" data-a="shut" aria-label="Close">${ICON.close}</button></div><div class="step"><button data-a="goalby" data-v="-1" aria-label="Less" ${n < 2 ? 'disabled' : ''}>${svg('<path d="M5 12h14"/>')}</button><div role="status"><p class="big">${n * .5} L</p><p class="mute small">${n} ${n === 1 ? 'bottle' : 'bottles'} of 500 ml</p></div><button data-a="goalby" data-v="1" aria-label="More" ${n > 9 ? 'disabled' : ''}>${svg('<path d="M12 5v14M5 12h14"/>')}</button></div><button class="btn wide" data-a="goalset">Save</button></div>`); },
  goalset() { S.goal = E.goal; save(); shut(); render(); },
  unwater() { const t = today(); S.water[t] = Math.max(0, (S.water[t] || 0) - 1); save(); render(); },
  tick(d) { const i = S.items.find(x => x.id === d.id); i.done = !i.done; i.doneAt = Date.now(); save(); render(); if (!i.done) return; if (i.type === 'deadline' && S.won !== today() && winNote()) { S.won = today(); save(); return sheet(`<div class="stack"><h2>Deadline done, mashallah!</h2>${winNote()}<button class="btn soft wide" data-a="shut">Close</button><button class="link" style="text-align:center" data-a="untick" data-id="${i.id}">I ticked it by mistake</button></div>`); } toast('Done, well done.', () => i.done = false); },
  newdate(d) { itemSheet({ ...blank(), type: d.v }); },
  untick(d) { S.items.find(x => x.id === d.id).done = false; S.won = ''; save(); shut(); render(); },
  new() { itemSheet(blank()); setTimeout(() => $('#i-title')?.focus(), 60); }, edit: d => itemSheet(S.items.find(x => x.id === d.id)),
  etype(d, b) { E.type = d.v; only(b); $('#when').hidden = d.v === 'task'; }, ebiz(d, b) { E.biz = d.id; only(b); }, ecolor(d, b) { E.color = d.v; only(b); },
  idel() { const id = E.id; shut(); removeFrom('items', id, 'Deleted.'); },
  photo(d) { const i = +d.i, p = PH[i], n = PH.length, b = (k, l, t) => `<button class="icon" data-a="photo" data-i="${(k + n) % n}" aria-label="${t}">${l}</button>`; if (!p?.url) return; sheet(`<div class="stack"><div class="between"><p class="mute">${i + 1} of ${n}</p><button class="icon" data-a="shut" aria-label="Close">${ICON.close}</button></div><img class="whole" src="${p.url}" alt="${esc(p.cap || 'A photo of us')}">${p.cap ? `<p dir="auto">${esc(p.cap)}</p>` : ''}${n > 1 ? `<div class="between">${b(i - 1, ICON.back, 'Previous photo')}${b(i + 1, ICON.next, 'Next photo')}</div>` : ''}</div>`); },
  occ(d) { msgSheet(C.occ.find(o => o.id === d.id).name, forOcc(d.id), ['lonely', 'reassure', 'night'].includes(d.id) ? callBtn() : d.id === 'proud' ? callBtn('', ' for help') : d.id === 'win' ? tellBtns() : '', d.id); }, nocall: () => toast('This will work once your number is added.'), shut, shutletter() { $('#letter').close(); $('#letter').innerHTML = ''; }, letter, settings,
  biz(d) { V.biz = d.id || null; render(); scrollTo(0, 0); }, newbiz: () => bizSheet(), bizedit: d => bizSheet(biz(d.id)),
  bizask(d) { const x = biz(d.id), n = S.items.filter(i => i.biz === x.id).length; ask(`Delete ${x.name}?`, n ? `Its ${n} saved ${n === 1 ? 'item' : 'items'} will be deleted too.` : 'It has nothing saved in it.', 'Delete business', 'bizdel', x.id); },
  bizdel(d) { const id = d.id, was = [S.biz, S.items]; S.biz = S.biz.filter(b => b.id !== id); S.items = S.items.filter(i => i.biz !== id); V.biz = null; if (V.hide === id) V.hide = null; shut(); save(); render(); toast('Business deleted.', () => [S.biz, S.items] = was); },
  thedit(d) { const t = S.thoughts.find(x => x.id === d.id); sheet(`<form data-f="thought" data-id="${t.id}"><div class="between"><h2>Edit thought</h2><button type="button" class="icon" data-a="shut" aria-label="Close">${ICON.close}</button></div><label>Thought<textarea id="t-text" dir="auto" style="min-height:160px">${esc(t.text)}</textarea></label><button class="btn wide">Save</button></form>`); },
  thdel: d => removeFrom('thoughts', d.id, 'Thought deleted.'),
  totask(d) { const t = S.thoughts.find(x => x.id === d.id); itemSheet({ ...blank(), type: 'task', title: t.text.slice(0, 200), note: t.text.length > 200 ? t.text : '', biz: S.biz[0]?.id || '' }); E.from = t.id; },
  filter(d) { V.hide = d.id || null; keep('.chips'); }, month(d) { const x = day(V.month + '-01'); x.setMonth(x.getMonth() + +d.v); V.month = iso(x).slice(0, 7); V.date = V.month === today().slice(0, 7) ? today() : V.month + '-01'; render(); },
  thisday() { V.date = today(); V.month = V.date.slice(0, 7); render(); }, date(d) { V.date = d.v; render(); },
  unit(d) { S.gym.unit = d.v; save(); render(); },
  days(d) { S.gym.days = SPREAD[d.v].map((wd, i) => ({ id: uid() + i, name: 'Day ' + (i + 1), wd, ex: [] })); save(); render(); },
  dayadd() { const used = S.gym.days.map(d => d.wd), wd = [1, 2, 3, 4, 5, 6, 0].find(x => !used.includes(x)); S.gym.days.push({ id: uid(), name: 'Day ' + (S.gym.days.length + 1), wd, ex: [] }); save(); render(); },
  dayedit(d) { const x = S.gym.days.find(y => y.id === d.id); sheet(`<form data-f="day" data-id="${x.id}"><div class="between"><h2>Training day</h2><button type="button" class="icon" data-a="shut" aria-label="Close">${ICON.close}</button></div><label>Name<input id="d-name" dir="auto" maxlength="40" required autocomplete="off" placeholder="Push, Legs, Upper body" value="${esc(x.name)}"></label>${sel('d-wd', 'Day of the week', [1, 2, 3, 4, 5, 6, 0].map(n => [n, DAYS[n]]), x.wd)}<button class="btn wide">Save</button><button type="button" class="link" style="text-align:center;color:var(--rose)" data-a="dayask" data-id="${x.id}">Remove this day</button></form>`); },
  dayask(d) { const x = S.gym.days.find(y => y.id === d.id), n = x.ex.length; ask(`Remove ${x.name}?`, `${n ? `This takes the day and its ${n} ${n === 1 ? 'exercise' : 'exercises'} out of your plan.` : 'This takes the day out of your plan.'} Your PRs and past workouts are kept.`, 'Remove day', 'daydel', x.id); },
  daydel(d) { const id = d.id, was = S.gym.days; S.gym.days = was.filter(d => d.id !== id); shut(); save(); render(); toast('Day removed. Your PRs are kept.', () => S.gym.days = was); },
  exnew: d => exSheet(S.gym.days.find(x => x.id === d.id)), exedit(d) { const x = S.gym.days.find(y => y.id === d.id); exSheet(x, x.ex.find(e => e.id === d.e)); },
  exdel() { const f = $('#sheet form').dataset, x = S.gym.days.find(y => y.id === f.id), was = x.ex; x.ex = was.filter(e => e.id !== f.e); shut(); save(); render(); toast('Exercise removed.', () => x.ex = was); },
  start(d) { if (S.live) return A.resume(); start(d.id); }, resume() { V.tab = 'gym'; render(); scrollTo(0, 0); }, finish,
  quit() { const was = S.live; S.live = null; save(); render(); toast('Workout discarded.', () => S.live = was); },
  set(d) { const s = S.live.ex[d.x].sets[d.i]; s.ok = !s.ok; save(); render(); }, addset(d) { const e = S.live.ex[d.x], l = e.sets.at(-1); e.sets.push({ w: l?.w || 0, r: l?.r || 10, ok: false }); save(); render(); },
  history(d) { const l = S.logs.filter(x => x.ex.toLowerCase() === d.v.toLowerCase()).reverse(), b = best(d.v); sheet(`<div class="stack"><div class="between"><h2 dir="auto">${esc(d.v)}</h2><button class="icon" data-a="shut" aria-label="Close">${ICON.close}</button></div>${b ? `<p class="pr" style="font-size:17px">PR ${kg(b.w)} for ${b.r}, ${near(b.date)}</p>` : '<p class="mute">No workouts logged.</p>'}<ul>${l.map(x => `<li class="item between"><span style="padding:10px 0"><span class="mute small">${near(x.date)}</span><br>${x.sets.map(s => `${s.w ? out(s.w) : 'Body'} × ${s.r}`).join(', ')}</span><button class="link small" style="color:var(--mute)" data-a="logdel" data-id="${x.id}" data-v="${esc(d.v)}">Delete</button></li>`).join('')}</ul></div>`); },
  logdel(d) { removeFrom('logs', d.id, 'Workout entry deleted.'); A.history(d); },
  ics: d => addCal(d.v), icsdone() { if (E.kind === 'items') E.done.forEach(([i, s]) => S.cal[i] = s); else S.cal[E.kind] = 1; save(); shut(); render(); toast("Good. Your iPhone will remind you from here."); },
  share: () => share('reminders.ics', ics(E.kind), 'text/calendar'),
  late() { shut(); V.late = !V.late; A.go({ v: 'today' }); }, again() { shut(); S = fresh(); V.late = false; V.tab = 'today'; save(); C = null; lock(); },
  backup: () => share(`backup-${today()}.json`, JSON.stringify(S), 'application/json'), restore: () => $('#rfile').click()
};
const only = b => { for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b); };
const keep = q => { const x = $(q)?.scrollLeft; render(); const e = $(q); if (e) e.scrollLeft = x; };
const seen = () => { V.fresh = ids().filter(isNew); S.seen = ids(); save(); };
const num = (id, d, max) => Math.min(max, Math.max(1, parseInt($(id).value, 10) || d));
const F = {
  link() { const s = Box.secretFrom($('#plink').value); if (!s) { lockMsg = "That doesn't look like the private link."; return lock(); } store.set(LINK, s); lockMsg = ''; lock(); },
  jot(f) { const v = $('input', f).value.trim(); if (!v) return; S.thoughts.push({ id: uid(), text: v, biz: '', at: today() }); save(); render(); },
  todo(f) { const v = $('input', f).value.trim(); if (!v) return; S.items.push({ id: uid(), title: v, type: 'task', biz: f.dataset.id, date: '', time: '', remind: 'none', note: '', done: false }); save(); render(); $('#todo').focus(); },
  item() {
    const t = $('#i-title').value.trim(), todo = E.type === 'task', date = todo ? '' : $('#i-date').value, time = todo ? '' : $('#i-time').value, err = m => { $('#i-err').textContent = m; $('#i-err').hidden = false; };
    if (!t) return err('Give it a name first.');
    if (!date && !todo) return err(`Pick a date for this ${E.type}.`);
    const { from, ...rest } = E, n = { ...rest, title: t, date, time, remind: $('#i-rem').value, note: $('#i-note').value.trim() };
    if (n.id) S.items = S.items.map(i => i.id === n.id ? n : i); else S.items.push({ ...n, id: uid(), done: false });
    if (from) S.thoughts = S.thoughts.filter(x => x.id !== from);
    if (V.tab === 'calendar' && date) { V.date = date; V.month = date.slice(0, 7); }
    save(); shut(); render();
  },
  thought(f) { const t = S.thoughts.find(x => x.id === f.dataset.id), v = $('#t-text').value.trim(); if (!v) return; t.text = v; save(); shut(); render(); },
  biz(f) { const n = { name: $('#b-name').value.trim(), sub: $('#b-sub').value.trim(), color: E.color }; if (!n.name) return; if (f.dataset.id) Object.assign(biz(f.dataset.id), n); else S.biz.push({ id: uid(), ...n }); save(); shut(); render(); },
  day(f) { const d = S.gym.days.find(x => x.id === f.dataset.id), n = $('#d-name').value.trim(); if (!n) return; d.name = n; d.wd = +$('#d-wd').value; save(); shut(); render(); },
  ex(f) { const d = S.gym.days.find(x => x.id === f.dataset.id), n = { name: $('#x-name').value.trim(), sets: num('#x-sets', 3, 20), reps: num('#x-reps', 10, 200), w: into($('#x-w').value) }; if (!n.name) return; const e = d.ex.find(x => x.id === f.dataset.e); if (e) Object.assign(e, n); else d.ex.push({ id: uid(), ...n }); save(); shut(); render(); }
};
function render() {
  if (!C) return;
  $('#page').innerHTML = PAGES[V.tab]();
  $('#fab').hidden = V.tab === 'gym' || V.tab === 'us' || (V.tab === 'work' && !!V.biz);
  $('#nav').innerHTML = [['today', 'Today'], ['work', 'Work'], ['calendar', 'Calendar'], ['gym', 'Gym'], ['us', "Ma'ak"]].map(([k, t]) => `<button data-a="go" data-v="${k}" ${V.tab === k ? 'aria-current="page"' : ''} class="${k === 'us' && ids().some(isNew) ? 'n' : ''}">${ICON[k]}${t}</button>`).join('');
}
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a]?.(b.dataset, b); });
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target; F[f.dataset.f]?.(f); });
document.addEventListener('input', e => {
  const d = e.target.dataset;
  if (d.live && S.live) { const s = S.live.ex[d.x].sets[d.i]; if (d.live === 'w') s.w = into(e.target.value); else s.r = parseInt(e.target.value, 10) || 0; save(); }
  if (d.time && e.target.value) { if (d.time === 'gym') S.gym.time = e.target.value; else S.times[d.time] = e.target.value; save(); }
  if (e.target.id === 'i-time') { const v = $('#i-rem').value; $('#remwrap').innerHTML = sel('i-rem', 'Reminder', rem(e.target.value), v); }
});
document.addEventListener('change', async e => {
  if (e.target.id !== 'rfile' || !e.target.files[0]) return;
  try { const o = JSON.parse(await e.target.files[0].text()); if (o.v !== 1 || !Array.isArray(o.items) || !Array.isArray(o.biz) || !o.gym || /"id":"[^"]*[^a-z0-9"]/.test(JSON.stringify(o))) throw 0; const was = S; S = { ...fresh(), ...o }; save(); shut(); render(); toast('Restored.', () => S = was); } catch { toast("That file isn't a backup from this app."); }
});
document.addEventListener('keydown', e => { if (!$('#lock').hidden && secret()) { if (/^\d$/.test(e.key)) press(e.key); if (e.key === 'Backspace') A.unpin(); } });
$('#letter').addEventListener('close', () => $('#letter').innerHTML = '');
let shown = today();
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || !C) return; if (shown !== today()) { shown = V.date = today(); V.month = shown.slice(0, 7); if (!$('dialog[open]') && !typing()) render(); } refresh(); });
if (!PRE && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
lock();
