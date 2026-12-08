// Pure game engine shared by the browser, the tests and the server.
// reduce(state, action) never mutates its input; money in integer cents; time in calendar days.
import { EXERCISES, itemsOf, itemOk, gradeIndependent, CLUSTERS, STAGES, exercisesFor } from './content.js';
import { DECISIONS, decisionBoard, coInit, postQuarter } from './chapters.js';
import { FORMS, gradeBoard, nextForm } from './board.js';

export const C = d => Math.round(d * 100);
export const CHAPTERS = ['Open for Business', 'The Order That Is Too Big', 'The First Backer', 'The Workshop Is Full', 'Rent by the Trip', 'The Bad Quarter', 'The Board Wants Its Money', 'Buy the Missing Piece', 'The Growth Trap', 'The Millionaire Decision'];
export const BUILT_CHAPTERS = 10;

/* ---------------- fixtures ---------------- */
export const CH1 = { kits: 200, kitCost: C(30), price: C(65), shipDay: 7, terms: 30, payroll: C(2000), payDay: 14, rent: C(1000), rentDay: 21, each: C(25000), shares: 50000 };
export const CH2 = {
  customer: 'Northfield Grocers', units: 1000, price: C(62), depositPrice: C(61), depositPct: 0.2, kitCost: C(29), supplier: 'Cedar Kits',
  signDay: 40, supplierTerms: 14, buildDays: 35, stageDay: 21, terms: 45, freight: C(1500),
  payrollDays: [42, 56, 70, 84, 98, 112, 126, 140], overtimeDays: [42, 56, 70], payrollBase: C(2000), payrollOT: C(3000),
  rentDays: [51, 81, 111, 141], floor: C(10000), delayDays: 14,
};
export const ORDER_OPTIONS = {
  full: 'Accept 1,000 crates, one delivery, 45-day terms',
  deposit: 'Accept with a 20% deposit (Northfield wants $61 a crate in return)',
  staged: 'Accept in two lots of 500 (extra freight $1,500)',
  decline: 'Decline the order',
};

/* ---------------- ledger ---------------- */
const DEBIT = ['cash', 'ar', 'inv', 'cogs', 'payroll', 'rent', 'freight', 'ppe', 'acq', 'opex', 'depn', 'interest', 'tax', 'fees', 'divs', 'treasury'];
export const ACCT = { cash: 'Cash', ar: 'Accounts receivable', inv: 'Inventory', ppe: 'Equipment and fleet (net)', acq: 'Acquired business', ap: 'Accounts payable', dep: 'Customer deposits', debt: 'Bank and other debt', equity: 'Contributed equity', revenue: 'Sales', cogs: 'Direct costs', payroll: 'Payroll', rent: 'Rent', freight: 'Freight', opex: 'Operating costs', depn: 'Depreciation', interest: 'Interest', tax: 'Income tax', fees: 'Fees and losses', divs: 'Dividends paid', treasury: 'Shares bought back' };
export const ASSET_KEYS = ['cash', 'ar', 'inv', 'ppe', 'acq'];
const clone = o => JSON.parse(JSON.stringify(o));

export function post(s, t) {
  let dr = 0, cr = 0;
  for (const l of t.lines) { dr += l.dr || 0; cr += l.cr || 0; }
  if (dr !== cr) throw new Error('Unbalanced transaction ' + t.id);
  if (s.txns.some(x => x.id === t.id)) throw new Error('Duplicate transaction ' + t.id);
  for (const l of t.lines) { const d = (l.dr || 0) - (l.cr || 0); s.bal[l.a] = (s.bal[l.a] || 0) + (DEBIT.includes(l.a) ? d : -d); }
  s.txns.push(t);
}
const EXP = ['cogs', 'payroll', 'rent', 'freight', 'opex', 'depn', 'interest', 'tax', 'fees'];
export const profit = s => EXP.reduce((a, k) => a - (s.bal[k] || 0), s.bal.revenue);
export const assets = s => ASSET_KEYS.reduce((a, k) => a + (s.bal[k] || 0), 0);
export const liabilities = s => s.bal.ap + s.bal.dep + (s.bal.debt || 0);
export const claims = s => liabilities(s) + s.bal.equity + profit(s) - (s.bal.divs || 0) - (s.bal.treasury || 0);

