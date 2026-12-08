// Millionaire Challenge · browser UI. All finance lives in ../engine; this file only renders and dispatches.
import * as E from '../engine/engine.js';
import { EXERCISES, FORMULAS, CLUSTERS, STAGES, itemsOf, itemOk, parseNum, variantOf, exercisesFor } from '../engine/content.js';
import * as K from '../engine/chapters.js';
import { FORMS, boardExhibits, boardItems, nextForm } from '../engine/board.js';

/* ================= helpers ================= */
const { C, CH1, CH2 } = E;
const fm = c => { const v = Math.round(c / 100); return (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString('en-US'); };
const fms = c => (c > 0 ? '+' : c < 0 ? '−' : '') + '$' + Math.abs(Math.round(c / 100)).toLocaleString('en-US');
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const $ = id => document.getElementById(id);
const fmtNum = (v, unit) => unit === '%' ? `${(+v).toFixed(2)}%` : unit === 'days' ? `${(+v).toFixed(1)} days` : unit === '$000' ? `${(+v).toLocaleString('en-US', { maximumFractionDigits: 2 })}` : unit === '$' ? `$${(+v).toLocaleString('en-US', { maximumFractionDigits: 2 })}` : unit === 'ps' ? `$${(+v).toFixed(2)}` : unit === 'beta' ? (+v).toFixed(4) : unit === 'x' ? `${(+v).toFixed(2)}×` : unit === 'n' ? (+v).toLocaleString('en-US', { maximumFractionDigits: 2 }) : String(v);
const d$ = x => (x < 0 ? '−$' : '$') + Math.abs(Math.round(x)).toLocaleString('en-US');

/* ================= scene manifest ================= */
const SCENE = { anchors: { office: [.257, .437], stockroom: [.493, .324], production: [.541, .628], dispatch: [.791, .383] } };
const LOCS = { office: { name: 'Office', icon: 'cash' }, stockroom: { name: 'Stockroom', icon: 'inventory' }, production: { name: 'Production bench', icon: 'contract' }, dispatch: { name: 'Dispatch bay', icon: 'calendar' } };
const PROPS = {
  bench: { src: 'workbench', x: .548, y: .735, w: .13 }, benchCrate: { src: 'crate', x: .552, y: .585, w: .05 },
  rack: { src: 'stock-rack', x: .43, y: .5, w: .06 }, kits: { src: 'kits-pallet', x: .585, y: .47, w: .085 },
  stackA: { src: 'crate-stack', x: .70, y: .52, w: .042 }, stackB: { src: 'crate-stack', x: .735, y: .55, w: .042 }, stackC: { src: 'crate-stack', x: .665, y: .55, w: .042 },
  stackD: { src: 'crate-stack', x: .63, y: .58, w: .042 }, stackE: { src: 'crate-stack', x: .77, y: .58, w: .042 },
  van: { src: 'delivery-van', x: .80, y: .86, w: .17 },
};
const PEOPLE = {
  priya: { name: 'Priya Raman', short: 'Priya', role: 'Finance controller' },
  elena: { name: 'Elena Morales', short: 'Elena', role: 'Sales lead' },
  maya: { name: 'Maya Ortiz', short: 'Maya', role: 'Supply chain lead' },
  mateo: { name: 'Mateo Reyes', short: 'Mateo', role: 'Operations lead' },
  sam: { name: 'Sam Greene', short: 'Sam', role: 'Banker' },
  jordan: { name: 'Jordan Brooks', short: 'Jordan', role: 'Board member' },
};
const face = (k, m = 'normal') => `img/adv/${k}-${m}.webp`;
const lockOf = k => k === 'sam' && S.chapter < 3 ? 'Joins in Chapter 3' : k === 'jordan' && S.chapter < 7 && !S.holders.some(h => h.name === 'Northside Ventures') ? 'Joins when an investor or the board arrives' : null;
const MOODS = { normal: 'Normal', happy: 'Happy', concerned: 'Concerned', angry: 'Angry', panicked: 'Panicked', crying: 'Upset' };

/* ================= save, account, sync ================= */
const KEY = 'millionaire-challenge-v2';
const newRun = () => 'run-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
let save = { schema: 2, runId: newRun(), actions: [], seen: [], log: [], views: {}, notes: '' };
let S = E.init(), busy = false;
const ui = { bar: null, dlg: null, tab: 'W', table: false, cf: false, lastBeat: null, user: null, online: false, sync: '' };
function rebuild() { const r = E.replay(save.actions); S = r.s; }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage unavailable */ } scheduleSync(); }
function load() {
  let raw = window.claude?.hot?.data;
  try { if (!raw?.actions) raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { raw = null; }
  if (raw && raw.schema === 2 && Array.isArray(raw.actions)) { save = Object.assign(save, raw); rebuild(); return true; }
  return false;
}
window.claude?.hot?.snapshot?.(() => save);
let seq = 0;
function dispatch(type, extra = {}) {
  if (busy) return null; busy = true;
  const act = Object.assign({ id: `${type}-${save.actions.length + 1}-${Date.now().toString(36)}${++seq}`, type }, extra);
  const r = E.reduce(S, act); busy = false;
  if (r.err) { talk('priya', 'normal', r.err); return r; }
  if (!r.dup) { S = r.s; save.actions.push(act); persist(); if (type === 'bvSubmit' || type === 'startChapter' || /^done\d+$/.test(E.beat(S))) syncNow({ milestone: true }); }
  return r;
}
async function api(path, opts = {}) {
  const res = await fetch('/api/' + path, { credentials: 'same-origin', ...opts, headers: { 'content-type': 'application/json', 'x-mc': '1', ...(opts.headers || {}) } });
  let body = {}; try { body = await res.json(); } catch { /* non-JSON */ }
  if (!res.ok) throw Object.assign(new Error(body.error || `Request failed (${res.status})`), { status: res.status });
  return body;
}
// Cloud saves are rationed: the free storage tier allows about 2,000 writes a month for the whole class.
// Every action saves on this device at once; the account copy updates at milestones (a finished chapter,
// a Board Vote), at most every five minutes otherwise, and when the tab is hidden or closed.
const SYNC_EVERY = 5 * 60 * 1000;
let syncTimer = null, dirty = false, syncing = false, synced = -1;
function scheduleSync() {
  if (!ui.user) { setSync('Saved on this device'); return; }
  if (save.actions.length === synced) return;
  dirty = true; setSync('Saved here · account in a few minutes');
  if (!syncTimer) syncTimer = setTimeout(() => syncNow(), SYNC_EVERY);
}
async function syncNow({ milestone = false, keepalive = false } = {}) {
  if (!ui.user || syncing || save.actions.length === synced) return;
  clearTimeout(syncTimer); syncTimer = null; syncing = true; const n = save.actions.length;
  const body = JSON.stringify({ runId: save.runId, actions: save.actions, milestone });
  try {
    if (keepalive && body.length < 60000) { fetch('/api/progress', { method: 'PUT', credentials: 'same-origin', keepalive: true, headers: { 'content-type': 'application/json', 'x-mc': '1' }, body }); synced = n; dirty = false; return; }
    setSync('Saving to your account…');
    await api('progress', { method: 'PUT', body }); synced = n; dirty = save.actions.length !== n; setSync('Saved to your account');
  } catch (e) {
    setSync(e.status === 401 ? 'Signed out' : 'Not synced, will retry');
    if (e.status !== 401 && e.status !== 422 && !syncTimer) syncTimer = setTimeout(() => syncNow(), 60000);
  } finally { syncing = false; }
}
const onHide = () => { if (dirty) syncNow({ keepalive: true }); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') onHide(); });
window.addEventListener('pagehide', onHide);
function setSync(t) { ui.sync = t; const el = $('tSync'); if (el) el.textContent = t; }
async function checkAccount() {
  try { const r = await api('auth?op=me'); ui.online = true; ui.user = r.user; } catch { ui.online = false; ui.user = null; }
  renderUser();
}
function renderUser() {
  $('tUserN').textContent = ui.user ? ui.user.display : (ui.online ? 'Guest · sign in' : 'Guest (offline)');
  setSync(ui.user ? (ui.sync || 'Signed in') : 'Saved on this device');
  $('lbBtn').hidden = !ui.online;
}
async function adoptAccountSave() {
  let remote = null; try { remote = (await api('progress')).save; } catch { return; }
  const local = save.actions.length, rem = remote?.actions?.length || 0;
  if (!rem) { syncNow({ milestone: true }); return; }
  if (!local || remote.runId === save.runId && rem >= local) return useRemote(remote);
  const rs = E.replay(remote.actions).s;
  modal(`<h2 id="mTitle">Which progress should we keep?</h2><p>Your account has a saved company and this browser has a different one.</p>
    <div class="res"><div><small>Account save</small><b>Ch ${rs.chapter} · day ${rs.day}</b></div><div><small>This browser</small><b>Ch ${S.chapter} · day ${S.day}</b></div></div>
    <div class="acts" style="margin-top:12px"><button class="btn go" id="kR">Use the account save</button><button class="btn" id="kL">Keep this browser’s and upload it</button></div>`,
  () => { $('kR').onclick = () => { useRemote(remote); closeM(); }; $('kL').onclick = () => { syncNow({ milestone: true }); closeM(); }; });
}
function useRemote(remote) { save.actions = remote.actions; synced = remote.actions.length; save.runId = remote.runId || save.runId; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ } rebuild(); ui.dlg = null; ui.lastBeat = null; render(); }

/* ================= story: who speaks, how they feel ================= */
function guide(s) {
  if (s.chapter >= 3) return guideLater(s);
  const cash = fm(s.bal.cash), b = E.beat(s);
  const G = {
    keys: { who: 'priya', mood: 'normal', loc: 'office', short: 'Ready to open the books?', text: 'The workshop is ours. You and Dana each pledged $25,000 for 50,000 shares apiece. The bank papers are on my desk.', act: ['Go to the office', () => clickLoc('office')] },
    stock: { who: 'maya', mood: 'normal', loc: 'stockroom', short: 'We need 200 kits by Friday.', text: 'Harbor Greens Co-op wants 200 crates next week and we have no materials. Kits are $30 each, cash on order.', act: ['Open the stockroom', () => clickLoc('stockroom')] },
    make: { who: 'mateo', mood: 'normal', loc: 'production', short: 'Kits are in. Let’s build.', text: 'The kits are on the pallet. Assembly takes the crew one week. Bring them to the bench when you are ready.', act: ['Go to the bench', () => clickLoc('production')] },
    ship: { who: 'elena', mood: 'normal', loc: 'dispatch', short: '200 crates, ready to roll.', text: 'Harbor Greens pays $65 a crate, 30 days after delivery. Load the van and I will send the invoice.', act: ['Go to dispatch', () => clickLoc('dispatch')] },
    payroll: { who: 'priya', mood: 'normal', card: 'cash', short: 'Profit is not cash.', text: `We booked $7,000 of profit on that order, yet the bank still shows ${cash}. Payroll of $2,000 is due on day 14.`, act: ['Advance to day 14', () => advance()], link: ['cash', 'See the cash forecast'] },
    where: { who: 'priya', mood: 'normal', short: 'Quick question for you.' },
    rent: { who: 'priya', mood: 'normal', card: 'bs', short: 'Rent is due on day 21.', text: 'Rent of $1,000 is due on day 21. The balance sheet still balances: every dollar has a source.', act: ['Advance to day 21', () => advance()], link: ['bs', 'See the balance sheet'] },
    collect: { who: 'elena', mood: 'normal', card: 'cash', short: 'Payment lands day 37.', text: 'Harbor Greens confirmed their payment run on day 37. Until then, our $13,000 sits in receivables.', act: ['Advance to day 37', () => advance()], link: ['cash', 'See the cash forecast'] },
    late: { who: 'priya', mood: 'normal', short: 'One more question.' },
    g1: { who: 'priya', mood: 'normal', loc: 'office', short: 'Let’s measure our cash cycle.', text: 'Every cash cycle on the exam is this same story with bigger numbers. I will walk you through ours, step by step.', act: ['Open the worksheet', () => openWorkbook('g1-first-cycle')] },
    done1: { who: 'priya', mood: 'happy', short: 'Chapter 1 is in the books.', text: 'We are solvent, profitable and paid. Next comes an order five times our size.', act: ['See chapter results', () => results()] },
    c2g2a: { who: 'elena', mood: 'happy', loc: 'office', short: 'Northfield wants 1,000 crates!', text: 'Northfield Grocers wants 1,000 crates in five weeks at $62 each, paying 45 days after delivery. That is five times anything we have done.', act: ['What does Maya think?', () => mayaWorry()] },
    c2g2b: { who: 'priya', mood: 'normal', loc: 'office', short: 'Now next year’s balance sheet.', text: 'If orders like this become normal, our balance sheet balloons. Let us forecast it and find the funding gap.', act: ['Open the worksheet', () => openWorkbook('g2-proforma')] },
    c2i1: { who: 'elena', mood: 'normal', loc: 'office', short: 'Can Northfield pay us?', text: 'Northfield sent two years of statements. Before we give them 45 days, judge their credit yourself. This one is your project, no hints until you submit.', act: ['Open the credit file', () => openWorkbook('i1-northfield')] },
    c2decide: { who: 'elena', mood: 'normal', loc: 'office', short: 'Time to answer Northfield.', text: 'You have the credit file and the cash forecast. How do we take this order?', act: ['Open the decision sheet', () => decideOrder()] },
    c2run: { who: 'mateo', mood: 'normal', card: 'cash', short: 'Production is running.', text: `The order is in motion. Cash is ${cash}; keep an eye on the forecast against our $10,000 floor.`, act: ['Advance to the next event', () => advance()], link: ['cash', 'See the cash forecast'] },
    c2stuck: { who: 'priya', mood: 'panicked', short: 'We could not pay a bill.', text: 'A payment came due that we could not cover. Restart the chapter from its checkpoint from the menu.' },
    c2check: { who: 'priya', mood: 'normal', short: 'One question before we close.' },
    done2: { who: 'priya', mood: 'happy', short: 'Chapter 2 is done.', text: 'Northfield is delivered and paid. Our forecast shows we need outside money to keep growing: that is Chapter 3.', act: ['See chapter results', () => results()] },
  };
  return G[b];
}
function mayaWorry() {
  talk('maya', 'concerned', 'Exciting, but 1,000 kits cost $29,000, due 14 days after they arrive, and overtime adds $1,000 to each of the next three payrolls. Northfield pays us 45 days after delivery.',
    `<div class="acts"><button class="btn go" id="dA">Ask Priya how deep the dip goes</button></div>`, { loc: 'stockroom', bind: () => { $('dA').onclick = () => talk('priya', 'normal', 'Before we plan Northfield, practise on last month’s pilot plan. I will walk you through it.', `<div class="acts"><button class="btn go" id="dB">Open the worksheet</button></div>`, { bind: () => { $('dB').onclick = () => openWorkbook('g2-liquidity'); } }); } });
}

/* ================= dialogue window ================= */
function talk(who, mood, text, body = '', opts = {}) {
  if (text) logAdvice(who, text);
  if (opts.overlay) {
    ui.bar = null;
    ui.dlg = { who, mood, html: `${text ? `<p>${esc(text)}</p>` : ''}${body}`, bind: opts.bind, loc: opts.loc, wide: opts.wide };
    renderBar(); renderDlg(); renderTop(); return;
  }
  // Advisor bar: anything that sends the player to the map stays out of the way of the map.
  ui.dlg = null; renderDlg();
  ui.bar = { who, mood, html: `${text ? `<p>${esc(text)}</p>` : ''}${body}`, bind: opts.bind };
  renderBar(); renderTop();
}
function renderBar() {
  const b = ui.bar, g = guide(S) || {};
  if (!b) { $('bubble').innerHTML = `<img class="bf" src="${face(g.who || 'priya', g.mood || 'normal')}" alt=""><div class="bt"><b>${esc(PEOPLE[g.who || 'priya'].short)}</b><p>${esc(g.short || '')}</p></div>`; return; }
  const p = PEOPLE[b.who];
  $('bubble').innerHTML = `<img class="bf" src="${face(b.who, b.mood || 'normal')}" alt="${esc(p.short)}, ${MOODS[b.mood || 'normal'].toLowerCase()}"><div class="bt"><b>${esc(p.short)} <span>${esc(p.role)}</span></b>${b.html}</div>`;
  $('bubble').querySelectorAll('[data-card]').forEach(x => { x.onclick = () => openCard(x.dataset.card); });
  (b.bind || (() => {}))();
}
function logAdvice(who, text) { const k = who + ':' + text.slice(0, 70); if (!save.seen.includes(k)) { save.seen.push(k); save.log.push({ who, text, day: S.day }); try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ } } }
function renderDlg() {
  const w = $('dlgWrap'); if (!ui.dlg) { w.innerHTML = ''; return; }
  const p = PEOPLE[ui.dlg.who], m = ui.dlg.mood || 'normal';
  const loc = guide(S)?.loc || ui.dlg.loc; const side = loc && SCENE.anchors[loc] && SCENE.anchors[loc][0] > .5 ? 'l' : 'r';
  w.innerHTML = `<section class="dlg ${side}${ui.dlg.wide ? ' wide' : ''}" role="dialog" aria-modal="false" aria-labelledby="dlgN" aria-live="polite">
    <img class="ph" src="${face(ui.dlg.who, m)}" alt="${esc(p.short)}, ${MOODS[m].toLowerCase()}"><div><div class="who"><h3 id="dlgN">${esc(p.name)}</h3><span class="role">${esc(p.role)}</span></div>
    <div class="bd">${ui.dlg.html}</div></div><button class="x" id="dlgX" aria-label="Close dialogue">×</button></section>`;
  $('dlgX').onclick = () => { ui.dlg = null; renderDlg(); renderTop(); };
  w.querySelectorAll('[data-card]').forEach(b => { b.onclick = () => openCard(b.dataset.card); });
  (ui.dlg.bind || (() => {}))();
}
function openGuide(who) {
  const g = guide(S), b = E.beat(S);
  if (b === 'where') return askWhere(); if (b === 'late') return askLate(); if (b === 'c2check') return askWhy();
  if (/^c\d+:check$/.test(b)) return askCheck(S.chapter);
  if (who && who !== g.who) {
    const idle = { priya: 'The ledger is up to date. I will flag anything that needs you.', maya: 'Supplier terms are steady. Nothing to order right now.', mateo: 'The bench is under control. I will shout when production needs a decision.', elena: 'I am chasing new leads. I will bring you anything worth a look.', sam: S.co?.loans.length ? `You owe us ${d$(K.debtOf(S.co))}. Nothing is due today.` : 'No loans with us yet. My door is open.', jordan: 'The board watches cash flow, not headlines. Call me when there is a decision.' };
    return talk(who, 'normal', idle[who], `<div class="acts"><button class="btn" id="dA">Who needs me?</button></div>`, { bind: () => { $('dA').onclick = () => openGuide(); } });
  }
  talk(g.who, g.mood, g.text, `${g.link ? `<div class="links"><button data-card="${g.link[0]}">${esc(g.link[1])}</button></div>` : ''}${g.act ? `<div class="acts"><button class="btn go" id="dA">${esc(g.act[0])}</button>${E.beat(S) === 'c2run' ? '<button class="btn" id="dF">Fast-forward to the end of the order</button>' : ''}</div>` : ''}`,
    { bind: () => { if (g.act) $('dA').onclick = g.act[1]; if ($('dF')) $('dF').onclick = () => fastForward(); }, loc: g.loc });
}
const pvRow = (l, a, b) => { const d = b - a; return `<tr><td>${l}</td><td class="num">${fm(a)}</td><td class="num ${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${fm(b)}</td></tr>`; };
function sheet(who, mood, intro, type, btn, lines, note, loc) {
  const n = E.reduce(S, { id: 'preview', type }).s;
  talk(who, mood, intro, `<table class="pv"><thead><tr><th>Preview</th><th>Now</th><th>After</th></tr></thead><tbody>${lines.map(([l, f]) => pvRow(l, f(S), f(n))).join('')}</tbody></table>${note ? `<p class="note">${esc(note)}</p>` : ''}<div class="acts"><button class="btn go" id="dC">${esc(btn)}</button><button class="btn" id="dN">Not yet</button></div>`,
    { loc, overlay: true, bind: () => { $('dC').onclick = e => { e.target.disabled = true; commit(type); }; $('dN').onclick = () => { ui.dlg = null; renderDlg(); openGuide(); }; } });
}
const L = { cash: ['Bank cash', s => s.bal.cash], eq: ['Contributed equity', s => s.bal.equity], inv: ['Inventory', s => s.bal.inv], ar: ['Receivables', s => s.bal.ar], pr: ['Cumulative profit', E.profit], rev: ['Sales', s => s.bal.revenue] };
const owner = l => ({ office: 'priya', stockroom: 'maya', production: 'mateo', dispatch: 'elena' })[l];