export function init() {
  return {
    v: 2, day: 0, chapter: 1,
    bal: { cash: 0, ar: 0, inv: 0, ppe: 0, acq: 0, ap: 0, dep: 0, debt: 0, equity: 0, revenue: 0, cogs: 0, payroll: 0, rent: 0, freight: 0, opex: 0, depn: 0, interest: 0, tax: 0, fees: 0, divs: 0, treasury: 0 },
    txns: [], kits: 0, crates: 0, applied: [], invoices: [], unpaid: [], holders: [],
    schedule: [
      { id: 'ev-pay14', day: CH1.payDay, dir: 'out', amt: CH1.payroll, label: 'Payroll', acct: 'payroll', status: 'due', ch: 1 },
      { id: 'ev-rent21', day: CH1.rentDay, dir: 'out', amt: CH1.rent, label: 'Workshop rent', acct: 'rent', status: 'due', ch: 1 },
    ],
    flags: { capital: false, bought: false, built: false, shipped: false, collected: false },
    checks: {}, ex: {}, c2: { started: false, opt: null, done: false }, co: null, cx: {}, bv: { attempts: [] },
  };
}

/* ---------------- time ---------------- */
function settleEvent(s, e, d) {
  if (e.dir === 'in') {
    post(s, { id: 'tx-' + e.id, day: d, memo: e.label, lines: [{ a: 'cash', dr: e.amt }, { a: 'ar', cr: e.amt }] });
    const inv = s.invoices.find(i => i.id === e.inv); if (inv) inv.status = 'paid';
    if (e.inv === 'INV-001') s.flags.collected = true;
  } else if (e.dir === 'deliver') {
    const units = e.units, rev = units * e.price, cost = Math.round(s.bal.inv * units / Math.max(1, s.crates + s.kits));
    const depApplied = Math.min(s.bal.dep, rev), ar = rev - depApplied;
    const lines = [{ a: 'revenue', cr: rev }];
    if (depApplied) lines.push({ a: 'dep', dr: depApplied });
    if (ar) lines.push({ a: 'ar', dr: ar });
    post(s, { id: 'tx-' + e.id, day: d, memo: `Delivered ${units} crates to ${CH2.customer}, invoice ${e.inv}${depApplied ? ' (deposit applied)' : ''}`, lines });
    post(s, { id: 'tx-' + e.id + '-cogs', day: d, memo: `Cost of ${units} crates delivered`, lines: [{ a: 'cogs', dr: cost }, { a: 'inv', cr: cost }] });
    s.crates = Math.max(0, s.crates - units);
    s.invoices.push({ id: e.inv, customer: CH2.customer, amt: ar, issued: d, due: d + CH2.terms, status: ar ? 'open' : 'paid' });
    if (ar) s.schedule.push({ id: 'ev-col-' + e.inv, day: d + CH2.terms, dir: 'in', amt: ar, label: `${CH2.customer} pays ${e.inv}`, inv: e.inv, status: 'due', ch: 2 });
  } else {
    if (s.bal.cash < e.amt) { s.unpaid.push(e.id); return 'unpaid'; }
    const lines = e.acct === 'ap' ? [{ a: 'ap', dr: e.amt }, { a: 'cash', cr: e.amt }] : [{ a: e.acct, dr: e.amt }, { a: 'cash', cr: e.amt }];
    post(s, { id: 'tx-' + e.id, day: d, memo: e.label, lines });
  }
  e.status = 'done';
  return null;
}
/** Advance day by day: collections, then deliveries, then payments. Stops at a payment it cannot make. */
export function settleTo(s, to) {
  const order = { in: 0, deliver: 1, out: 2 };
  for (let d = s.day + 1; d <= to; d++) {
    // production: crates finish steadily while an order is in build
    const todays = s.schedule.filter(e => e.day === d && e.status === 'due').sort((a, b) => order[a.dir] - order[b.dir]);
    for (const e of todays) { if (settleEvent(s, e, d) === 'unpaid') { s.day = d; return { stop: 'unpaid', ev: e }; } }
    s.day = d;
  }
  return {};
}
export const nextEvent = s => s.schedule.filter(e => e.status === 'due').sort((a, b) => a.day - b.day)[0];

/* ---------------- chapter 2 order ---------------- */
function signOrder(s, opt) {
  const T = CH2.signDay, ot = opt !== 'decline';
  for (const d of CH2.payrollDays) {
    const amt = ot && CH2.overtimeDays.includes(d) ? CH2.payrollOT : CH2.payrollBase;
    s.schedule.push({ id: 'ev-c2-pay' + d, day: d, dir: 'out', amt, label: amt > CH2.payrollBase ? 'Payroll with overtime' : 'Payroll', acct: 'payroll', status: 'due', ch: 2 });
  }
  for (const d of CH2.rentDays) s.schedule.push({ id: 'ev-c2-rent' + d, day: d, dir: 'out', amt: CH1.rent, label: 'Workshop rent', acct: 'rent', status: 'due', ch: 2 });
  if (!ot) return;
  const kitBill = CH2.units * CH2.kitCost;
  post(s, { id: 'tx-c2-kits', day: T, memo: `${CH2.units} crate kits from ${CH2.supplier}, due in ${CH2.supplierTerms} days`, lines: [{ a: 'inv', dr: kitBill }, { a: 'ap', cr: kitBill }] });
  s.kits += CH2.units;
  s.schedule.push({ id: 'ev-c2-supplier', day: T + CH2.supplierTerms, dir: 'out', amt: kitBill, label: `Pay ${CH2.supplier} for kits`, acct: 'ap', status: 'due', ch: 2 });
  const price = opt === 'deposit' ? CH2.depositPrice : CH2.price;
  if (opt === 'deposit') {
    const dep = Math.round(CH2.units * price * CH2.depositPct);
    post(s, { id: 'tx-c2-deposit', day: T, memo: `${CH2.customer} pays a 20% deposit`, lines: [{ a: 'cash', dr: dep }, { a: 'dep', cr: dep }] });
  }
  if (opt === 'staged') {
    s.schedule.push({ id: 'ev-c2-del1', day: T + CH2.stageDay, dir: 'deliver', units: 500, price, inv: 'INV-002', label: 'Deliver lot 1 (500 crates)', status: 'due', ch: 2 });
    s.schedule.push({ id: 'ev-c2-freight', day: T + CH2.stageDay, dir: 'out', amt: CH2.freight, label: 'Extra freight for lot 1', acct: 'freight', status: 'due', ch: 2 });
    s.schedule.push({ id: 'ev-c2-del2', day: T + CH2.buildDays, dir: 'deliver', units: 500, price, inv: 'INV-003', label: 'Deliver lot 2 (500 crates)', status: 'due', ch: 2 });
  } else {
    s.schedule.push({ id: 'ev-c2-del', day: T + CH2.buildDays, dir: 'deliver', units: CH2.units, price, inv: 'INV-002', label: 'Deliver 1,000 crates', status: 'due', ch: 2 });
  }
  // Kits become crates over the build; their cost stays in inventory until each delivery.
  s.crates = s.kits; s.kits = 0;
}
/** Side-effect-free preview of an order option: contribution, cash low point, and the low point if collections slip. */
export function previewOrder(s, opt) {
  const run = (delay, o = opt) => {
    const t = clone(s); t.applied = [];
    const r = reduce(t, { id: 'preview-' + o, type: 'chooseOrder', opt: o });
    const u = r.s; if (r.err) return null;
    let low = u.bal.cash, lowDay = u.day;
    for (let d = u.day + 1; d <= 160; d++) {
      if (delay) for (const e of u.schedule) if (e.dir === 'in' && e.status === 'due' && e.ch === 2 && !e.shifted) { e.day += CH2.delayDays; e.shifted = true; }
      settleTo(u, d);
      if (u.bal.cash < low) { low = u.bal.cash; lowDay = d; }
    }
    return { low, lowDay, end: u.bal.cash, profit: profit(u) - profit(s) };
  };
  const base = run(false), late = run(true), none = opt === 'decline' ? base : run(false, 'decline');
  return { opt, contribution: base.profit - none.profit, low: base.low, lowDay: base.lowDay, lateLow: late.low, end: base.end };
}
export function orderScore(p, best) {
  const obj = best > 0 ? Math.max(0, 50 * p.contribution / best) : 0;
  return { objective: Math.round(obj * 10) / 10, feasibility: p.low >= CH2.floor ? 30 : 0, robustness: p.lateLow >= CH2.floor ? 20 : 0,
    get total() { return Math.round((this.objective + this.feasibility + this.robustness) * 10) / 10; } };
}