function clickLoc(loc) {
  const b = E.beat(S);
  if (b === 'where') return answerWhere(loc);
  const wrong = t => talk(owner(loc), 'normal', t, `<div class="acts"><button class="btn" id="dA">Who needs me?</button></div>`, { loc, bind: () => { $('dA').onclick = () => openGuide(); } });
  if (b === 'keys') { if (loc !== 'office') return wrong('Let us start in the office. Priya has the bank paperwork.'); return sheet('priya', 'normal', 'Both founder deposits are ready: $25,000 from you and $25,000 from Dana, each for 50,000 ordinary shares. Money comes in, and you each get an equal claim on the company.', 'confirmCapital', 'Confirm both deposits', [L.cash, L.eq], null, 'office'); }
  if (b === 'stock') { if (loc !== 'stockroom') return wrong('First we need materials. Maya runs the stockroom.'); return sheet('maya', 'normal', 'Order 200 crate kits at $30 each: $6,000 paid in cash today. We swap one asset, cash, for another, inventory.', 'buyMaterials', 'Buy 200 kits for $6,000', [L.cash, L.inv, L.pr], 'No sale has happened yet, so profit does not move.', 'stockroom'); }
  if (b === 'make') { if (loc !== 'production') return wrong('The kits need assembling. That happens at the production bench.'); return sheet('mateo', 'normal', 'Assemble all 200 kits into crates. It takes the full week, so the calendar moves from day 0 to day 7.', 'manufacture', 'Assemble 200 crates', [L.cash, L.inv, L.pr], 'Inventory keeps its $6,000 cost. Kits simply become finished crates.', 'production'); }
  if (b === 'ship') { if (loc !== 'dispatch') return wrong('The crates are waiting in the dispatch bay.'); return sheet('elena', 'normal', 'Ship 200 crates to Harbor Greens at $65 each and send invoice INV-001 for $13,000, payable on day 37.', 'ship', 'Ship and invoice', [L.rev, L.pr, L.inv, L.ar, L.cash], 'The sale is earned when the crates ship. The cash comes 30 days later.', 'dispatch'); }
  const g = guide(S);
  if (g?.loc === loc && g.act) return g.act[1]();
  const info = { office: `The ledger shows ${fm(S.bal.cash)} in the bank and ${fm(S.bal.ar)} owed by customers.`, stockroom: S.kits ? `${S.kits} kits on hand.` : 'No kits waiting on the shelves.', production: S.crates ? `${S.crates} crates built and waiting for delivery.` : 'The bench is idle.', dispatch: 'The van is parked and ready.' };
  talk(owner(loc), 'normal', info[loc], '', { loc });
}
function commit(type) {
  const before = { ...S.bal }; const r = dispatch(type); if (!r || r.err) return;
  render(before);
  const msg = {
    confirmCapital: ['priya', 'happy', 'Deposited. Cash and contributed equity both rose by $50,000. The two sides of the balance sheet always move together.', 'office'],
    buyMaterials: ['maya', 'happy', 'Kits are on the pallet. Cash fell to $44,000 and inventory rose to $6,000. Profit is still zero.', 'stockroom'],
    manufacture: ['mateo', 'happy', 'Week done: 200 crates built and stacked at dispatch. It is day 7. Same $6,000 of inventory, now ready to sell.', 'production'],
    ship: ['elena', 'happy', 'Shipment confirmed! We booked $13,000 of sales and $7,000 of profit. The bank balance has not moved: that money is in receivables until day 37.', 'dispatch'],
  }[type];
  if (type === 'ship') document.querySelector('.van')?.classList.add('drive');
  talk(msg[0], msg[1], msg[2], `<div class="acts"><button class="btn go" id="dA">Next</button></div>`, { loc: msg[3], bind: () => { $('dA').onclick = () => openGuide(); } });
}
function narrate(ev) {
  const next = `<div class="acts"><button class="btn go" id="dA">Next</button></div>`, bind = { bind: () => { $('dA').onclick = () => openGuide(); } };
  if (ev.dir === 'deliver') { document.querySelector('.van')?.classList.add('drive'); return talk('elena', 'happy', `${ev.label} done and invoiced. Northfield pays ${E.CH2.terms} days from today.`, next, bind); }
  if (ev.dir === 'in') { coins(); return talk('priya', 'happy', `${ev.label}: ${fm(ev.amt)} arrived. Cash is now ${fm(S.bal.cash)}.`, next, bind); }
  if (ev.acct === 'ap') return talk('maya', 'normal', `We paid ${E.CH2.supplier} ${fm(ev.amt)} for the kits. Cash is ${fm(S.bal.cash)}.`, next, bind);
  if (S.chapter === 2 && S.bal.cash < CH2.floor) return talk('priya', 'concerned', `${ev.label} paid. Cash is ${fm(S.bal.cash)}, below our ${fm(CH2.floor)} floor.`, next, bind);
  if (ev.acct === 'payroll' && S.chapter === 1) return talk('priya', 'normal', `Payroll of $2,000 went out on day 14. Cash is now ${fm(S.bal.cash)} and profit is ${fm(E.profit(S))}.`, next, bind);
  return talk('priya', 'normal', `${ev.label} paid on day ${S.day}. Cash is ${fm(S.bal.cash)}.`, next, bind);
}
function advance() {
  const before = { ...S.bal }; const r = dispatch('advance'); if (!r || r.err) return; render(before);
  if (r.info.stop === 'unpaid') return talk('priya', 'panicked', `We cannot cover ${r.info.ev.label} today. The calendar stops here.`);
  if (S.chapter === 1 && r.info.ev?.dir === 'in') { coins(); return talk('priya', 'happy', `Harbor Greens paid in full. Receivables went from $13,000 to zero and cash rose to ${fm(S.bal.cash)}. Profit did not change today: it was earned on day 7.`, `<div class="links"><button data-card="cash">See the cash forecast</button></div><div class="acts"><button class="btn go" id="dA">Next</button></div>`, { bind: () => { $('dA').onclick = () => openGuide(); } }); }
  narrate(r.info.ev);
}
function fastForward() {
  const before = { ...S.bal }; const r = dispatch('fastForward'); if (!r || r.err) return; render(before);
  talk('priya', S.bal.cash >= CH2.floor ? 'happy' : 'concerned', `Order complete on day ${S.day}. Cash is ${fm(S.bal.cash)}; the lowest point is marked on the forecast.`, `<div class="acts"><button class="btn go" id="dA">Next</button></div>`, { bind: () => { $('dA').onclick = () => openGuide(); } });
}
function coins() { const [x, y] = [PROPS.van.x, PROPS.van.y - .08]; let h = ''; for (let i = 0; i < 7; i++) h += `<img class="coin pix" src="img/icons/cash.webp" alt="" style="left:${(x + i * .01) * 100}%;top:${(y - i * .01) * 100}%;animation-delay:${i * .1}s">`; $('props').insertAdjacentHTML('beforeend', h); }

/* ================= chapter 1 concept checks ================= */
function askWhere(extra = '') {
  const t = `Payroll is paid and cash is ${fm(S.bal.cash)}. Harbor Greens still owes us $13,000. Where in the workshop is that money recorded? Click the spot in the workshop.`;
  talk('priya', 'normal', t, extra);
}
function answerWhere(loc) {
  const ok = loc === 'office'; dispatch('check', { key: 'where', correct: ok }); render();
  if (!ok) { const hint = { stockroom: 'The stockroom holds goods we have not sold yet. Those crates are gone.', production: 'The bench turns kits into crates. Nothing owed to us lives there.', dispatch: 'Dispatch shipped the crates, but the record of what the customer owes is paperwork.' }[loc]; return askWhere(`<div class="fb bad">${esc(hint)} Try again.</div>`); }
  talk('priya', 'happy', '', `<div class="fb">Right: invoice INV-001 sits in the office files. It is an asset called accounts receivable. It is real and it already counts toward profit, but you cannot pay wages with it yet.</div><div class="acts"><button class="btn go" id="dA">Next</button></div>`, { bind: () => { $('dA').onclick = () => openGuide(); } });
}
function askLate(extra = '') {
  const c = S.checks.late;
  if (c?.stage === 1) {
    return talk('priya', 'normal', '', `${extra}<p>New question. Harbor Greens pays on day 47 instead of day 37. What would the bank balance be on day 40?</p><div class="numin"><label for="qN">Cash on day 40, $</label><input id="qN" inputmode="numeric" autocomplete="off" placeholder="e.g. 50000"><button class="btn go" id="qGo">Check</button></div><div class="links"><button data-card="cash">Look at the dotted day-47 line</button></div>`,
      { overlay: true, bind: () => { const go = () => { const v = parseNum($('qN').value, '$'); if (!(Math.abs(v - 41000) <= 410)) return askLate(`<div class="fb bad">Not quite. List what has happened by day 40: deposits, kits, payroll and rent. The customer’s $13,000 has not arrived yet.</div>`); dispatch('check', { key: 'late', correct: true }); finishLate('Yes: $41,000. Same profit, but $13,000 stays tied up in receivables for ten more days.'); }; $('qGo').onclick = go; $('qN').onkeydown = e => { if (e.key === 'Enter') go(); }; } });
  }
  const opts = [['a', 'Sales and profit for the order fall.', false], ['b', 'Cash arrives later, and receivables stay on the books ten days longer. Sales and profit are unchanged.', true], ['c', 'Inventory goes back up until the customer pays.', false], ['d', 'Both profit and cash drop immediately.', false]];
  talk('priya', 'normal', '', `${extra}<p>Suppose Harbor Greens had paid ten days later, on day 47. Which line changes?</p><div class="opts">${opts.map(o => `<button data-o="${o[0]}">${esc(o[1])}</button>`).join('')}</div><button class="btn" id="cfB" aria-pressed="${ui.cf}">${ui.cf ? 'Hide' : 'Show'} the day-47 line on the forecast</button>`,
    { overlay: true, bind: () => { document.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => { const o = opts.find(x => x[0] === b.dataset.o); dispatch('check', { key: 'late', correct: o[2] }); if (o[2]) return finishLate('Exactly. The sale was earned when the crates shipped on day 7. Paying later only moves the day cash arrives.'); ui.cf = true; render(); askLate(`<div class="fb bad">Not quite. Sales and profit were recorded on day 7, when the crates shipped. On the forecast, only the cash line moves, and receivables stay at $13,000 ten days longer.</div>`); }; }); $('cfB').onclick = () => { ui.cf = !ui.cf; render(); askLate(); if (ui.cf) openCard('cash'); }; } });
}
function finishLate(t) { ui.cf = true; render(); talk('priya', 'happy', '', `<div class="fb">${esc(t)}</div><div class="acts"><button class="btn go" id="dA">Next</button></div>`, { overlay: true, bind: () => { $('dA').onclick = () => { ui.cf = false; openGuide(); }; } }); }