/* ---------------- reducer ---------------- */
export function reduce(s0, act) {
  if (s0.applied.includes(act.id)) return { s: s0, dup: true };
  const s = clone(s0); let err = null, info = {};
  const f = s.flags;
  switch (act.type) {
    case 'confirmCapital':
      if (f.capital) { err = 'Capital is already deposited.'; break; }
      post(s, { id: 'tx-cap-you', day: s.day, memo: 'Founder deposit: you', lines: [{ a: 'cash', dr: CH1.each }, { a: 'equity', cr: CH1.each }] });
      post(s, { id: 'tx-cap-dana', day: s.day, memo: 'Founder deposit: Dana', lines: [{ a: 'cash', dr: CH1.each }, { a: 'equity', cr: CH1.each }] });
      s.holders = [{ name: 'You', shares: CH1.shares }, { name: 'Dana (co-founder)', shares: CH1.shares }]; f.capital = true; break;
    case 'buyMaterials':
      if (!f.capital) { err = 'Deposit the founder capital first.'; break; }
      if (f.bought) { err = 'Kits are already on hand.'; break; }
      post(s, { id: 'tx-kits', day: s.day, memo: '200 crate kits from supplier, paid in cash', lines: [{ a: 'inv', dr: CH1.kits * CH1.kitCost }, { a: 'cash', cr: CH1.kits * CH1.kitCost }] });
      s.kits = CH1.kits; f.bought = true; break;
    case 'manufacture':
      if (s.chapter !== 1 || !s.kits) { err = 'No kits to assemble.'; break; }
      s.crates = s.kits; s.kits = 0; f.built = true; info = settleTo(s, CH1.shipDay); break;
    case 'ship': {
      if (s.chapter !== 1 || !s.crates || f.shipped) { err = 'No finished crates to ship.'; break; }
      const rev = s.crates * CH1.price, cost = s.bal.inv, due = s.day + CH1.terms;
      post(s, { id: 'tx-ship', day: s.day, memo: 'Shipped 200 crates to Harbor Greens Co-op, invoice INV-001', lines: [{ a: 'ar', dr: rev }, { a: 'revenue', cr: rev }] });
      post(s, { id: 'tx-cogs', day: s.day, memo: 'Cost of the 200 crates shipped', lines: [{ a: 'cogs', dr: cost }, { a: 'inv', cr: cost }] });
      s.invoices.push({ id: 'INV-001', customer: 'Harbor Greens Co-op', amt: rev, issued: s.day, due, status: 'open' });
      s.schedule.push({ id: 'ev-col-inv001', day: due, dir: 'in', amt: rev, label: 'Harbor Greens pays INV-001', inv: 'INV-001', status: 'due', ch: 1 });
      s.crates = 0; f.shipped = true; break;
    }
    case 'advance': {
      const b = beat(s);
      if (!['payroll', 'rent', 'collect', 'c2run'].includes(b)) { err = 'Finish the current step first.'; break; }
      const ev = nextEvent(s); if (!ev) { err = 'Nothing scheduled.'; break; }
      info = settleTo(s, ev.day); info.ev = ev; break;
    }
    case 'fastForward': {
      if (beat(s) !== 'c2run') { err = 'Nothing to fast-forward.'; break; }
      let ev; while ((ev = nextEvent(s))) { info = settleTo(s, ev.day); if (info.stop) break; }
      break;
    }
    case 'check': {
      const c = (s.checks[act.key] ??= { tries: 0, passed: false, first: null, stage: 0 });
      if (c.passed) { err = 'Already answered.'; break; }
      c.tries++; if (c.first === null) c.first = !!act.correct;
      if (act.correct) c.passed = true; else c.stage = 1;
      break;
    }
    case 'exGuided': {
      const ex = EXERCISES[act.ex];
      if (!ex || ex.stage !== 'guided') { err = 'Unknown guided exercise.'; break; }
      if (s.ex[act.ex]?.done) { err = 'Already completed.'; break; }
      const steps = itemsOf(ex, act.variant), log = act.steps || {};
      let reveals = 0;
      for (const st of steps) {
        const l = log[st.id] || {};
        if (st.worked) continue;
        if (l.revealed) { reveals++; continue; }
        if (!itemOk(st, act.answers?.[st.id])) { err = `Step ${st.id} is not complete.`; break; }
      }
      if (err) break;
      s.ex[act.ex] = { done: true, stage: 'guided', reveals, tries: Object.values(log).reduce((a, l) => a + (l.tries || 0), 0) };
      break;
    }
    case 'exSubmit': {
      const ex = EXERCISES[act.ex];
      if (!ex || ex.stage === 'guided') { err = 'Unknown project.'; break; }
      if (!ex.variants.some(v => v.id === act.variant)) { err = 'Unknown variant.'; break; }
      const g = gradeIndependent(ex, act.variant, act.answers || {});
      const rec = (s.ex[act.ex] ??= { stage: ex.stage, attempts: [] });
      if (ex.stage === 'transfer' && act.mode === 'guided') { err = 'Transfer projects have no guided retry.'; break; }
      rec.attempts.push({ variant: act.variant, mode: act.mode === 'guided' ? 'guided' : 'independent', score: g.score, rows: g.rows });
      if (act.mode !== 'guided' && rec.first == null) rec.first = g.score;
      rec.best = Math.max(rec.best ?? 0, act.mode === 'guided' ? 0 : g.score);
      rec.done = true; info.grade = g; break;
    }
    case 'startCh2':
      if (beat(s) !== 'done1') { err = 'Finish Chapter 1 first.'; break; }
      s.chapter = 2; s.c2.started = true; break;
    case 'chooseOrder': {
      if (s.chapter !== 2 || s.c2.opt) { err = 'The order decision is already made.'; break; }
      if (!ORDER_OPTIONS[act.opt]) { err = 'Unknown option.'; break; }
      info = settleTo(s, CH2.signDay); if (info.stop) break;
      s.c2.opt = act.opt; signOrder(s, act.opt); break;
    }
    case 'startChapter': {
      const n = act.n;
      if (!(n >= 3 && n <= 10) || beat(s) !== 'done' + (n - 1)) { err = 'Finish the previous chapter first.'; break; }
      s.chapter = n; if (n === 3) { s.co = coInit(); s.day += 14; }
      break;
    }
    case 'decide': {
      const n = s.chapter, D = DECISIONS[n];
      if (!D || beat(s) !== `c${n}:decide`) { err = 'There is no decision to make right now.'; break; }
      if (!D.options[act.opt]) { err = 'Unknown option.'; break; }
      const board = decisionBoard(s, n), p = board.find(x => x.opt === act.opt);
      if (!p.feasible) { err = 'That option cannot be funded or does not cover the gap. Pick another.'; break; }
      D.apply(s, act.opt, p);
      if (n < 10) postQuarter(s, `Chapter ${n}`);
      s.cx[n] = { opt: act.opt, objective: p.objective, feasibility: p.feasibility, robustness: p.robustness, total: p.total };
      info.preview = p; break;
    }
    case 'bvSubmit': {
      if (!boardOpen(s)) { err = 'The Board Vote opens after Chapter 10, or once every skill has its guided stage.'; break; }
      const form = nextForm(s.bv.attempts.length);
      if (act.form !== form) { err = 'Unexpected form.'; break; }
      const g = gradeBoard(form, act.answers || {});
      s.bv.attempts.push({ form, score: g.score, part1: g.part1, part2: g.part2, rows: g.rows });
      s.bv.best = Math.max(s.bv.best ?? 0, g.score); info.grade = g; break;
    }
    default: err = 'Unknown action';
  }
  if (err) return { s: s0, err };
  s.applied.push(act.id);
  return { s, info };
}

/* ---------------- story position ---------------- */
export function beat(s) {
  const f = s.flags, ok = k => s.checks[k]?.passed, exd = k => s.ex[k]?.done;
  if (s.chapter === 1) {
    if (!f.capital) return 'keys'; if (!f.bought) return 'stock'; if (!f.built) return 'make'; if (!f.shipped) return 'ship';
    if (s.day < CH1.payDay) return 'payroll'; if (!ok('where')) return 'where';
    if (s.day < CH1.rentDay) return 'rent'; if (!f.collected) return 'collect'; if (!ok('late')) return 'late';
    if (!exd('g1-first-cycle')) return 'g1'; return 'done1';
  }
  if (s.chapter >= 3) {
    const n = s.chapter;
    for (const ex of exercisesFor(n)) if (!exd(ex.id)) return `c${n}:${ex.id}`;
    if (!s.cx[n]) return `c${n}:decide`;
    if (s.unpaid.length) return `c${n}:stuck`;
    if (!ok('c' + n)) return `c${n}:check`;
    return 'done' + n;
  }
  if (!exd('g2-liquidity')) return 'c2g2a';
  if (!exd('g2-proforma')) return 'c2g2b';
  if (!exd('i1-northfield')) return 'c2i1';
  if (!s.c2.opt) return 'c2decide';
  if (s.unpaid.length) return 'c2stuck';
  if (s.schedule.some(e => e.ch === 2 && e.status === 'due')) return 'c2run';
  if (!ok('c2why')) return 'c2check';
  return 'done2';
}