/* ================= chapter 2: decision and concept check ================= */
function decideOrder() {
  const ps = Object.keys(E.ORDER_OPTIONS).map(o => E.previewOrder(S, o));
  const card = p => `<button class="optc" data-opt="${p.opt}"><b>${esc(E.ORDER_OPTIONS[p.opt])}</b><span class="m"><span>Profit vs declining <b>${fms(p.contribution)}</b></span><span>Cash low point <b class="${p.low < CH2.floor ? 'bad' : ''}">${fm(p.low)}</b> on day ${p.lowDay}</span><span>If Northfield pays 14 days late <b class="${p.lateLow < CH2.floor ? 'bad' : ''}">${fm(p.lateLow)}</b></span></span></button>`;
  talk('elena', 'normal', 'Pick how we take the order. Figures come from the forecast engine; nothing is committed until you choose.',
    `<p class="note">How the board scores this: up to 50 for profit relative to the best option, 30 if cash never falls below our ${fm(CH2.floor)} floor, 20 if it still holds when Northfield pays 14 days late.</p><div class="opt">${ps.map(card).join('')}</div>`,
    { loc: 'office', wide: true, overlay: true, bind: () => document.querySelectorAll('[data-opt]').forEach(b => { b.onclick = () => confirmOrder(b.dataset.opt); }) });
}
function confirmOrder(opt) {
  talk('elena', 'normal', `Confirm: ${E.ORDER_OPTIONS[opt]}?`, `<div class="acts"><button class="btn go" id="dC">Sign it</button><button class="btn" id="dN">Go back</button></div>`, { overlay: true, wide: true, bind: () => {
    $('dN').onclick = () => decideOrder();
    $('dC').onclick = () => {
      const before = { ...S.bal }; const r = dispatch('chooseOrder', { opt }); if (!r || r.err) return; render(before);
      const react = { deposit: ['priya', 'happy', `The deposit is in: cash is ${fm(S.bal.cash)} and the forecast stays above our floor all the way through.`], full: ['priya', 'concerned', 'Signed. The forecast dips below our $10,000 floor before Northfield pays. Watch payroll weeks closely.'], staged: ['priya', 'concerned', 'Two lots. The first payment helps, but the forecast still dips below our floor around day 98.'], decline: ['elena', 'concerned', 'We passed. Cash is safe, but Northfield will buy from someone else.'] }[opt];
      talk(react[0], react[1], react[2], `<div class="links"><button data-card="cash">See the cash forecast</button></div><div class="acts"><button class="btn go" id="dA">Next</button></div>`, { bind: () => { $('dA').onclick = () => openGuide(); } });
    };
  } });
}
function askWhy(extra = '') {
  const c = S.checks.c2why;
  if (c?.stage === 1) {
    return talk('priya', 'normal', '', `${extra}<p>Northfield pays in 45 days. If they paid in 30 days instead, how many days shorter would our cash cycle be?</p><div class="numin"><label for="qN">Days shorter</label><input id="qN" inputmode="numeric" autocomplete="off"><button class="btn go" id="qGo">Check</button></div>`,
      { overlay: true, bind: () => { const go = () => { const v = parseNum($('qN').value, 'days'); if (!(Math.abs(v - 15) <= .5)) return askWhy(`<div class="fb bad">Only the collection period changes: from 45 days to 30.</div>`); dispatch('check', { key: 'c2why', correct: true }); render(); talk('priya', 'happy', '', `<div class="fb">15 days. Shorter collection means less cash tied up in receivables.</div><div class="acts"><button class="btn go" id="dA">Next</button></div>`, { overlay: true, bind: () => { $('dA').onclick = () => openGuide(); } }); }; $('qGo').onclick = go; $('qN').onkeydown = e => { if (e.key === 'Enter') go(); }; } });
  }
  const opts = [['a', 'Kits and wages are paid weeks before the customer pays, so a bigger order ties up more cash in inventory and receivables.', true], ['b', 'Profitable orders always lose money at first.', false], ['c', 'The bank requires a loan for any order over $50,000.', false]];
  talk('priya', 'normal', '', `${extra}<p>Northfield was profitable from day one. Why could an order like this still need outside money?</p><div class="opts">${opts.map(o => `<button data-o="${o[0]}">${esc(o[1])}</button>`).join('')}</div>`,
    { overlay: true, bind: () => document.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => { const o = opts.find(x => x[0] === b.dataset.o); dispatch('check', { key: 'c2why', correct: o[2] }); render(); if (o[2]) return talk('priya', 'happy', '', `<div class="fb">Exactly. Faster asset growth needs financing before the profit turns into cash.</div><div class="acts"><button class="btn go" id="dA">Next</button></div>`, { overlay: true, bind: () => { $('dA').onclick = () => openGuide(); } }); askWhy(`<div class="fb bad">Not quite. The profit is real; the problem is timing. Cash goes out for kits and wages before Northfield pays.</div>`); }; }) });
}