export function replay(actions) {
  let s = init();
  for (const a of actions) { const r = reduce(s, a); if (r.err) return { s, error: r.err, at: a.id }; s = r.s; }
  return { s };
}

/* ---------------- scores ---------------- */
export function ch1Outcome(s) {
  if (!s.checks.late?.passed) return null;
  const met = s.schedule.filter(e => e.ch === 1 && e.dir === 'out' && e.status === 'done').length;
  return Math.round((s.flags.shipped ? 50 : 0) + 30 * (met / 2) + (s.unpaid.length ? 0 : 20));
}
export function ch2Outcome(s, snapshotBeforeOrder) {
  if (!s.c2.opt) return null;
  const base = snapshotBeforeOrder;
  if (!base) return null;
  const previews = Object.keys(ORDER_OPTIONS).map(o => previewOrder(base, o));
  const best = Math.max(...previews.map(p => p.contribution));
  return orderScore(previews.find(p => p.opt === s.c2.opt), best).total;
}
/** Replays to just before the order decision so chapter 2 is scored on what the player could see. */
export function stateBeforeOrder(actions) {
  let s = init();
  for (const a of actions) { if (a.type === 'chooseOrder') return s; const r = reduce(s, a); if (!r.err) s = r.s; }
  return null;
}
export function readiness(s) {
  const map = {};
  for (const [id] of CLUSTERS) map[id] = { guided: false, independent: false, transfer: false };
  for (const [exId, rec] of Object.entries(s.ex)) {
    const ex = EXERCISES[exId]; if (!ex || !rec.done) continue;
    if (ex.stage === 'guided') map[ex.cluster].guided = true;
    if (ex.stage !== 'guided' && (rec.best ?? 0) >= 70) map[ex.cluster][ex.stage] = true;
  }
  const done = Object.values(map).reduce((a, m) => a + STAGES.filter(k => m[k]).length, 0);
  return { map, done, total: CLUSTERS.length * STAGES.length };
}
export function boardOpen(s) {
  if (beat(s) === 'done10') return true;
  const r = readiness(s); return Object.values(r.map).every(m => m.guided);
}
/** Founder wealth: the realized exit, or the stake at Chapter 10's base DCF. */
export const wealth = s => s.co?.exit?.you ?? null;
export function score(actions) {
  const { s, error } = replay(actions);
  const b = beat(s);
  const outcomes = { 1: ch1Outcome(s), 2: s.c2.opt && (b === 'done2' || s.chapter > 2) ? ch2Outcome(s, stateBeforeOrder(actions)) : null };
  for (let n = 3; n <= 10; n++) outcomes[n] = s.cx[n] && (s.chapter > n || b === 'done' + n) ? s.cx[n].total : null;
  let learning = 0;
  for (const [exId, rec] of Object.entries(s.ex)) {
    const ex = EXERCISES[exId]; if (!ex || !rec.done) continue;
    if (ex.stage === 'guided') learning += 10 + (rec.reveals ? 0 : 5);
    else learning += 0.3 * (rec.first ?? 0) + 0.1 * (rec.best ?? 0);
  }
  for (const c of Object.values(s.checks)) if (c.first) learning += 5;
  const out = Object.values(outcomes).filter(x => x != null).reduce((a, b) => a + b, 0);
  const done = Object.values(outcomes).filter(x => x != null).length;
  const final = s.bv.best ?? null;
  return { error, chapter: s.chapter, chaptersDone: done, outcomes, learning: Math.round(learning), final, total: Math.round(out + learning + (final ?? 0)), readiness: readiness(s), cash: s.bal.cash, day: s.day, wealth: wealth(s) };
}