/* ================= workbook: guided and independent ================= */
const wb = { ex: null, variant: null, mode: null, i: 0, answers: {}, steps: {}, fresh: null, done: false, last: null };
function pickVariant(ex, avoid) {
  const v = save.views[ex.id];
  if (v && !avoid) return v;
  const pool = ex.variants.map(x => x.id).filter(id => id !== avoid);
  let h = 0; for (const ch of save.runId + ex.id + (avoid || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const pick = pool[h % pool.length];
  save.views[ex.id] = pick; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ }
  return pick;
}
function openWorkbook(id, opts = {}) {
  const ex = EXERCISES[id];
  Object.assign(wb, { ex, variant: opts.variant || pickVariant(ex), mode: opts.mode || ex.stage, i: 0, answers: {}, steps: {}, fresh: null, done: false, last: null });
  ui.dlg = null; renderDlg(); $('wbox').classList.remove('bvmode');
  $('wb').hidden = false; renderWB();
}
function closeWB() { $('wb').hidden = true; render(); }
function exhibitHTML(ex, v, hl = []) {
  return ex.exhibit(v.d).tables.map(t => `<table class="xt"><caption>${esc(t.title)}</caption><thead><tr>${t.cols.map(c => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(([label, k, ...vals]) => `<tr><td>${esc(label)}</td>${vals.map(x => `<td class="num${hl.includes(k) ? ' hl' : ''}">${typeof x === 'number' ? x.toLocaleString('en-US') : esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`).join('');
}
function tools(ex) {
  return `<button class="btn" id="wFB">Formula Book</button><span class="calc"><label for="wCalc" class="note">Calculator</label><input id="wCalc" placeholder="365*1110/20240" autocomplete="off"><b id="wCalcR" aria-live="polite"></b></span><button class="btn" id="wSP" aria-expanded="false">Scratchpad</button>`;
}
function bindTools(ex) {
  $('wFB').onclick = () => formulaBook(ex.formulas);
  $('wCalc').oninput = () => { $('wCalcR').textContent = calc($('wCalc').value); };
  $('wSP').onclick = () => { const p = $('wPad'); p.hidden = !p.hidden; $('wSP').setAttribute('aria-expanded', !p.hidden); if (!p.hidden) p.focus(); };
  $('wPad').oninput = () => { save.notes = $('wPad').value; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ } };
}
/** Arithmetic only: numbers, + − × ÷, ^, %, parentheses. No eval. */
function calc(expr) {
  const t = String(expr).replace(/[×x]/g, '*').replace(/÷/g, '/').replace(/[,\s]/g, '').replace(/[−–]/g, '-');
  if (!t) return '';
  let i = 0;
  const peek = () => t[i], eat = c => (t[i] === c ? (i++, true) : false);
  function num() { const m = /^\d*\.?\d+(e-?\d+)?/i.exec(t.slice(i)); if (!m) throw 0; i += m[0].length; let v = +m[0]; if (eat('%')) v /= 100; return v; }
  function atom() { if (eat('-')) return -atom(); if (eat('+')) return atom(); if (eat('(')) { const v = add(); if (!eat(')')) throw 0; return v; } return num(); }
  function pow() { const b = atom(); return eat('^') ? b ** pow() : b; }
  function mul() { let v = pow(); for (;;) { if (eat('*')) v *= pow(); else if (eat('/')) v /= pow(); else return v; } }
  function add() { let v = mul(); for (;;) { if (eat('+')) v += mul(); else if (peek() === '-') { i++; v -= mul(); } else return v; } }
  try { const v = add(); if (i !== t.length || !Number.isFinite(v)) return ''; return '= ' + (+v.toFixed(6)).toLocaleString('en-US', { maximumFractionDigits: 6 }); } catch { return ''; }
}
function renderWB() {
  const ex = wb.ex, v = variantOf(ex, wb.variant), p = PEOPLE[ex.who];
  const guidedish = ex.stage === 'guided';
  const items = itemsOf(ex, wb.variant);
  const hl = guidedish ? (items[wb.i]?.cells || []) : wb.mode === 'guided' ? items.flatMap(x => x.cells || []) : [];
  $('wbox').innerHTML = `<header class="wh"><img src="${face(ex.who)}" alt=""><div><h2 id="wbT">${esc(ex.title)}<span class="badge ${ex.stage === 'guided' || wb.mode === 'guided' ? 'guided' : 'independent'}">${ex.stage === 'guided' ? 'Guided' : wb.mode === 'guided' ? 'Guided retry' : ex.stage === 'transfer' ? 'Transfer project' : 'Independent project'}</span></h2><div class="note">${esc(p.short)} · ${esc(ex.intro)}</div></div><div class="sp"><button class="btn" id="wX">Close</button></div></header>
    <div class="wbody"><section class="wx" aria-label="Exhibits">${exhibitHTML(ex, v, hl)}<textarea class="scratch" id="wPad" hidden aria-label="Scratchpad">${esc(save.notes || '')}</textarea></section><section class="wq" id="wq" aria-label="${guidedish ? 'Steps' : 'Deliverables'}"></section></div>
    <footer class="wf">${tools(ex)}</footer>`;
  $('wX').onclick = closeWB; bindTools(ex);
  if (guidedish) renderGuided(items); else if (wb.done) renderResults(items); else renderIndependent(items);
}
/* guided steps: worked step, then the player does each next step; hint after one miss, worked solution and a fresh question after two */
const UNIT_LABEL = { '%': 'Answer (%)', days: 'Answer (days)', '$000': 'Answer ($000)', $: 'Answer ($)', ps: 'Answer ($ a share)', beta: 'Answer (beta)', x: 'Answer (×)', n: 'Answer' };
function inputFor(it, id, value = '') {
  if (it.kind === 'num') return `<div class="row"><label for="${id}">${esc(UNIT_LABEL[it.unit] || 'Answer')}</label><input type="text" id="${id}" inputmode="decimal" autocomplete="off" value="${esc(value)}"></div>`;
  if (it.kind === 'choice') return `<div role="radiogroup" aria-label="${esc(it.label)}">${it.options.map((o, i) => `<label class="chk"><input type="radio" name="${id}" value="${i}"${String(value) === String(i) ? ' checked' : ''}>${esc(o)}</label>`).join('')}</div>`;
  if (it.kind === 'classify') return it.items.map(([lab], i) => `<div class="row"><label for="${id}-${i}" style="min-width:12em">${esc(lab)}</label><select id="${id}-${i}"><option value="">Choose…</option>${it.options.map(o => `<option>${esc(o)}</option>`).join('')}</select></div>`).join('');
  if (it.kind === 'picks') return `<fieldset style="border:0;padding:0;margin:0"><legend class="note">Choose ${it.answer.length}</legend>${it.options.map(([k, l]) => `<label class="chk"><input type="checkbox" name="${id}" value="${k}"${Array.isArray(value) && value.includes(k) ? ' checked' : ''}>${esc(l)}</label>`).join('')}</fieldset>`;
  return '';
}
function readInput(it, id) {
  if (it.kind === 'num') return parseNum($(id)?.value, it.unit, it.answer);
  if (it.kind === 'choice') { const c = document.querySelector(`input[name="${id}"]:checked`); return c ? +c.value : null; }
  if (it.kind === 'classify') return it.items.map((_, i) => $(`${id}-${i}`).value);
  if (it.kind === 'picks') return [...document.querySelectorAll(`input[name="${id}"]:checked`)].map(x => x.value);
  return null;
}
const answerText = it => it.kind === 'num' ? fmtNum(it.answer, it.unit) : it.kind === 'choice' ? it.options[it.answer] : it.kind === 'classify' ? it.items.map(([l, w]) => `${l}: ${w}`).join('; ') : it.kind === 'picks' ? it.answer.map(k => it.options.find(o => o[0] === k)[1]).join(' and ') : '';
function renderGuided(items) {
  const q = $('wq');
  while (items[wb.i]?.worked) { wb.answers[items[wb.i].id] = items[wb.i].answer; wb.i++; }
  const doneSteps = items.slice(0, wb.i).map(it => `<div class="step ${it.worked ? 'wk' : 'ok'}"><h3>${it.worked ? 'Worked example · ' : '✓ '}${esc(it.label)}</h3>${it.formula ? `<div class="fcard">${esc(it.formula)}${it.sub ? `\n= ${esc(it.sub)}` : ''}</div>` : ''}<div><b>${esc(answerText(it))}</b> · ${esc(it.explain || '')}</div></div>`).join('');
  const it = items[wb.i];
  if (!it) {
    q.innerHTML = doneSteps + `<div class="step now"><h3>Worksheet complete</h3><p>You can reopen the Formula Book any time. Next time you meet this skill, you will do it on your own.</p><div class="acts"><button class="btn go" id="wDone">Finish</button></div></div>`;
    $('wDone').onclick = () => {
      const r = dispatch('exGuided', { ex: wb.ex.id, variant: wb.variant, answers: wb.answers, steps: wb.steps }); if (!r || r.err) return;
      $('wb').hidden = true; render();
      talk(wb.ex.who, 'happy', 'Worksheet done. That pattern is on the exam, and you have now done it once with help.', `<div class="acts"><button class="btn go" id="dA">Next</button></div>`, { bind: () => { $('dA').onclick = () => openGuide(); } });
    };
    q.querySelector('.step.now')?.scrollIntoView({ block: 'nearest' }); return;
  }
  const st = (wb.steps[it.id] ??= { tries: 0, revealed: false });
  let help = '';
  if (wb.fresh) help = `<div class="fb">Worked solution: <b>${esc(answerText(it))}</b>${it.sub ? ` (${esc(it.sub)})` : ''}. ${esc(it.explain || '')}</div><p><b>Fresh question:</b> ${esc(it.fresh.q)}</p>${inputFor({ kind: 'num', unit: it.fresh.unit }, 'wFresh')}<div class="acts"><button class="btn go" id="wFr">Check</button></div>`;
  else {
    if (st.tries === 1) help = `<div class="fb bad">${esc(it.hint || 'Look again at the highlighted numbers.')}</div>`;
    if (st.tries >= 2) help = `<div class="fb bad">Here is the formula with the numbers in it: ${esc(it.sub || '')}</div><button class="btn" id="wReveal">Show the worked solution</button>`;
  }
  q.innerHTML = doneSteps + `<div class="step now"><h3>Step ${items.filter(x => !x.worked).indexOf(it) + 1}: ${esc(it.label)}</h3>${it.formula ? `<div class="fcard">${esc(it.formula)}</div>` : ''}${it.cells?.length ? '<p class="note">The numbers you need are highlighted in the exhibit.</p>' : ''}${wb.fresh ? '' : inputFor(it, 'wIn') + `<div class="acts"><button class="btn go" id="wChk">Check</button></div>`}${help}</div>`;
  q.querySelector('.step.now').scrollIntoView({ block: 'nearest' });
  const next = () => { wb.fresh = null; wb.i++; renderWB(); };
  if ($('wChk')) {
    const go = () => {
      const got = readInput(it, 'wIn');
      if (itemOk(it, got)) { wb.answers[it.id] = got; st.tries++; next(); return; }
      st.tries++; renderWB();
    };
    $('wChk').onclick = go; if ($('wIn')) $('wIn').onkeydown = e => { if (e.key === 'Enter') go(); }; $('wIn')?.focus?.();
  }
  if ($('wReveal')) $('wReveal').onclick = () => { st.revealed = true; wb.answers[it.id] = it.answer; if (it.fresh) { wb.fresh = true; renderWB(); } else next(); };
  if ($('wFr')) $('wFr').onclick = () => {
    const got = parseNum($('wFresh').value, it.fresh.unit, it.fresh.answer);
    const ok = itemOk({ kind: 'num', unit: it.fresh.unit, answer: it.fresh.answer }, got);
    q.querySelector('.step.now').insertAdjacentHTML('beforeend', `<div class="fb${ok ? '' : ' bad'}">${ok ? 'Yes.' : 'The answer is'} ${esc(fmtNum(it.fresh.answer, it.fresh.unit))}.</div><div class="acts"><button class="btn go" id="wNx">Continue</button></div>`);
    $('wFr').disabled = true; $('wNx').onclick = next;
  };
}
/* independent project: deliverables, no feedback until submit */
function renderIndependent(items) {
  const ex = wb.ex, assist = wb.mode === 'guided';
  $('wq').innerHTML = `<div class="step"><h3>Deliverables</h3><ol>${ex.deliverables.map(d => `<li>${esc(d)}</li>`).join('')}</ol><p class="note">${assist ? 'Guided retry: formulas are shown and you can check each answer. Your first independent attempt stays on record.' : 'Open book: use the Formula Book, calculator and scratchpad. Feedback and the worked solution appear after you submit.'}</p></div>
    ${items.map(it => `<div class="step" id="st-${it.id}"><h3>${esc(it.label)} <span class="note">(${it.pts} pts)</span></h3>${assist && it.formula ? `<div class="fcard">${esc(it.formula)}</div>` : ''}${inputFor(it, 'f-' + it.id, wb.answers[it.id] ?? '')}${assist ? `<div class="acts"><button class="btn" data-ck="${it.id}">Check this</button><span id="ck-${it.id}" aria-live="polite"></span></div>` : ''}</div>`).join('')}
    <div class="acts"><button class="btn go" id="wSub">Submit ${assist ? 'guided retry' : 'project'}</button><span class="err" id="wErr"></span></div>`;
  document.querySelectorAll('[data-ck]').forEach(b => { b.onclick = () => { const it = items.find(x => x.id === b.dataset.ck); const ok = itemOk(it, readInput(it, 'f-' + it.id)); $('ck-' + it.id).innerHTML = ok ? '<span class="ok-t">Correct</span>' : `<span class="no-t">Not yet.</span> ${esc(it.sub ? 'Try: ' + it.sub : '')}`; }; });
  $('wSub').onclick = () => {
    const answers = {}; for (const it of items) answers[it.id] = readInput(it, 'f-' + it.id);
    const missing = items.filter(it => answers[it.id] == null || (typeof answers[it.id] === 'number' && !Number.isFinite(answers[it.id])) || (Array.isArray(answers[it.id]) && !answers[it.id].length));
    if (missing.length) { $('wErr').textContent = `Answer every deliverable first (${missing.length} left).`; return; }
    const pickBad = items.find(it => it.kind === 'picks' && answers[it.id].length !== it.answer.length);
    if (pickBad) { $('wErr').textContent = `Choose exactly ${pickBad.answer.length} for “${pickBad.label}”.`; return; }
    wb.answers = answers;
    const r = dispatch('exSubmit', { ex: ex.id, variant: wb.variant, answers, mode: assist ? 'guided' : 'independent' }); if (!r || r.err) return;
    wb.done = true; wb.last = r.info.grade; renderWB();
  };
}
function renderResults(items) {
  const g = wb.last, ex = wb.ex, rec = S.ex[ex.id];
  const show = (it, got) => got == null ? '—' : it.kind === 'num' ? fmtNum(got, it.unit) : it.kind === 'choice' ? it.options[got] : it.kind === 'picks' ? got.map(k => it.options.find(o => o[0] === k)?.[1] || k).join(', ') : String(got);
  $('wq').innerHTML = `<div class="step"><h3>Score: ${g.score} / ${g.max}</h3><p class="note">First attempt: ${rec.first ?? '—'} · Best: ${rec.best ?? '—'}. ${g.score >= 70 ? `That counts as ${ex.stage} on the learning map.` : `${ex.stage === 'transfer' ? 'Transfer' : 'Independent'} credit needs 70. Try new numbers${ex.stage === 'transfer' ? '' : ', or take a guided retry first'}.`}</p></div>
    <table class="res-t"><thead><tr><th>Deliverable</th><th>You</th><th>Worked solution</th></tr></thead><tbody>${items.map(it => { const row = g.rows.find(r => r.id === it.id); return `<tr><td>${esc(it.label)}<br><span class="${row.ok ? 'ok-t' : 'no-t'}">${row.ok ? '✓' : '✗'} ${Math.round(row.pts * 10) / 10}/${row.max}${row.via ? ' · ' + row.via : ''}</span></td><td>${esc(show(it, row.got))}</td><td>${esc(answerText(it))}${it.formula ? `<div class="fcard">${esc(it.formula)}${it.sub ? `\n= ${esc(it.sub)}` : ''}</div>` : ''}${it.explain ? `<div class="note">${esc(it.explain)}</div>` : ''}</td></tr>`; }).join('')}</tbody></table>
    <div class="acts" style="margin-top:10px"><button class="btn go" id="wCont">Back to the workshop</button><button class="btn" id="wNew">Try again with new numbers</button>${ex.stage === 'transfer' ? '' : '<button class="btn" id="wGR">Guided retry</button>'}</div>`;
  $('wCont').onclick = () => { $('wb').hidden = true; render(); talk(ex.who, g.score >= 70 ? 'happy' : 'normal', ex.id === 'i1-northfield' ? (g.score >= 70 ? 'Solid analysis. I will use your read on Northfield when we answer them.' : 'Thanks. The worked solution is in your log; we can still decide on the order.') : (g.score >= 70 ? 'Solid work. That skill now counts on your learning map.' : 'Thanks. Study the worked solution; you can try new numbers from the learning map any time.'), `<div class="acts"><button class="btn go" id="dA">Next</button></div>`, { bind: () => { $('dA').onclick = () => openGuide(); } }); };
  $('wNew').onclick = () => openWorkbook(ex.id, { variant: pickVariant(ex, wb.variant), mode: ex.stage });
  if ($('wGR')) $('wGR').onclick = () => openWorkbook(ex.id, { variant: pickVariant(ex, wb.variant), mode: 'guided' });
}
function formulaBook(focus = []) {
  const cards = FORMULAS.slice().sort((a, b) => (focus.includes(b.id) ? 1 : 0) - (focus.includes(a.id) ? 1 : 0));
  modal(`<h2 id="mTitle">Formula Book</h2><p class="note">General examples only, never the case in front of you. No penalty for looking.</p><label class="note" for="fbQ">Search</label> <input id="fbQ" style="font-size:16px;min-height:40px;padding:4px 8px;border:2px solid var(--line);border-radius:8px">
    <div id="fbL">${cards.map(c => `<div class="step" data-t="${esc((c.title + ' ' + c.f + ' ' + c.when).toLowerCase())}"><h3>${esc(c.title)}</h3><div class="fcard">${esc(c.f)}</div><p>${esc(c.when)}</p><p class="note">Example: ${esc(c.ex)}</p></div>`).join('')}</div>`,
  () => { $('fbQ').oninput = () => { const q = $('fbQ').value.toLowerCase(); document.querySelectorAll('#fbL .step').forEach(d => { d.hidden = q && !d.dataset.t.includes(q); }); }; });
}

/* ================= scene ================= */
function drawScene() {
  const s = S, g = guide(s) || {};
  const building = s.chapter === 2 && s.crates > 0, later = s.chapter >= 3 && s.co, big = later && s.co.demand > 200;
  const show = { bench: true, benchCrate: s.chapter === 1 && s.flags.bought && !s.flags.built || later, rack: s.chapter >= 2, kits: s.kits > 0 || later, stackA: s.crates > 0 || later, stackB: s.crates > 0 || later, stackC: s.crates > 0 || later, stackD: building && s.crates >= 1000 || big, stackE: building && s.crates >= 1000 || big || (later && s.co.fleet > 0), van: true };
  $('props').innerHTML = Object.entries(PROPS).map(([k, p]) => `<img class="prop pix${k === 'van' ? ' van' : ''}${show[k] ? '' : ' off'}" src="img/props/${p.src}.webp" alt="" style="left:${p.x * 100}%;top:${p.y * 100}%;width:${p.w * 100}%">`).join('');
  const openInv = s.invoices.filter(i => i.status === 'open').length;
  const sub = later ? { office: 'books, bank and board', stockroom: `${s.co.demand} crates a week`, production: `capacity ${s.co.cap}${s.co.outCap ? ' + ' + s.co.outCap : ''} a week`, dispatch: s.co.fleet ? `${s.co.fleet} rental crates` : 'deliveries' } : { office: openInv ? `${openInv} open invoice${openInv > 1 ? 's' : ''}` : 'books and bank', stockroom: s.kits ? s.kits + ' kits' : 'no kits', production: s.crates ? `${s.crates} crates` : 'idle', dispatch: s.crates ? 'loading' : (s.flags.shipped ? 'van ready' : 'empty') };
  $('hots').innerHTML = Object.entries(SCENE.anchors).map(([k, [x, y]]) => `<button class="hs${g.loc === k ? ' hl' : ''}" data-loc="${k}" style="left:${x * 100}%;top:${y * 100}%" aria-label="${esc(LOCS[k].name + ', ' + sub[k])}"><img class="ico pix" src="img/icons/${LOCS[k].icon}.webp" alt=""><span>${LOCS[k].name}<small>${esc(sub[k])}</small></span></button>`).join('');
  $('hots').querySelectorAll('[data-loc]').forEach(x => { x.onclick = () => clickLoc(x.dataset.loc); });
}

/* ================= forecast chart ================= */
function windowDays() { const start = Math.max(0, S.day - 14); return [start, start + 70]; }
function seriesActual(s) {
  const byDay = {}; for (const t of s.txns) for (const l of t.lines) if (l.a === 'cash') byDay[t.day] = (byDay[t.day] || 0) + (l.dr || 0) - (l.cr || 0);
  const out = []; let c = 0; for (let d = 0; d <= s.day; d++) { c += byDay[d] || 0; out.push([d, c]); } return out;
}
function seriesForecast(s, to) { const f = JSON.parse(JSON.stringify(s)), out = [[s.day, s.bal.cash]]; for (let d = s.day + 1; d <= to; d++) { if (!f.unpaid.length) E.settleTo(f, d); out.push([d, f.bal.cash]); } return out; }
function cfSeries() { const p = []; let c = 0; const ev = { 0: C(44000), 14: -CH1.payroll, 21: -CH1.rent, 47: CH1.kits * CH1.price }; for (let d = 0; d <= 70; d++) { c += ev[d] || 0; p.push([d, c]); } return p; }
function drawTL() {
  const sv = $('tlSvg'); if (!sv) return; const W = sv.clientWidth, H = sv.clientHeight; if (!W) return;
  const [d0, d1] = windowDays(), m = { l: 44, r: 8, t: 16, b: 20 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
  const act = seriesActual(S).filter(p => p[0] >= d0), fc = seriesForecast(S, d1);
  const all = [...act, ...fc].map(p => p[1]); const max = Math.max(C(60000), ...all) * 1.05, min = Math.min(0, ...all);
  const X = d => m.l + (d - d0) / (d1 - d0) * iw, Y = v => m.t + ih - (v - min) / (max - min) * ih;
  const step = a => a.map((p, i) => i ? `L${X(p[0]).toFixed(1)},${Y(a[i - 1][1]).toFixed(1)}L${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}` : `M${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('');
  let o = '';
  const ticks = [0, Math.round(max / 2 / 1e6) * 1e4, Math.round(max / 1e6) * 1e4].filter((v, i, a) => a.indexOf(v) === i);
  for (const v of ticks) { const y = Y(C(v)); o += `<line x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}" stroke="#d4d1ef"/><text x="${m.l - 5}" y="${y + 4}" text-anchor="end">${v ? '$' + Math.round(v / 1000) + 'k' : '$0'}</text>`; }
  if (S.chapter === 2) { const y = Y(CH2.floor); o += `<line x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}" stroke="#b8402a" stroke-dasharray="3 4"/><text x="${W - m.r}" y="${y - 4}" text-anchor="end">Floor $10k</text>`; }
  const stepD = iw / 5 >= 64 ? 14 : 28;
  for (let d = Math.ceil((d0 + 3) / stepD) * stepD; d <= d1 - 3; d += stepD) o += `<text x="${X(d)}" y="${H - 4}" text-anchor="middle">Day ${d}</text>`;
  if (ui.cf && S.chapter === 1) o += `<path d="${step(cfSeries().filter(p => p[0] >= d0 && p[0] <= d1))}" fill="none" stroke="#b8402a" stroke-width="3" stroke-dasharray="2 5" stroke-linecap="round"/>`;
  o += `<path d="${step(fc)}" fill="none" stroke="#14968c" stroke-width="3" stroke-dasharray="7 5"/>${act.length ? `<path d="${step(act)}" fill="none" stroke="#14968c" stroke-width="4"/>` : ''}`;
  o += `<line x1="${X(S.day)}" x2="${X(S.day)}" y1="${m.t - 4}" y2="${m.t + ih}" stroke="#262a5c" stroke-width="2"/>`;
  S.schedule.filter(e => e.dir !== 'deliver' && e.day >= d0 && e.day <= d1).forEach(e => { const x = X(e.day), y = Y(min) - 7, c = e.dir === 'in' ? '#1c7a4f' : '#b8402a'; o += `<g><title>${esc(`Day ${e.day} · ${e.label} · ${e.dir === 'in' ? '+' : '−'}${fm(e.amt)}`)}</title><rect x="${x - 5}" y="${y - 5}" width="10" height="10" transform="rotate(45 ${x} ${y})" fill="${e.status === 'done' ? c : '#fff'}" stroke="${c}" stroke-width="2"/></g>`; });
  sv.innerHTML = o;
}

/* ================= dashboard: one row of tiles, each opens a large panel ================= */
const SOON = [['Costs and fuel', 'fuel', 'Ch 2'], ['Rates and credit', 'interest', 'Ch 3'], ['Shareholders', 'shareholders', 'Ch 3'], ['Markets and valuation', 'interest', 'Ch 5']];
function sparkline() {
  const a = seriesActual(S).slice(-40), f = seriesForecast(S, S.day + 28).slice(1), pts = [...a, ...f];
  if (pts.length < 2) return '';
  const vs = pts.map(p => p[1]), lo = Math.min(...vs, 0), hi = Math.max(...vs, 1), d0 = pts[0][0], d1 = pts[pts.length - 1][0] || 1;
  const X = d => ((d - d0) / Math.max(1, d1 - d0)) * 52 + 1, Y = v => 22 - ((v - lo) / Math.max(1, hi - lo)) * 20;
  const path = arr => arr.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('');
  return `<svg class="spark" viewBox="0 0 54 24" aria-hidden="true"><path d="${path(a)}" fill="none" stroke="#14968c" stroke-width="2"/>${f.length ? `<path d="${path([a[a.length - 1] || f[0], ...f])}" fill="none" stroke="#14968c" stroke-width="1.6" stroke-dasharray="3 2"/>` : ''}</svg>`;
}
function renderTiles(before) {
  const s = S, g = guide(s) || {}, n = E.nextEvent(s), P = E.profit(s), A = E.assets(s);
  const del = s.schedule.filter(e => e.dir === 'deliver' && e.status === 'due');
  const openInv = s.invoices.filter(i => i.status === 'open');
  const ordersT = s.chapter === 1 ? (s.flags.shipped ? (openInv.length ? ['Invoices open', String(openInv.length)] : ['Orders', 'None']) : ['Orders · due day 7', '200']) : del.length ? [`Orders · due day ${del[0].day}`, String(del.reduce((x, e) => x + e.units, 0))] : openInv.length ? ['Invoices open', String(openInv.length)] : ['Orders', 'None'];
  const nextT = n ? (n.dir === 'deliver' ? [`Next · day ${n.day}`, 'Delivery'] : [`Next · day ${n.day}`, `${n.dir === 'in' ? '+' : '−'}${fm(n.amt)}`]) : ['Next payment', 'None'];
  const T = [
    ['cash', 'calendar', `Week ${Math.floor(s.day / 7) + 1}`, `Day ${s.day}`, ''],
    ['cash', 'cash', 'Bank cash', fm(s.bal.cash), sparkline(), 'bigCash'],
    ['cash', 'attention', nextT[0], nextT[1], ''],
    ['orders', 'contract', ordersT[0], ordersT[1], ''],
    ['bs', 'inventory', `Balance sheet ${A === E.claims(s) ? '✓' : '✗'}`, fm(A), ''],
    ['pl', 'interest', 'Profit', fm(P), ''],
    ['jr', 'contract', 'Journal entries', String(s.txns.length), ''],
    ['lm', 'shareholders', 'Learning map', `${E.readiness(s).done}/${E.readiness(s).total}`, ''],
  ];
  if (s.chapter >= 3 && s.co) {
    const pct = (K.yourPct(s) * 100).toFixed(1) + '%', q = s.co.quarters[s.co.quarters.length - 1];
    T.splice(2, 2, ['debt', 'interest', s.co.frozen ? 'Debt · line frozen' : 'Debt', fm(s.bal.debt), ''], ['own', 'shareholders', 'Your stake', pct, '']);
    T.splice(5, 1, ['pl', 'interest', q ? 'Last quarter EBIT' : 'Profit', q ? d$(q.ebit) : fm(P), '']);
  }
  $('tiles').innerHTML = T.map(([k, ico, label, val, extra, id, lock]) => `<button class="tile${g.card === k && !label.startsWith('Week') ? ' hl' : ''}${lock ? ' lockt' : ''}" data-card="${k}"${id ? ` id="${id}"` : ''} aria-label="${esc(label + ': ' + val + '. Open panel')}"><img class="ico pix" src="img/icons/${ico}.webp" alt=""><span><small>${esc(label)}</small><b class="num">${esc(val)}</b></span>${extra}</button>`).join('');
  $('tiles').querySelectorAll('[data-card]').forEach(b => { b.onclick = () => openCard(b.dataset.card); });
  if (before && before.cash !== s.bal.cash) $('bigCash')?.classList.add('flash');
  if (ui.card && !$('ov').hidden) openCard(ui.card, true);
}
function openCard(k, refresh) {
  const s = S, up = s.schedule.filter(e => e.status === 'due' && e.dir !== 'deliver').sort((a, b) => a.day - b.day), P = E.profit(s), A = E.assets(s), neg = v => v ? '−' + fm(v) : '$0';
  const seg = (v, c, l) => A > 0 && v > 0 ? `<div class="seg" style="height:${v / A * 100}%;background:${c}">${l}</div>` : '';
  let html = '';
  if (k === 'lm') return learningMap();
  if (k === 'cash' && s.chapter >= 3 && s.co) {
    const qs = s.co.quarters;
    html = `<h2 class="ptitle" id="mTitle">Cash and quarterly results</h2><p class="note">From Chapter 3 the calendar moves a quarter at a time: each decision is followed by 13 weeks of trading. Our minimum cash is ${d$(K.FLOOR)}.</p>
      <div class="split"><div class="scroll" style="max-height:min(52vh,420px);overflow:auto"><table class="ttab"><thead><tr><th>Quarter</th><th>Sales</th><th>EBITDA</th><th>Interest</th><th>Net income</th></tr></thead><tbody>${qs.map((q, i) => `<tr><td>Q${i + 1} · Ch ${q.ch} · day ${q.day}</td><td class="num">${d$(q.sales)}</td><td class="num">${d$(q.ebitda)}</td><td class="num">${d$(q.interest)}</td><td class="num">${d$(q.ni)}</td></tr>`).join('') || '<tr><td colspan="5">The first quarter is recorded when you commit this chapter’s decision.</td></tr>'}</tbody></table></div>
      <div><div class="lbl">Bank balance</div><div class="bal num">${fm(s.bal.cash)}</div><div class="lbl">Undrawn bank line</div><div class="bal num" style="font-size:22px">${d$(K.undrawn(s.co))}</div><div class="acts" style="margin-top:8px"><button class="btn" data-src="cash">Where the cash figure comes from</button></div></div></div>`;
  } else if (k === 'debt') {
    const ls = s.co?.loans || [];
    html = `<h2 class="ptitle" id="mTitle">Debt and covenants</h2>${ls.length ? `<table class="src"><thead><tr><th>Loan</th><th>Balance</th><th>Rate</th><th>Limit</th><th>Terms</th></tr></thead><tbody>${ls.map(l => `<tr><td>${esc(l.name)}</td><td class="num">${d$(l.bal)}</td><td class="num">${(l.rate * 100).toFixed(1)}%</td><td class="num">${d$(l.limit)}</td><td>${l.id === 'line' ? `Interest cover ≥ ${l.cov.toFixed(1)}×${s.co.frozen ? ' · <b class="bad">breached: line frozen</b>' : ''}` : 'Term loan'}</td></tr>`).join('')}</tbody></table>` : '<p>No debt. Every dollar of funding so far came from owners and profits.</p>'}
      <p class="note">Interest is deductible: each $1 of interest saves 25 cents of tax. Fixed obligations also raise the cash we need in a bad quarter.</p><button class="btn" data-src="bs">Every balance-sheet posting</button>`;
  } else if (k === 'own') {
    const tot = s.holders.reduce((a, h) => a + h.shares, 0);
    html = `<h2 class="ptitle" id="mTitle">Ownership</h2>${s.holders.length ? `<table class="src"><thead><tr><th>Holder</th><th>Shares</th><th>Stake</th></tr></thead><tbody>${s.holders.map(h => `<tr><td>${esc(h.name)}</td><td class="num">${h.shares.toLocaleString('en-US')}</td><td class="num">${(h.shares / tot * 100).toFixed(1)}%</td></tr>`).join('')}</tbody></table>
      ${s.co ? `<p>Indicative value of your stake at 6× run-rate EBITDA, less debt, plus cash: <b>${d$(K.fairPrice(s) * s.holders[0].shares)}</b>${s.co.youDivs ? `, plus ${d$(s.co.youDivs)} of dividends received` : ''}.</p>` : `<p class="note">Book value of your stake today: ${fm(E.claims(s) * s.holders[0].shares / tot - (s.bal.ap + s.bal.dep) * s.holders[0].shares / tot)}. Your stake gets a market value once an outside investor prices the company.</p>`}` : '<p>No shares issued yet. Deposit the founder capital in the office.</p>'}`;
  } else if (k === 'cash') {
    const rows = [...s.txns.filter(t => t.lines.some(l => l.a === 'cash')).map(t => [t.day, t.memo, t.lines.filter(l => l.a === 'cash').reduce((x, l) => x + (l.dr || 0) - (l.cr || 0), 0), 'Actual']), ...up.map(e => [e.day, e.label, e.dir === 'in' ? e.amt : -e.amt, 'Signed'])].sort((a, b) => a[0] - b[0]);
    let run = 0;
    html = `<h2 class="ptitle" id="mTitle">Cash forecast</h2><p class="note">Two weeks back and eight weeks ahead. Solid is what happened; dashed counts only signed items.${s.chapter === 2 ? ' The red dotted line is our $10,000 floor.' : ''}</p>
      <div class="split"><div>${ui.table ? `<div class="scroll" style="max-height:min(46vh,380px);overflow:auto"><table class="ttab"><thead><tr><th>Day</th><th>Item</th><th>Amount</th><th>Cash after</th></tr></thead><tbody>${rows.map(r => { run += r[2]; return `<tr><td>${r[0]}</td><td>${esc(r[1])} <span class="note">${r[3]}</span></td><td class="num">${fms(r[2])}</td><td class="num">${fm(run)}</td></tr>`; }).join('')}</tbody></table></div>` :
      `<div class="fig"><svg id="tlSvg" role="img" aria-label="Cash by day, actual and forecast, with dated payments"></svg></div><div class="key"><span><i></i>Actual</span><span><i class="f"></i>Forecast, signed items</span>${ui.cf && s.chapter === 1 ? '<span><i class="c"></i>If paid day 47</span>' : ''}</div>`}
      <div class="acts" style="margin-top:8px"><button class="btn" id="tlTog" aria-pressed="${ui.table}">${ui.table ? 'Show chart' : 'Show as table'}</button><button class="btn" data-src="cash">Where the cash figure comes from</button>${s.chapter === 1 && s.flags.shipped ? `<button class="btn" id="cfT" aria-pressed="${ui.cf}">${ui.cf ? 'Hide' : 'Show'} “paid on day 47”</button>` : ''}</div></div>
      <div><div class="lbl">Bank balance</div><div class="bal num">${fm(s.bal.cash)}</div><div class="lbl">Coming up</div><div class="rows">${up.length ? up.slice(0, 8).map(e => `<span class="d num">Day ${e.day}</span><span>${esc(e.label)}</span><span class="a num ${e.dir === 'in' ? 'in' : 'out'}">${e.dir === 'in' ? '+' : '−'}${fm(e.amt)}</span>`).join('') : '<span class="d" style="grid-column:1/-1">Nothing scheduled.</span>'}</div></div></div>`;
  } else if (k === 'orders') {
    const dels = s.schedule.filter(e => e.dir === 'deliver');
    html = `<h2 class="ptitle" id="mTitle">Orders and invoices</h2><div class="split"><div><h3>Customer invoices</h3>${s.invoices.length ? `<table class="src"><thead><tr><th>Invoice</th><th>Customer</th><th>Issued</th><th>Due</th><th>Amount</th><th>Status</th></tr></thead><tbody>${s.invoices.map(i => `<tr><td>${esc(i.id)}</td><td>${esc(i.customer)}</td><td>Day ${i.issued}</td><td class="num">Day ${i.due}</td><td class="num">${fm(i.amt)}</td><td class="num">${i.status === 'paid' ? 'Paid' : s.day > i.due ? `${s.day - i.due} days late` : `Due in ${i.due - s.day} days`}</td></tr>`).join('')}</tbody></table>` : '<p class="note">No invoices yet.</p>'}</div>
      <div><h3>Deliveries</h3>${dels.length ? `<div class="rows">${dels.map(e => `<span class="d num">Day ${e.day}</span><span>${esc(e.label)}</span><span class="a">${e.status === 'done' ? 'Delivered' : 'Scheduled'}</span>`).join('')}</div>` : `<p class="note">${s.chapter === 1 ? (s.flags.shipped ? '200 crates delivered on day 7.' : '200 crates for Harbor Greens, due day 7.') : 'No deliveries scheduled.'}</p>`}
      <p class="note">Receivables today: ${fm(s.bal.ar)}. Customer deposits held: ${fm(s.bal.dep)}.</p></div></div>`;
  } else if (k === 'bs') {
    html = `<h2 class="ptitle" id="mTitle">Balance sheet · day ${s.day}</h2><div class="split"><div class="bs"><div><div class="col" aria-hidden="true">${seg(s.bal.cash, '#14968c', 'Cash')}${seg(s.bal.ar, '#d08a1a', 'Receivables')}${seg(s.bal.inv, '#8a5a32', 'Inventory')}${seg(s.bal.ppe, '#4a6fa5', 'Equipment')}${seg(s.bal.acq, '#7a4a8a', 'Acquired')}</div>
      <div class="bsl"><div><span><i class="sw" style="background:#14968c"></i>Cash</span><b class="num">${fm(s.bal.cash)}</b></div><div><span><i class="sw" style="background:#d08a1a"></i>Receivables</span><b class="num">${fm(s.bal.ar)}</b></div><div><span><i class="sw" style="background:#8a5a32"></i>Inventory</span><b class="num">${fm(s.bal.inv)}</b></div>${s.bal.ppe ? `<div><span><i class="sw" style="background:#4a6fa5"></i>Equipment and fleet</span><b class="num">${fm(s.bal.ppe)}</b></div>` : ''}${s.bal.acq ? `<div><span><i class="sw" style="background:#7a4a8a"></i>Acquired business</span><b class="num">${fm(s.bal.acq)}</b></div>` : ''}<div><span>Total assets</span><b class="num">${fm(A)}</b></div></div></div>
      <div><div class="col" aria-hidden="true">${seg(s.bal.equity, '#5b4bb0', 'Owners')}${seg(Math.max(0, P - s.bal.divs - s.bal.treasury), '#262a5c', 'Retained')}${seg(s.bal.debt, '#b8402a', 'Debt')}${seg(s.bal.ap, '#9a6a00', 'Payables')}${seg(s.bal.dep, '#3a7d44', 'Deposits')}</div>
      <div class="bsl"><div><span><i class="sw" style="background:#9a6a00"></i>Payables</span><b class="num">${fm(s.bal.ap)}</b></div><div><span><i class="sw" style="background:#3a7d44"></i>Customer deposits</span><b class="num">${fm(s.bal.dep)}</b></div>${s.bal.debt ? `<div><span><i class="sw" style="background:#b8402a"></i>Debt</span><b class="num">${fm(s.bal.debt)}</b></div>` : ''}<div><span><i class="sw" style="background:#5b4bb0"></i>Contributed equity</span><b class="num">${fm(s.bal.equity)}</b></div><div><span><i class="sw" style="background:#262a5c"></i>Retained profit${s.bal.divs || s.bal.treasury ? ' after payouts' : ''}</span><b class="num">${fm(P - s.bal.divs - s.bal.treasury)}</b></div><div><span>Total claims</span><b class="num">${fm(E.claims(s))}</b></div></div></div></div>
      <div><div class="ok">Assets ${fm(A)} = claims ${fm(E.claims(s))} ${A === E.claims(s) ? '✓ balanced' : '✗ out of balance'}</div><p>Every transaction changes both sides by the same amount. Click below to see every posting behind these figures.</p><button class="btn" data-src="bs">Every balance-sheet posting</button></div></div>`;
  } else if (k === 'pl') {
    html = `<h2 class="ptitle" id="mTitle">Profit vs cash</h2><div class="split"><div><div class="pc"><div><small>Profit so far</small><b class="num">${fm(P)}</b></div><div><small>Cash from operations</small><b class="num">${fm(s.bal.cash - s.bal.equity)}</b></div></div>
      <div class="rows" style="font-size:16px"><span></span><span>Sales</span><span class="a num">${fm(s.bal.revenue)}</span><span></span><span>Cost of crates sold</span><span class="a num">${neg(s.bal.cogs)}</span><span></span><span>Payroll</span><span class="a num">${neg(s.bal.payroll)}</span><span></span><span>Rent</span><span class="a num">${neg(s.bal.rent)}</span>${s.bal.freight ? `<span></span><span>Freight</span><span class="a num">${neg(s.bal.freight)}</span>` : ''}${['opex', 'depn', 'interest', 'fees', 'tax'].filter(a => s.bal[a]).map(a => `<span></span><span>${E.ACCT[a]}</span><span class="a num">${neg(s.bal[a])}</span>`).join('')}<span></span><b>Profit</b><b class="a num">${fm(P)}</b></div></div>
      <div><p>Cash from operations leaves out the founders’ ${fm(s.bal.equity)}. The gap between profit and cash is working capital: receivables and inventory we have paid for, less payables and deposits others have given us.</p><button class="btn" data-src="pl">Every profit-and-loss posting</button></div></div>`;
  } else if (k === 'jr') {
    html = `<h2 class="ptitle" id="mTitle">Journal</h2><p class="note">Newest first. Debits equal credits in every entry.</p>${s.txns.length ? `<ul class="jr">${s.txns.slice().reverse().map(t => `<li><div class="m"><span>${esc(t.memo)}</span><span class="num">Day ${t.day}</span></div>${t.lines.map(l => `<div class="l"><span>${E.ACCT[l.a]}</span><span class="num">${l.dr ? 'Dr ' + fm(l.dr) : ''}</span><span class="num">${l.cr ? 'Cr ' + fm(l.cr) : ''}</span></div>`).join('')}</li>`).join('')}</ul>` : '<p>No transactions yet.</p>'}`;
  } else {
    html = `<h2 class="ptitle" id="mTitle">Coming online</h2><p>New panels unlock as the company grows.</p>${SOON.map(r => `<div class="lockl"><span><img class="ico pix" src="img/icons/${r[1]}.webp" alt="">${r[0]}</span><span>${r[2]}</span></div>`).join('')}`;
  }
  ui.card = k;
  modal(html, () => {
    $('modal').querySelectorAll('[data-src]').forEach(b => { b.onclick = () => { ui.card = null; source(b.dataset.src); }; });
    if ($('tlTog')) $('tlTog').onclick = () => { ui.table = !ui.table; openCard('cash'); };
    if ($('cfT')) $('cfT').onclick = () => { ui.cf = !ui.cf; openCard('cash'); };
    if ($('tlSvg')) { drawTL(); tlObserve(); }
  }, 'panel', refresh);
}
let tlRO = null; function tlObserve() { const f = document.querySelector('.fig'); if (!f) return; if (!tlRO) tlRO = new ResizeObserver(() => drawTL()); tlRO.disconnect(); tlRO.observe(f); }

/* ================= top bar, objective, toolbar ================= */
const STEPS = {
  1: [['keys', 'Open the books: deposit founder capital'], ['stock', 'Stock up: buy 200 kits'], ['make', 'Assemble the crates'], ['ship', 'Ship and invoice Harbor Greens'], ['payroll', 'Make payroll on day 14'], ['where', 'Find where the money owed is recorded'], ['rent', 'Pay rent on day 21'], ['collect', 'Collect the invoice'], ['late', 'Explain profit versus cash'], ['g1', 'Guided worksheet: your first cash cycle']],
  2: [['c2g2a', 'Guided: how deep is the dip?'], ['c2g2b', 'Guided: next year’s balance sheet'], ['c2i1', 'Project: Northfield’s credit file'], ['c2decide', 'Decide how to take the order'], ['c2run', 'Deliver and collect'], ['c2check', 'Explain the funding need']],
};
function renderTop() {
  const s = S, b = E.beat(s), list = STEPS[s.chapter] || laterSteps(s.chapter), i = list.findIndex(x => x[0] === b), g = guide(s) || {}, n = E.nextEvent(s);
  const done = b.startsWith('done');
  const open = $('objective').querySelector('details')?.open ? ' open' : '';
  $('objective').innerHTML = `<details${open}><summary><h2>${s.chapter === 1 ? 'Objective: ship your first order' : s.chapter === 2 ? 'Objective: take on Northfield safely' : 'Objective: ' + esc(K.DECISIONS[s.chapter].title.toLowerCase())}</h2><small>${done ? `All ${list.length} steps done` : `Step ${i + 1} of ${list.length}: ${esc(list[i]?.[1] || '')}`} · show all</small></summary><ol>${list.map((x, k) => `<li class="${done || k < i ? 'done' : k === i ? 'now' : ''}">${x[1]}</li>`).join('')}</ol></details>`;
  $('chapName').textContent = `Chapter ${s.chapter} · ${E.CHAPTERS[s.chapter - 1]}`;
  const can = ['payroll', 'rent', 'collect', 'c2run'].includes(b);
  $('advBtn').disabled = !can; $('advBtn').textContent = can && n ? `Advance to day ${n.day} ▶` : 'Advance ▶';
  $('advWhy').textContent = can ? n.label : (done ? 'Chapter complete' : s.chapter >= 3 ? 'A quarter passes when you commit the decision' : 'Finish the current step first');
  const speaking = ui.dlg?.who;
  $('advs').innerHTML = Object.keys(PEOPLE).map(k => { const p = PEOPLE[k], lk = lockOf(k); const nw = !lk && g.who === k && speaking !== k; return `<button class="adv${lk ? ' lock' : ''}${speaking === k ? ' on' : ''}" data-adv="${k}" aria-label="${esc(p.short + ', ' + p.role + (lk ? ', ' + lk : '') + (nw ? ', new advice' : ''))}"><img src="${face(k)}" alt="">${nw ? '<span class="new" aria-hidden="true">New</span>' : ''}<span>${esc(p.short)}</span></button>`; }).join('');
  $('advs').querySelectorAll('[data-adv]').forEach(x => { x.onclick = () => { const p = PEOPLE[x.dataset.adv], lk = lockOf(x.dataset.adv); if (lk) return talk('priya', 'normal', `${p.short} is a ${p.role.toLowerCase()}. ${lk}.`); openGuide(x.dataset.adv); }; });
}
function render(before) {
  drawScene(); renderTop(); renderTiles(before);
  const b = E.beat(S); if (ui.lastBeat !== b && !ui.dlg && $('wb').hidden) { ui.lastBeat = b; openGuide(); } ui.lastBeat = b;
}

/* ================= modals ================= */
function modal(html, bind, cls = '', quiet = false) { if (cls !== 'panel') ui.card = null; $('modal').className = 'modal' + (cls ? ' ' + cls : ''); $('modal').innerHTML = `<button class="x" id="mX" aria-label="Close">×</button>` + html; $('ov').hidden = false; $('mX').onclick = closeM; bind?.(); if (!quiet) $('mX').focus(); }
function closeM() { $('ov').hidden = true; ui.card = null; }
$('ov').onclick = e => { if (e.target.id === 'ov') closeM(); };
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!$('ov').hidden) closeM(); else if (!$('wb').hidden) closeWB(); else if (ui.dlg) { ui.dlg = null; renderDlg(); renderTop(); } });
function source(k) {
  const acc = k === 'cash' ? ['cash'] : k === 'bs' ? Object.keys(E.ACCT) : ['revenue', 'cogs', 'payroll', 'rent', 'freight', 'opex', 'depn', 'interest', 'tax', 'fees']; let run = 0;
  const rows = S.txns.flatMap(t => t.lines.filter(l => acc.includes(l.a)).map(l => { if (k === 'cash') run += (l.dr || 0) - (l.cr || 0); return `<tr><td>${t.day}</td><td>${esc(t.memo)}</td><td>${E.ACCT[l.a]}</td><td class="num">${l.dr ? fm(l.dr) : ''}</td><td class="num">${l.cr ? fm(l.cr) : ''}</td>${k === 'cash' ? `<td class="num">${fm(run)}</td>` : ''}</tr>`; }));
  modal(`<h2 id="mTitle">${k === 'cash' ? 'Where the cash figure comes from' : k === 'bs' ? 'Every balance-sheet posting' : 'Every profit-and-loss posting'}</h2><p class="note">Day, transaction and both sides of each entry. Debits equal credits in every transaction.</p><div class="scroll"><table class="src"><thead><tr><th>Day</th><th>Transaction</th><th>Account</th><th>Debit</th><th>Credit</th>${k === 'cash' ? '<th>Balance</th>' : ''}</tr></thead><tbody>${rows.join('') || '<tr><td colspan="6">No postings yet.</td></tr>'}</tbody></table></div>`);
}
function showLog() { modal(`<h2 id="mTitle">Advice log</h2><ul class="log">${save.log.slice().reverse().map(l => `<li><img src="${face(l.who)}" alt=""><span><b>${esc(PEOPLE[l.who].short)}</b>, day ${l.day}: ${esc(l.text)}</span></li>`).join('') || '<li>No advice yet.</li>'}</ul>`); }
function chapterMap() {
  const sc = E.score(save.actions);
  return `<div class="map">${E.CHAPTERS.map((c, i) => { const n = i + 1, built = n <= E.BUILT_CHAPTERS, done = n <= sc.chaptersDone, now = n === S.chapter && !done; return `<div class="ch ${done ? 'done' : now ? 'next' : 'lockd'}"><b>${n}. ${esc(c)}</b>${done ? `Complete · ${sc.outcomes[n] ?? '—'}/100` : now ? 'In progress' : built ? 'Locked' : 'Coming in a later build'}</div>`; }).join('')}</div>`;
}
function learningMap() {
  const r = E.readiness(S);
  modal(`<h2 id="mTitle">Learning map</h2><p>Every exam skill appears three times: guided, then an independent project, then an independent transfer project in a later chapter. Readiness is separate from company performance.</p>
    <div class="scroll"><table class="lm"><thead><tr><th>Skill cluster</th>${STAGES.map(s => `<th>${s[0].toUpperCase() + s.slice(1)}</th>`).join('')}</tr></thead><tbody>${CLUSTERS.map(([id, name, where]) => `<tr><td>${esc(name)}</td>${STAGES.map((st, i) => `<td class="${r.map[id][st] ? 'y' : 'n'}">${r.map[id][st] ? '✓' : '—'}<br><span class="note">${where[i]}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="note">${r.done} of ${r.total} stages complete. ${E.boardOpen(S) ? `The Board Vote is open${S.bv.best != null ? `; your best score is ${S.bv.best}/100` : ''}.` : 'The open-book practice final (the Board Vote) opens after Chapter 10, or once every skill has its guided stage.'}</p><div class="acts"><button class="btn" id="lmFB">Open the Formula Book</button>${E.boardOpen(S) ? '<button class="btn go" id="lmBV">Open the Board Vote</button>' : ''}${E.beat(S) === 'done10' && !S.ex['tf-growth']?.done ? '<button class="btn" id="lmTF">Final transfer project</button>' : ''}</div>`, () => { $('lmFB').onclick = () => formulaBook(); if ($('lmBV')) $('lmBV').onclick = () => { closeM(); openBoard(); }; if ($('lmTF')) $('lmTF').onclick = () => { closeM(); openWorkbook('tf-growth'); }; });
}
function results() {
  if (S.chapter >= 3) return resultsLater(S.chapter);
  const sc = E.score(save.actions), ch = S.chapter, r = E.readiness(S);
  if (ch === 1) {
    const w = S.checks.where, l = S.checks.late, met = S.schedule.filter(e => e.ch === 1 && e.dir === 'out' && e.status === 'done').length;
    modal(`<h2 id="mTitle">Chapter 1 complete: Open for Business</h2><p>You shipped the first order, met every payment and got paid. Profit was earned on day 7; the cash arrived on day 37.</p>
      <div class="res"><div><small>Bank cash</small><b class="num">${fm(S.bal.cash)}</b></div><div><small>Profit</small><b class="num">${fm(E.profit(S))}</b></div><div><small>Payments met</small><b>${met} of 2</b></div><div><small>Outcome score</small><b>${sc.outcomes[1]}/100</b></div><div><small>Concepts, first try</small><b>${[w?.first, l?.first].filter(Boolean).length} of 2</b></div><div><small>CFO score</small><b>${sc.total}</b></div></div>
      <h3>The campaign</h3>${chapterMap()}<div class="acts" style="margin-top:12px"><button class="btn go" id="rN">Start Chapter 2</button><button class="btn" id="rK">Keep exploring</button></div>`,
    () => { $('rK').onclick = closeM; $('rN').onclick = () => { closeM(); const x = dispatch('startCh2'); if (x && !x.err) { ui.dlg = null; ui.lastBeat = null; render(); } }; });
    return;
  }
  const before = E.stateBeforeOrder(save.actions), ps = Object.keys(E.ORDER_OPTIONS).map(o => E.previewOrder(before, o)), best = Math.max(...ps.map(p => p.contribution));
  const mine = E.orderScore(ps.find(p => p.opt === S.c2.opt), best);
  const rec = S.ex['i1-northfield'];
  modal(`<h2 id="mTitle">Chapter 2 complete: The Order That Is Too Big</h2><p>You chose: ${esc(E.ORDER_OPTIONS[S.c2.opt])}.</p>
    <div class="res"><div><small>Profit vs declining</small><b class="num">${fms(ps.find(p => p.opt === S.c2.opt).contribution)}</b></div><div><small>Objective</small><b>${mine.objective}/50</b></div><div><small>Stayed above floor</small><b>${mine.feasibility}/30</b></div><div><small>Held if paid late</small><b>${mine.robustness}/20</b></div><div><small>Northfield project, first try</small><b>${rec?.first ?? '—'}/100</b></div><div><small>CFO score</small><b>${sc.total}</b></div></div>
    <h3>Every option, scored the same way</h3><div class="scroll"><table class="src"><thead><tr><th>Option</th><th></th><th></th><th>Low point</th><th>Score</th></tr></thead><tbody>${ps.map(p => `<tr><td>${esc(E.ORDER_OPTIONS[p.opt])}</td><td></td><td></td><td class="num">${fm(p.low)}</td><td class="num">${E.orderScore(p, best).total}</td></tr>`).join('')}</tbody></table></div>
    <h3>Learning map</h3><p>${r.done} of ${r.total} stages complete.</p><h3>The campaign</h3>${chapterMap()}
    <div class="acts" style="margin-top:12px"><button class="btn go" id="rN">Start Chapter 3</button><button class="btn" id="rK">Keep exploring</button><button class="btn" id="rL">Learning map</button>${ui.online ? '<button class="btn" id="rB">Leaderboard</button>' : ''}</div>`,
  () => { $('rK').onclick = closeM; $('rL').onclick = learningMap; if ($('rB')) $('rB').onclick = leaderboard; $('rN').onclick = () => startChapter(3); });
}
function restart(chapterOnly) {
  ui.bar = null;
  if (chapterOnly && S.chapter === 2) { const i = save.actions.findIndex(a => a.type === 'startCh2'); save.actions = save.actions.slice(0, i + 1); }
  else if (chapterOnly && S.chapter >= 3) { const i = save.actions.findIndex(a => a.type === 'startChapter' && a.n === S.chapter); save.actions = save.actions.slice(0, i + 1); }
  else { save.actions = []; save.views = {}; save.runId = newRun(); }
  persist(); Object.assign(ui, { dlg: null, cf: false, lastBeat: null }); rebuild(); closeM(); $('wb').hidden = true; render();
}
$('menuBtn').onclick = () => modal(`<h2 id="mTitle">Menu</h2><p class="note">${ui.user ? `Signed in as ${esc(ui.user.display)}. Progress saves to your account after every decision.` : 'Progress saves in this browser after every decision. Sign in to keep it in your account and appear on the leaderboard.'}</p>
  <h3>Campaign</h3>${chapterMap()}<div class="acts" style="margin-top:8px"><button class="btn" id="mLM">Learning map</button><button class="btn" id="mOwn">Ownership</button><button class="btn" id="mFB">Formula Book</button><button class="btn" id="lgB">Advice log (${save.log.length})</button></div>
  <h3>Start over</h3><div class="acts">${S.chapter >= 2 ? `<button class="btn" id="rc">Restart Chapter ${S.chapter} from its checkpoint</button>` : ''}<button class="btn" id="rs">Start a new company</button></div>
  <h3>Save code</h3><p class="note">For moving a guest save between browsers.</p><textarea id="sv" readonly aria-label="Save code">${esc(JSON.stringify({ schema: 2, runId: save.runId, actions: save.actions }))}</textarea><div class="acts"><button class="btn" id="cp">Copy save code</button><span id="cpM" class="note"></span></div>
  <h3>Load a save code</h3><textarea id="ld" aria-label="Paste a save code"></textarea><div class="acts"><button class="btn" id="ldB">Load</button><span id="ldM" class="note"></span></div>`, () => {
  $('mOwn').onclick = ownership;
  $('mLM').onclick = learningMap; $('mFB').onclick = () => formulaBook(); $('lgB').onclick = showLog;
  $('cp').onclick = async () => { try { await navigator.clipboard.writeText($('sv').value); $('cpM').textContent = 'Copied.'; } catch { $('sv').select(); $('cpM').textContent = 'Select the text and copy it.'; } };
  $('ldB').onclick = () => { try { const o = JSON.parse($('ld').value); if (o.schema !== 2 || !Array.isArray(o.actions) || E.replay(o.actions).error) throw new Error('bad'); save.actions = o.actions; save.runId = o.runId || save.runId; persist(); rebuild(); ui.dlg = null; ui.lastBeat = null; closeM(); render(); } catch { $('ldM').textContent = 'That save code is not valid. Nothing was changed.'; } };
  $('rs').onclick = () => restart(false); if ($('rc')) $('rc').onclick = () => restart(true);
});
const ownership = () => openCard('own');
$('advBtn').onclick = () => advance();

/* ================= accounts and leaderboard ================= */
function showRecovery(code, then) {
  modal(`<h2 id="mTitle">Your recovery code</h2><p>There is no email on these accounts, so this code is the only way to reset a forgotten password. Save it somewhere safe now: it is shown once.</p>
    <p class="code num" id="rcC">${esc(code)}</p><div class="acts"><button class="btn" id="rcCopy">Copy</button><button class="btn go" id="rcOk">I have saved it</button></div>`,
  () => { $('rcCopy').onclick = async () => { try { await navigator.clipboard.writeText(code); $('rcCopy').textContent = 'Copied'; } catch { /* select manually */ } }; $('rcOk').onclick = () => { closeM(); then?.(); }; });
}
function formModal(title, intro, fields, submit, onDone, extra = '') {
  modal(`<h2 id="mTitle">${title}</h2>${intro ? `<p>${intro}</p>` : ''}<form class="form" id="fF" novalidate>${fields.map(([id, label, type, ac]) => `<label>${label}<input id="${id}" type="${type || 'text'}" autocomplete="${ac || 'off'}" autocapitalize="none" spellcheck="false"></label>`).join('')}
    <div class="err" id="fE" role="alert"></div><div class="acts"><button class="btn go" id="fS" type="submit">${submit}</button>${extra}</div></form>`,
  () => { $(fields[0][0]).focus(); $('fF').onsubmit = async e => { e.preventDefault(); $('fS').disabled = true; $('fE').textContent = ''; try { await onDone(Object.fromEntries(fields.map(([id]) => [id, $(id).value]))); } catch (err) { $('fE').textContent = err.message; $('fS').disabled = false; } }; });
}
const post = (op, body) => api('auth?op=' + op, { method: 'POST', body: JSON.stringify(body) });
function accountModal(tab = 'in') {
  if (!ui.online) return modal(`<h2 id="mTitle">Accounts are not available here</h2><p>This copy of the game runs offline, so progress saves in this browser only. Play on the class site to sign in and join the leaderboard.</p>`);
  if (ui.user) return modal(`<h2 id="mTitle">${esc(ui.user.display)}</h2><p>Username: <b>${esc(ui.user.username)}</b>${ui.user.admin ? ' · admin' : ''}</p><p class="note">${esc(ui.sync)}</p>
    ${ui.user.hasRecovery ? '' : '<p class="note"><b>You have no recovery code yet.</b> Create one so you can reset a forgotten password.</p>'}
    <div class="acts"><button class="btn" id="aSave">Save to account now</button><button class="btn" id="aLB">Leaderboard</button><button class="btn" id="aPw">Change password</button><button class="btn${ui.user.hasRecovery ? '' : ' go'}" id="aRc">${ui.user.hasRecovery ? 'New recovery code' : 'Create a recovery code'}</button>${ui.user.admin ? '<button class="btn" id="aAd">Admin</button>' : ''}<button class="btn" id="aOut">Sign out</button></div>`,
    () => {
      $('aSave').onclick = async () => { synced = -1; await syncNow({ milestone: true }); accountModal(); };
      $('aLB').onclick = leaderboard;
      $('aPw').onclick = () => formModal('Change password', '', [['fP', 'Current password', 'password', 'current-password'], ['fN', 'New password (8+ characters)', 'password', 'new-password']], 'Change password', async v => { const r = await post('password', { password: v.fP, newPassword: v.fN }); ui.user = r.user; renderUser(); modal('<h2 id="mTitle">Password changed</h2><p>You are signed out everywhere else.</p>'); });
      $('aRc').onclick = () => formModal(ui.user.hasRecovery ? 'New recovery code' : 'Create a recovery code', ui.user.hasRecovery ? 'This replaces your old code.' : '', [['fP', 'Current password', 'password', 'current-password']], 'Create code', async v => { const r = await post('recovery', { password: v.fP }); ui.user = r.user; showRecovery(r.recoveryCode); });
      if ($('aAd')) $('aAd').onclick = adminPanel;
      $('aOut').onclick = async () => { if (dirty) await syncNow(); try { await post('logout', {}); } catch { /* ignore */ } ui.user = null; synced = -1; renderUser(); closeM(); };
    });
  if (tab === 'reset') return formModal('Reset your password', 'Use the recovery code you saved when you created your account. If you have lost it, ask the game admin to reset your password.', [['fU', 'Username', 'text', 'username'], ['fC', 'Recovery code', 'text'], ['fN', 'New password (8+ characters)', 'password', 'new-password']], 'Reset password', async v => {
    const r = await post('reset', { username: v.fU, code: v.fC, newPassword: v.fN });
    ui.user = r.user; renderUser(); showRecovery(r.recoveryCode, async () => { await adoptAccountSave(); });
  }, '<button class="btn" type="button" id="fBack">Back to sign in</button>'), $('fBack').onclick = () => accountModal('in');
  modal(`<h2 id="mTitle">${tab === 'in' ? 'Sign in' : 'Create an account'}</h2><div class="tabs2" role="tablist"><button role="tab" id="aTI" aria-selected="${tab === 'in'}">Sign in</button><button role="tab" id="aTU" aria-selected="${tab === 'up'}">Create account</button></div>
    <form class="form" id="aF" novalidate><label>Username<input id="aU" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>
    ${tab === 'up' ? '<label>Name on the leaderboard<input id="aD" maxlength="30" autocomplete="nickname" placeholder="Optional"></label>' : ''}
    <label>Password<input id="aP" type="password" autocomplete="${tab === 'in' ? 'current-password' : 'new-password'}" required></label>
    <div class="err" id="aE" role="alert"></div><div class="acts"><button class="btn go" id="aS" type="submit">${tab === 'in' ? 'Sign in' : 'Create account'}</button>${tab === 'in' ? '<button class="btn" type="button" id="aFg">Forgot password?</button>' : ''}</div>
    <p class="note">${tab === 'up' ? 'Usernames: 3–20 letters, numbers, dots, dashes or underscores. Passwords: at least 8 characters. You get a recovery code next: it is the way to reset a forgotten password.' : 'Your progress on this browser can be uploaded to your account after you sign in.'}</p></form>`,
  () => {
    $('aTI').onclick = () => accountModal('in'); $('aTU').onclick = () => accountModal('up'); $('aU').focus();
    if ($('aFg')) $('aFg').onclick = () => accountModal('reset');
    $('aF').onsubmit = async e => {
      e.preventDefault(); $('aS').disabled = true; $('aE').textContent = '';
      try {
        const body = { username: $('aU').value, password: $('aP').value, display: $('aD')?.value };
        const r = await post(tab === 'in' ? 'login' : 'signup', body);
        ui.user = r.user; synced = -1; renderUser();
        const after = async () => { closeM(); await adoptAccountSave(); if (!$('title').hidden) titleScreen(save.actions.length > 0); };
        if (r.recoveryCode) showRecovery(r.recoveryCode, after); else await after();
      } catch (err) { $('aE').textContent = err.message; $('aS').disabled = false; }
    };
  });
}
async function adminPanel() {
  modal(`<h2 id="mTitle">Admin</h2><p class="note">Loading players…</p>`);
  let users = [];
  try { users = (await post('adminList', {})).users; } catch (e) { return modal(`<h2 id="mTitle">Admin</h2><p>${esc(e.message)}</p>`); }
  users.sort((a, b) => (b.updated || b.created || 0) - (a.updated || a.created || 0));
  const when = t => t ? new Date(t).toLocaleDateString() : '—';
  modal(`<h2 class="ptitle" id="mTitle">Admin · ${users.length} players</h2><div class="scroll" style="max-height:min(52vh,440px);overflow:auto"><table class="src"><thead><tr><th>Username</th><th>Name</th><th>Chapter</th><th>Score</th><th>Joined</th><th>Last save</th><th></th></tr></thead><tbody>${users.map(u => `<tr><td>${esc(u.username)}</td><td>${esc(u.display)}</td><td class="num">${u.chapter ?? '—'}</td><td class="num">${u.total ?? '—'}</td><td>${when(u.created)}</td><td>${when(u.updated)}</td><td><button class="btn" data-rs="${esc(u.username)}">Reset password</button> ${u.username === ui.user.username ? '' : `<button class="btn" data-del="${esc(u.username)}">Delete</button>`}</td></tr>`).join('')}</tbody></table></div>
    <p class="note">A reset signs the player out everywhere; give them the temporary password privately and ask them to change it. Deleting removes the account, its save and its leaderboard row, and cannot be undone. Opening this panel uses one storage operation, so keep it occasional.</p>`, () => {
    document.querySelectorAll('[data-rs]').forEach(b => { b.onclick = () => formModal(`Reset ${esc(b.dataset.rs)}’s password`, '', [['fN', 'Temporary password (8+ characters)', 'text']], 'Set password', async v => { await post('adminReset', { username: b.dataset.rs, newPassword: v.fN }); modal(`<h2 id="mTitle">Password reset</h2><p><b>${esc(b.dataset.rs)}</b> can now sign in with the temporary password you set.</p><div class="acts"><button class="btn" id="bk">Back to admin</button></div>`, () => { $('bk').onclick = adminPanel; }); }); });
    document.querySelectorAll('[data-del]').forEach(b => { b.onclick = () => modal(`<h2 id="mTitle">Delete ${esc(b.dataset.del)}?</h2><p>This permanently removes the account, its saved company and its leaderboard row. It cannot be undone.</p><div class="acts"><button class="btn go" id="dY">Delete permanently</button><button class="btn" id="dN">Cancel</button></div>`, () => { $('dN').onclick = adminPanel; $('dY').onclick = async () => { try { await post('adminDelete', { username: b.dataset.del }); } catch (e) { return modal(`<h2 id="mTitle">Admin</h2><p>${esc(e.message)}</p>`); } adminPanel(); }; }); });
  });
}
async function leaderboard() {
  modal(`<h2 id="mTitle">Leaderboard</h2><p class="note">Loading…</p>`);
  try {
    const r = await api('leaderboard');
    const meRow = r.me && !r.rows.some(x => x.username === r.me.username) ? r.me : null;
    const row = x => `<tr class="${ui.user && x.username === ui.user.username ? 'me' : ''}"><td class="num">${x.rank}</td><td>${esc(x.display)}</td><td class="num">${x.chaptersDone}</td><td class="num">${x.readiness}/${x.readinessTotal}</td><td class="num">${x.learning}</td><td class="num">${x.wealth != null ? d$(x.wealth) : '—'}</td><td class="num">${x.final ?? '—'}</td><td class="num">${x.total}</td></tr>`;
    modal(`<h2 id="mTitle">Leaderboard</h2><p class="note">${r.players} player${r.players === 1 ? '' : 's'}. CFO score = chapter outcome scores + learning points + best Board Vote score. Every score is recomputed on the server by replaying the player’s decisions.</p>
      <div class="scroll"><table class="lb"><thead><tr><th>#</th><th>Player</th><th>Chapters</th><th>Readiness</th><th>Learning</th><th>Founder wealth</th><th>Final</th><th>CFO score</th></tr></thead><tbody>${r.rows.map(row).join('') || '<tr><td colspan="8">No scores yet. Be the first.</td></tr>'}${meRow ? row(meRow) : ''}</tbody></table></div>
      ${ui.user ? '' : '<div class="acts" style="margin-top:10px"><button class="btn go" id="lbIn">Sign in to appear here</button></div>'}`, () => { if ($('lbIn')) $('lbIn').onclick = () => accountModal('in'); });
  } catch (e) { modal(`<h2 id="mTitle">Leaderboard</h2><p>${esc(e.message)}</p>`); }
}
$('tUser').onclick = () => accountModal(ui.user ? 'in' : 'in');
$('lbBtn').onclick = leaderboard;

/* ================= Chapters 3–10 ================= */
const CH_OPEN = {
  3: ['elena', 'happy', 'office', 'Northfield wants a standing order!', 'Northfield wants 200 crates every week from now on. That ties up $93,600 before their first payment, and Sam from the bank has an offer, as does an investor.'],
  4: ['mateo', 'concerned', 'production', 'The bench is full.', 'Demand has reached 360 crates a week and the bench makes 200. We are turning orders away. Before we buy anything, let us practise ranking projects.'],
  5: ['elena', 'happy', 'dispatch', 'Rent crates by the trip?', 'Customers want to rent crates by the trip instead of buying them. Before we commit, Priya wants a discount rate that fits rental risk.'],
  6: ['priya', 'panicked', 'office', 'Bad quarter ahead.', 'A defective batch must be replaced for $12,000, and our biggest customer just told us their payment will be 28 days late. Let us get ready before we choose a remedy.'],
  7: ['jordan', 'normal', 'office', 'The board wants its money.', 'The crisis is behind us and cash is building. The board wants a plan for it: keep it, pay it out, or invest it.'],
  8: ['elena', 'happy', 'office', 'A business for sale.', 'The owner of a wash-and-repair network wants to sell. It would fill the service gap our customers keep asking about.'],
  9: ['elena', 'happy', 'office', 'A national account!', 'A national chain wants rental crates in every region on 60-day terms. It is the biggest offer we have ever had.'],
  10: ['jordan', 'happy', 'office', 'An offer for the company.', 'A strategic buyer wants to buy Relay Crate outright. Before we listen, value our own shares.'],
};
function laterSteps(n) {
  return [...exercisesFor(n).map(ex => [`c${n}:${ex.id}`, `${ex.stage === 'guided' ? 'Guided' : ex.stage === 'transfer' ? 'Transfer' : 'Project'}: ${ex.title}`]), [`c${n}:decide`, `Decide: ${K.DECISIONS[n].title.toLowerCase()}`], [`c${n}:check`, 'Concept check']];
}
function guideLater(s) {
  const b = E.beat(s), n = s.chapter, [ow, om, loc, oshort, otext] = CH_OPEN[n], D = K.DECISIONS[n];
  if (b === 'done' + n) return { who: 'priya', mood: 'happy', loc, short: `Chapter ${n} is done.`, text: n === 10 ? 'That is the whole campaign. See how you did, then sit the Board Vote, the open-book practice final.' : `Chapter ${n} is closed and a quarter of trading is on the books. See how you did.`, act: ['See chapter results', () => results()] };
  if (b.endsWith(':decide')) return { who: D.who, mood: 'normal', loc, short: D.title + '.', text: D.brief, act: ['Open the decision sheet', () => decideChapter(n)] };
  if (b.endsWith(':check')) return { who: K.CHECKS[n].who, mood: 'normal', loc, short: 'One question before we close.' };
  if (b.endsWith(':stuck')) return { who: 'priya', mood: 'panicked', loc, short: 'We missed a payment.', text: 'Cash ran out during the quarter. Restart this chapter from its checkpoint from the menu and choose a safer plan.' };
  const exId = b.split(':')[1], ex = EXERCISES[exId], first = exercisesFor(n)[0].id === exId;
  const verb = ex.stage === 'guided' ? 'Open the worksheet' : 'Open the project';
  if (first) return { who: ow, mood: om, loc, short: oshort, text: otext, act: [verb, () => openWorkbook(exId)] };
  return { who: ex.who, mood: 'normal', loc, short: ex.title, text: ex.stage === 'guided' ? ex.intro : `${ex.intro} ${ex.stage === 'transfer' ? 'This is a transfer project: no hints until you submit.' : 'Your project: no hints until you submit.'}`, act: [verb, () => openWorkbook(exId)] };
}
function startChapter(n) { closeM(); const x = dispatch('startChapter', { n }); if (x && !x.err) { ui.dlg = null; ui.bar = null; ui.lastBeat = null; render(); } }
function decideChapter(n) {
  const D = K.DECISIONS[n], ps = K.decisionBoard(S, n);
  const card = p => `<button class="optc${p.feasible ? '' : ' na'}" data-opt="${p.opt}"${p.feasible ? '' : ' aria-disabled="true"'}><b>${esc(p.label)}</b><span class="m">${p.rows.map(([l, v, bad]) => `<span>${esc(l)}: <b class="${bad ? 'bad' : ''}">${esc(v)}</b></span>`).join('')}${p.feasible ? '' : '<span><b class="bad">Not available on these numbers</b></span>'}</span></button>`;
  modal(`<div class="dhead"><img src="${face(D.who)}" alt=""><div><h2 id="mTitle">${esc(D.title)}</h2><p>${esc(D.brief)}</p></div></div><p class="note"><b>How the board scores this:</b> ${esc(D.rubric)}</p>${ps.shared ? `<div class="shared">${ps.shared.map(([l, v, bad]) => `<span>${esc(l)}: <b class="${bad ? 'bad' : ''}">${esc(v)}</b></span>`).join('')}</div>` : ''}<div class="opt dopt">${ps.map(card).join('')}</div>`,
    () => document.querySelectorAll('[data-opt]').forEach(b => { b.onclick = () => { const p = ps.find(x => x.opt === b.dataset.opt); if (!p.feasible) return; confirmChapter(n, p); }; }), 'panel decide');
}
function confirmChapter(n, p) {
  const D = K.DECISIONS[n];
  modal(`<div class="dhead"><img src="${face(D.who)}" alt=""><div><h2 id="mTitle">Commit?</h2><p>${esc(p.label)}</p></div></div><p class="note">${n < 10 ? 'Committing books the decision and moves the calendar forward one quarter of trading.' : 'This ends the campaign.'}</p><div class="acts"><button class="btn go" id="dC">Commit</button><button class="btn" id="dN">Go back</button></div>`, () => {
    $('dN').onclick = () => decideChapter(n);
    $('dC').onclick = () => {
      const before = { ...S.bal }, r = dispatch('decide', { opt: p.opt }); if (!r || r.err) return;
      closeM(); render(before);
      const q = S.co.quarters[S.co.quarters.length - 1];
      const msg = n === 10 ? (S.co.exit.sold ? `Signed. Your share of the proceeds, with dividends received, is ${d$(S.co.exit.you)}.` : `We keep going. At our base-case DCF your stake is worth ${d$(S.co.exit.you)}, still at risk in the business.`)
        : `Committed. A quarter later: sales ${d$(q.sales)}, EBIT ${d$(q.ebit)}, and cash of ${fm(S.bal.cash)}.${S.co.frozen && n === 6 ? ' Our interest cover fell below 2.0×, so the bank froze the rest of the line.' : ''}`;
      coins();
      talk(D.who, n === 10 && S.co.exit.millionaire ? 'happy' : 'normal', msg, `<div class="links"><button data-card="cash">See the quarter</button></div><div class="acts"><button class="btn go" id="dA">Next</button></div>`, { bind: () => { $('dA').onclick = () => openGuide(); } });
    };
  }, 'panel');
}
function askCheck(n, extra = '') {
  const Q = K.CHECKS[n], key = 'c' + n, c = S.checks[key];
  const next = `<div class="acts"><button class="btn go" id="dA">Next</button></div>`, bind = { overlay: true, bind: () => { $('dA').onclick = () => openGuide(); } };
  if (c?.stage === 1) {
    return talk(Q.who, 'normal', '', `${extra}<p>${esc(Q.fresh.q)}</p><div class="numin"><label for="qN">${esc(UNIT_LABEL[Q.fresh.unit] || 'Answer')}</label><input id="qN" inputmode="decimal" autocomplete="off"><button class="btn go" id="qGo">Check</button></div>`,
      { overlay: true, bind: () => { const go = () => { const v = parseNum($('qN').value, Q.fresh.unit, Q.fresh.answer); if (!itemOk({ kind: 'num', unit: Q.fresh.unit, answer: Q.fresh.answer }, v)) return askCheck(n, `<div class="fb bad">Not quite. Look again at the Formula Book card for this idea.</div>`); dispatch('check', { key, correct: true }); render(); talk(Q.who, 'happy', '', `<div class="fb">Yes: ${esc(fmtNum(Q.fresh.answer, Q.fresh.unit))}.</div>${next}`, bind); }; $('qGo').onclick = go; $('qN').onkeydown = e => { if (e.key === 'Enter') go(); }; } });
  }
  talk(Q.who, 'normal', '', `${extra}<p>${esc(Q.q)}</p><div class="opts">${Q.options.map((o, i) => `<button data-o="${i}">${esc(o)}</button>`).join('')}</div>`,
    { overlay: true, bind: () => document.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => { const okk = +b.dataset.o === Q.answer; dispatch('check', { key, correct: okk }); render(); if (okk) return talk(Q.who, 'happy', '', `<div class="fb">${esc(Q.good)}</div>${next}`, bind); askCheck(n, `<div class="fb bad">${esc(Q.bad)}</div>`); }; }) });
}
function stateBeforeDecision(n) {
  let s = E.init();
  for (const a of save.actions) { if (a.type === 'decide' && s.chapter === n) return s; const r = E.reduce(s, a); if (!r.err) s = r.s; }
  return null;
}
function resultsLater(n) {
  const sc = E.score(save.actions), r = E.readiness(S), cx = S.cx[n], D = K.DECISIONS[n], prev = stateBeforeDecision(n);
  const ps = prev ? K.decisionBoard(prev, n) : [];
  const exs = exercisesFor(n).map(ex => { const rec = S.ex[ex.id]; return `<div><small>${esc(ex.title)}</small><b>${ex.stage === 'guided' ? (rec?.done ? (rec.reveals ? 'Done with help' : 'Done') : '—') : `${rec?.first ?? '—'}/100`}</b></div>`; }).join('');
  const fin = n === 10 && S.co.exit;
  modal(`<h2 id="mTitle">Chapter ${n} complete: ${esc(E.CHAPTERS[n - 1])}</h2><p>You chose: ${esc(D.options[cx.opt])}.</p>
    ${fin ? `<div class="res big"><div><small>${fin.sold ? 'Your proceeds and dividends' : 'Your stake at the base DCF'}</small><b class="num">${d$(fin.you)}</b></div><div><small>Millionaire?</small><b>${fin.millionaire ? 'Yes' : 'Not yet'}</b></div><div><small>${fin.sold ? 'Equity proceeds' : 'Equity value'}</small><b class="num">${d$(fin.eq)}</b></div><div><small>Enterprise value</small><b class="num">${d$(fin.ev)}</b></div></div>` : ''}
    <div class="res"><div><small>Objective</small><b>${cx.objective}/50</b></div><div><small>Feasibility</small><b>${cx.feasibility}/30</b></div><div><small>Robustness</small><b>${cx.robustness}/20</b></div><div><small>Outcome score</small><b>${cx.total}/100</b></div><div><small>Bank cash</small><b class="num">${fm(S.bal.cash)}</b></div><div><small>CFO score</small><b>${sc.total}</b></div>${exs}</div>
    <h3>Every option, scored the same way</h3><div class="scroll"><table class="src"><thead><tr><th>Option</th><th>Objective</th><th>Feasible</th><th>Robust</th><th>Score</th></tr></thead><tbody>${ps.map(p => `<tr${p.opt === cx.opt ? ' class="me"' : ''}><td>${esc(p.label)}</td><td class="num">${p.objective}</td><td class="num">${p.feasibility}</td><td class="num">${p.robustness}</td><td class="num">${p.total}</td></tr>`).join('')}</tbody></table></div>
    <p class="note">Learning map: ${r.done} of ${r.total} stages complete.</p>
    <div class="acts" style="margin-top:10px">${n < 10 ? `<button class="btn go" id="rN">Start Chapter ${n + 1}: ${esc(E.CHAPTERS[n])}</button>` : `<button class="btn go" id="rBV">Sit the Board Vote</button>${S.ex['tf-growth']?.done ? '' : '<button class="btn" id="rTF">Final transfer project</button>'}`}<button class="btn" id="rL">Learning map</button><button class="btn" id="rK">Keep exploring</button>${ui.online ? '<button class="btn" id="rB">Leaderboard</button>' : ''}</div>`,
  () => { $('rK').onclick = closeM; $('rL').onclick = learningMap; if ($('rB')) $('rB').onclick = leaderboard; if ($('rN')) $('rN').onclick = () => startChapter(n + 1); if ($('rBV')) $('rBV').onclick = () => { closeM(); openBoard(); }; if ($('rTF')) $('rTF').onclick = () => { closeM(); openWorkbook('tf-growth'); }; });
}

/* ================= The Board Vote ================= */
// The practice final runs as short scenes, each with only the exhibits it needs, so no screen has to scroll.
const BV_SCENES = [
  { t: 'Treasury handover · the funding plan', ex: [0], ids: ['assets', 'sources', 'plug', 'facility', 'draw'] },
  { t: 'Treasury handover · working capital', ex: [1], ids: ['dso', 'dio', 'dpo', 'ccc', 'cccw', 'nwc'] },
  { t: 'Board briefing · EVA', ex: [1], ids: ['nopat', 'ic', 'charge', 'eva', 'grow'] },
  { t: 'Board briefing · directors 1 and 2', ex: [], ids: ['d1c', 'd1r', 'd2c', 'd2r'] },
  { t: 'Board briefing · director 3', ex: [], ids: ['d3c', 'd3r'] },
  { t: 'Discount rate · comparables', ex: [2, 3], ids: ['peers', 'pwhy', 'dvraw', 'ba1', 'ba2'] },
  { t: 'Discount rate · cost of capital', ex: [2, 3], ids: ['be', 'rf', 're', 'w'] },
  { t: 'Free cash flow', ex: [4], ids: ['f0', 'f1', 'f2', 'f3', 'treat'] },
  { t: 'Terminal value', ex: [4, 5], ids: ['rate', 'tv', 'tvt', 'pvtv'] },
  { t: 'The vote', ex: [4, 5], ids: ['npv', 'ev', 'eq', 'ps', 'maxps', 'rec', 'dnpv', 'dps', 'sens'] },
];
const bv = { form: null, answers: {}, done: null, t0: 0, timer: false, scene: 0 };
function openBoard() {
  if (!E.boardOpen(S)) return talk('priya', 'normal', 'The Board Vote opens after Chapter 10, or once every skill on the learning map has its guided stage.');
  const form = nextForm(S.bv.attempts.length);
  const draft = save.bvDraft?.form === form ? save.bvDraft : null;
  Object.assign(bv, { form, answers: draft?.answers || {}, scene: draft?.scene || 0, done: null, t0: Date.now() });
  ui.dlg = null; renderDlg(); $('wb').hidden = false; renderBoard();
}
const bvItems = () => boardItems(FORMS[bv.form]);
const bvScenes = items => BV_SCENES.map(sc => ({ ...sc, items: sc.ids.map(id => items.find(it => it.id === id)).filter(Boolean) })).filter(sc => sc.items.length);
const bvAnswered = (it, v = bv.answers[it.id]) => it.pts === 0 || (it.kind === 'num' ? Number.isFinite(v) : Array.isArray(v) ? v.length > 0 && v.every(x => x !== '') : v != null);
function bvControl(it) {
  const id = 'b-' + it.id, v = bv.answers[it.id];
  if (it.kind === 'num') return `<span class="bvn"><input id="${id}" inputmode="decimal" autocomplete="off" value="${Number.isFinite(v) ? v : ''}" aria-label="${esc(it.label)}"><small>${esc({ '%': '%', days: 'days', '$000': '$000', ps: '$ a share', beta: 'beta' }[it.unit] || '')}</small></span>`;
  if (it.kind === 'choice') return `<select id="${id}" aria-label="${esc(it.label)}"><option value="">Choose…</option>${it.options.map((o, i) => `<option value="${i}"${v === i ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  if (it.kind === 'picks') return `<span class="bvp">${it.options.map(([k, l]) => `<label><input type="checkbox" name="${id}" value="${k}"${Array.isArray(v) && v.includes(k) ? ' checked' : ''}> ${esc(l)}</label>`).join('')}</span>`;
  if (it.kind === 'classify') return `<span class="bvc">${it.items.map(([l], i) => `<label>${esc(l)}<select id="${id}-${i}"><option value="">—</option>${it.options.map(o => `<option${Array.isArray(v) && v[i] === o ? ' selected' : ''}>${o}</option>`).join('')}</select></label>`).join('')}</span>`;
  return '';
}
function bvRead(it) {
  const id = 'b-' + it.id;
  if (it.kind === 'num') { const t = $(id)?.value ?? ''; if (t.trim() === '') { delete bv.answers[it.id]; return; } bv.answers[it.id] = parseNum(t, it.unit, it.answer); return; }
  if (it.kind === 'choice') { const t = $(id)?.value; if (t === '' || t == null) delete bv.answers[it.id]; else bv.answers[it.id] = +t; return; }
  if (it.kind === 'picks') { bv.answers[it.id] = [...document.querySelectorAll(`input[name="${id}"]:checked`)].map(x => x.value); return; }
  if (it.kind === 'classify') bv.answers[it.id] = it.items.map((_, i) => $(`${id}-${i}`)?.value || '');
}
function renderBoard() {
  const F = FORMS[bv.form], items = bvItems(), tables = boardExhibits(F), scenes = bvScenes(items);
  const attempt = S.bv.attempts.length + 1, early = E.beat(S) !== 'done10';
  if (bv.done) { bv.scene = 0; }
  const sc = scenes[Math.min(bv.scene, scenes.length - 1)];
  const exhibits = bv.done ? tables : sc.ex.map(i => tables[i]).filter(Boolean);
  $('wbox').classList.add('bvmode');
  $('wbox').innerHTML = `<header class="wh"><img src="${face('jordan')}" alt=""><div><h2 id="wbT">The Board Vote · ${esc(F.title)}<span class="badge independent">Practice final · attempt ${attempt}</span></h2><div class="note">The board meets at noon. Open book, untimed; feedback after you submit.${early ? ' You have not finished Chapter 10 yet, so expect gaps.' : ''}</div></div><div class="sp"><button class="btn" id="bvT" aria-pressed="${bv.timer}">${bv.timer ? 'Hide timer' : 'Timer'}</button><span id="bvClock" class="note" aria-live="off"></span><button class="btn" id="wX">${bv.done ? 'Close' : 'Save and close'}</button></div></header>
    <div class="wbody"><section class="wx" aria-label="Exhibits">${exhibits.length ? exhibits.map(t => `<table class="xt"><caption>${esc(t.title)}</caption><thead><tr>${t.cols.map(c => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(([label, , ...vals]) => `<tr><td>${esc(label)}</td>${vals.map(x => `<td class="num">${typeof x === 'number' ? x.toLocaleString('en-US') : esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`).join('') : `<div class="bvbrief"><p><b>Jordan:</b> Before the numbers, three directors have questions about financing. Answer each one: a conclusion, and the reasoning you would give the board.</p><p class="note">Use the Formula Book cards on capital structure and the cost of capital if you need them.</p></div>`}<textarea class="scratch" id="wPad" hidden aria-label="Scratchpad">${esc(save.notes || '')}</textarea></section><section class="wq bvq" id="wq" aria-label="Board questions"></section></div>
    <footer class="wf">${tools()}</footer>`;
  $('wX').onclick = () => { if (!bv.done) saveBvDraft(); closeWB(); };
  $('bvT').onclick = () => { bv.timer = !bv.timer; renderBoard(); };
  bindTools({ formulas: ['plug', 'days', 'eva', 'mm', 'beta', 'fcf', 'tv', 'bridge', 'syn'] });
  if (bv.timer) { const tick = () => { const el = $('bvClock'); if (!el || !bv.timer) return; el.textContent = `${Math.floor((Date.now() - bv.t0) / 60000)} min · suggested 120`; setTimeout(tick, 15000); }; tick(); }
  if (bv.done) return renderBoardResults(items);
  const k = scenes.indexOf(sc), last = k === scenes.length - 1, part = sc.items[0].part;
  const chips = scenes.map((x, i) => { const full = x.items.every(it => bvAnswered(it)); return `<button class="bvs${i === k ? ' on' : ''}${full ? ' ok' : ''}" data-sc="${i}" aria-label="Scene ${i + 1}: ${esc(x.t)}${full ? ', answered' : ''}"${i === k ? ' aria-current="step"' : ''}>${i + 1}</button>`; }).join('');
  $('wq').innerHTML = `<nav class="bvnav" aria-label="Scenes">${chips}</nav><h3 class="bvt">Part ${part} · ${esc(sc.t)} <span class="note">(${sc.items.reduce((a, it) => a + it.pts, 0)} pts)</span></h3>
    ${sc.ids.includes('tv') ? '<p class="note bvh">Unsure of your WACC? Choose the 10% fallback below: both earn credit when used consistently.</p>' : ''}
    <div class="bvl">${sc.items.map(it => `<div class="bvi${it.kind === 'num' ? ' n' : ''}"><span class="bvlab">${esc(it.label)}${it.pts ? ` <small>${it.pts}</small>` : ''}</span>${bvControl(it)}</div>`).join('')}</div>
    <div class="acts bva"><button class="btn" id="bvB"${k === 0 ? ' disabled' : ''}>Back</button>${last ? '<button class="btn go" id="bvSub">Submit the vote</button>' : '<button class="btn go" id="bvN">Next</button>'}<span class="err" id="wErr"></span></div>`;
  const keep = () => { sc.items.forEach(bvRead); saveBvDraft(); };
  $('wq').oninput = $('wq').onchange = keep;
  const go = i => { keep(); bv.scene = i; renderBoard(); };
  document.querySelectorAll('[data-sc]').forEach(b => { b.onclick = () => go(+b.dataset.sc); });
  $('bvB').onclick = () => go(k - 1);
  if ($('bvN')) $('bvN').onclick = () => go(k + 1);
  if ($('bvSub')) $('bvSub').onclick = () => {
    keep();
    const missing = items.filter(it => !bvAnswered(it));
    if (missing.length && !$('bvSub').dataset.sure) { const sceneNo = new Set(missing.map(it => scenes.findIndex(x => x.items.includes(it)) + 1)); $('wErr').textContent = `${missing.length} answers are blank (scenes ${[...sceneNo].join(', ')}). Press Submit again to hand in anyway.`; $('bvSub').dataset.sure = '1'; return; }
    const r = dispatch('bvSubmit', { form: bv.form, answers: bv.answers }); if (!r || r.err) return;
    save.bvDraft = null; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ } bv.done = r.info.grade; renderBoard();
  };
}
function saveBvDraft() { save.bvDraft = { form: bv.form, answers: bv.answers, scene: bv.scene }; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ } }
function renderBoardResults(items) {
  const g = bv.done, F = FORMS[bv.form], nf = nextForm(S.bv.attempts.length);
  const show = (it, got) => got == null || got === '' ? '—' : it.kind === 'num' ? (Number.isFinite(got) ? fmtNum(got, it.unit) : '—') : it.kind === 'choice' ? (it.options[got] ?? '—') : it.kind === 'picks' ? got.map(k => it.options.find(o => o[0] === k)?.[1] || k).join(', ') : it.kind === 'classify' ? it.items.map(([l], i) => `${l}: ${got[i] || '—'}`).join('; ') : String(got);
  $('wq').innerHTML = `<div class="step"><h3>Board Vote score: ${g.score} / 100</h3><p>Part 1: ${g.part1} / 40 · Part 2: ${g.part2} / 60. ${g.ready ? 'That meets the in-game readiness benchmark (80 overall, 70% in each part).' : 'The readiness benchmark is 80 overall with 70% in each part. Study the worked key, then retest with a fresh form.'}</p><p class="note">${F.id === 'C' ? 'The $6.80 ask is above the most a buyer can justify even with synergies, so walk away or counter at or below it.' : F.id === 'B' ? 'Form B supports conditional approval or renegotiation, or a quantified approval: the board grades judgment, not a single ending.' : 'Form A supports approval under both sensitivities, with its dependence on terminal value kept visible.'} In every form, the reserve facility with the minimum base draw meets the board’s constraint.</p></div>
    <table class="res-t"><thead><tr><th>Question</th><th>You</th><th>Worked key</th></tr></thead><tbody>${items.filter(it => it.pts > 0).map(it => { const row = g.rows.find(r => r.id === it.id); return `<tr><td>${esc(it.label)}<br><span class="${row.ok ? 'ok-t' : 'no-t'}">${row.ok ? '✓' : '✗'} ${row.pts}/${row.max}${row.via ? ' · ' + row.via : ''}</span></td><td>${esc(show(it, bv.answers[it.id]))}</td><td>${esc(answerText(it))}</td></tr>`; }).join('')}</tbody></table>
    <div class="acts" style="margin-top:10px"><button class="btn go" id="bvR">Retest with ${esc(FORMS[nf].title)}</button><button class="btn" id="bvC">Back to the workshop</button></div>`;
  $('bvR').onclick = () => openBoard();
  $('bvC').onclick = () => { closeWB(); talk('jordan', g.score >= 80 ? 'happy' : 'normal', g.score >= 80 ? 'The board is convinced. That is exam-ready work.' : 'Thank you. The worked key is in the vote record; a fresh form is waiting when you are ready.'); };
}

/* ================= boot ================= */
function titleScreen(hasSave) {
  const t = $('title'); t.hidden = false;
  const acts = [];
  if (hasSave) acts.push(`<button class="btn go" id="tC">Continue · Chapter ${S.chapter}, day ${S.day}</button>`);
  acts.push(`<button class="btn${hasSave ? '' : ' go'}" id="tN">Start a new company</button>`);
  if (ui.online && !ui.user) acts.push('<button class="btn" id="tI">Sign in</button><button class="btn" id="tU">Create account</button>');
  if (ui.online) acts.push('<button class="btn" id="tL">Leaderboard</button>');
  $('titleActs').innerHTML = acts.join('');
  $('titleUser').textContent = ui.user ? `Signed in as ${ui.user.display}.` : ui.online ? 'Playing as a guest: progress stays in this browser until you sign in.' : '';
  const go = () => { t.hidden = true; render(); };
  if ($('tC')) $('tC').onclick = go;
  $('tN').onclick = () => { if (hasSave) restart(false); go(); };
  if ($('tI')) $('tI').onclick = () => accountModal('in');
  if ($('tU')) $('tU').onclick = () => accountModal('up');
  if ($('tL')) $('tL').onclick = leaderboard;
  ($('tC') || $('tN')).focus();
}
async function start() {
  const had = load() && save.actions.length > 0;
  drawScene(); renderTop(); renderTiles(); titleScreen(had);
  await checkAccount();
  if (ui.user) await adoptAccountSave();
  titleScreen(save.actions.length > 0);
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start();
