// The Board Vote: open-book practice final (docs/board-vote.md). Forms A and B value a project,
// Form C values an acquisition. Answers come from the exhibit data through the finance functions;
// follow-through credit applies the player's own earlier values; a 10% fallback rate can be chosen.
import { daysOf, cashConversionCycle, fundingPlug, assetBeta, leveredBeta, marketDV, capm, wacc, fcf, npv, annuityPV } from './finance.js';

const pct = x => +(x * 100).toFixed(6);
export const FORM_ORDER = ['A', 'B', 'C'];
export const nextForm = n => FORM_ORDER[n % FORM_ORDER.length];

const DIRECTORS_AB = [
  { q: '“Debt costs less than equity. Should we always replace equity with debt when that is true?”', c: ['Yes', 'No'], ca: 1,
    r: ['More debt makes equity riskier and raises borrowing and distress costs, so cheap debt alone does not lower WACC', 'Debt is cheaper, so WACC always falls as debt rises', 'Equity has no cost because dividends are optional'], ra: 0 },
  { q: '“If the interest tax shield is positive, is more debt necessarily good for the firm?”', c: ['Yes', 'No'], ca: 1,
    r: ['The tax saving is real, but expected distress and other financing costs can outweigh it', 'Tax shields are worthless in practice', 'Yes: any positive shield adds value whatever the leverage'], ra: 0 },
  { q: '“Should we discount the existing operation and the new project at the same company-wide WACC?”', c: ['Always', 'Only if their risk and financing match'], ca: 1,
    r: ['The rate must match each project’s systematic risk; too high a rate rejects safer positive-NPV projects', 'One rate keeps things consistent, which is what matters', 'Projects should always use a higher rate than the firm'], ra: 0 },
];
const DIRECTORS_C = [
  { q: '“If we pay down debt, does our cost of equity fall?”', c: ['Yes', 'No'], ca: 0,
    r: ['Equity beta falls as leverage falls, so CAPM gives a lower cost of equity; WACC does not fall beyond the lost tax shield', 'No: the cost of equity is set by the market and never changes', 'Yes, and WACC falls by the same amount'], ra: 0 },
  { q: '“Equity issues lower the share price, so should we never issue equity?”', c: ['Never issue', 'Equity can still be right'], ca: 1,
    r: ['The price reaction reflects information asymmetry; equity is still right when debt capacity or distress costs bind', 'Issuing equity always destroys value', 'The price falls only because of underwriting fees'], ra: 0 },
  { q: '“The target’s revenue is volatile. Should we add one point to its cost of equity?”', c: ['Yes', 'No'], ca: 1,
    r: ['Under CAPM only systematic risk, already in beta, is priced; model volatility in the cash-flow scenarios', 'Yes: more volatility always needs a higher rate', 'Add two points to be safe'], ra: 0 },
];

/* ---------------- form data ---------------- */
const A = {
  id: 'A', title: 'Form A · The wash hub', kind: 'project',
  p1: { cash: 12, ar: 42, inv: 55, nfa: 81, ap: 31, debt: 49, eq: 84, std: 30, res: 45, fee: 1.0, shock: 12 },
  ev: { sales: 365, cogs: 292, ar: 40, inv: 48, ap: 30, nfa: 77, nwc: 58, ebit: 24, coc: 0.12 },
  peers: [{ k: 'p1', n: 'CleanLoop', what: 'Industrial crate and pallet washing', be: 1.2, raw: { debt: 50, sh: 15, px: 10 } }, { k: 'p2', n: 'WashGrid', what: 'Contract washing depots', be: 1.5, dv: 0.4 }, { k: 'x', n: 'QuickCart', what: 'Online marketplace (shares our customers)', be: 2.0, dv: 0.15 }],
  tdv: 0.3, y: [3.2, 4.0, 5.1], rf: 0.04, erp: 0.06, rd: 0.07,
  cf: { eq: 135, nwc0: 15, ebit: [28, 36, 40], dep: [15, 15, 15], capex: [12, 13, 14], dnwc: [4, 3, 2], credit: 6, interest: [4.2, 3.9, 3.6] },
  term: { base: { g: 0.02 }, down: { g: 0 } },
  directors: DIRECTORS_AB,
};
const B = {
  id: 'B', title: 'Form B · Tracking and repair line', kind: 'project',
  p1: { cash: 16, ar: 31, inv: 44, nfa: 99, ap: 36, debt: 50, eq: 88, std: 24, res: 35, fee: 0.8, shock: 10 },
  ev: { sales: 365, cogs: 292, ar: 30, inv: 40, ap: 34, nfa: 94, nwc: 36, ebit: 16, coc: 0.11 },
  peers: [{ k: 'p1', n: 'TagWorks', what: 'Crate tracking and repair services', be: 1.25, raw: { debt: 30, sh: 12, px: 10 } }, { k: 'p2', n: 'RepairTrace', what: 'Repair and asset-tracking depots', be: 1.6, dv: 0.375 }, { k: 'x', n: 'ParcelPool', what: 'Retail distributor (shares our customers)', be: 0.68, dv: 0.45 }],
  tdv: 0.4, y: [3.2, 4.0, 5.1], rf: 0.04, erp: 0.05, rd: 0.08,
  cf: { eq: 150, nwc0: 15, ebit: [30, 36, 36], dep: [13, 13, 13], capex: [10, 9, 10], dnwc: [3, 2, 2], credit: 4, interest: [4.8, 4.5, 4.2] },
  term: { base: { mult: 3.0 }, down: { mult: 2.5 } },
  directors: DIRECTORS_AB,
};
const Cf = {
  id: 'C', title: 'Form C · The Buyout', kind: 'acquisition',
  p1: { cash: 14, ar: 38, inv: 50, nfa: 92, ap: 33, debt: 45, eq: 86, std: 28, res: 42, fee: 0.9, shock: 9 },
  ev: { sales: 438, cogs: 365, ar: 48, inv: 45, ap: 25, nfa: 88, nwc: 68, ebit: 20, coc: 0.10 },
  peers: [{ k: 'p1', n: 'RinseCo', what: 'Commercial crate washing', be: 1.4, dv: 0.3 }, { k: 'p2', n: 'CycleWash', what: 'Wash-and-repair depots', be: 1.05, raw: { debt: 40, sh: 20, px: 8 } }, { k: 'x', n: 'FreshBox', what: 'Meal-kit retailer (shares our customers)', be: 0.75, dv: 0.1 }],
  tdv: 0.25, y: [3.0, 4.5, 5.2], rf: 0.045, erp: 0.055, rd: 0.07,
  cf: { ebit: [40, 44, 46], dep: [12, 12, 12], capex: [14, 14, 15], dnwc: [3, 3, 2] },
  term: { base: { g: 0.02 }, down: { mult: 6.0 } },
  deal: { cash: 18, debt: 60, sh: 50000, ask: 6.80, syn: 6, synN: 3, integ: 10 },
  directors: DIRECTORS_C,
};
export const FORMS = { A, B, C: Cf };

/* ---------------- keys ---------------- */
export function boardKey(F, r) {
  const p = F.p1, e = F.ev;
  const assets = p.cash + p.ar + p.inv + p.nfa, sources = p.ap + p.debt + p.eq, plug = fundingPlug([p.cash, p.ar, p.inv, p.nfa], [p.ap, p.debt, p.eq]);
  const dso = daysOf(e.ar, e.sales), dio = daysOf(e.inv, e.cogs), dpo = daysOf(e.ap, e.cogs), nopat = e.ebit * 0.75, ic = e.nfa + e.nwc;
  const raw = F.peers.find(x => x.raw), dvraw = marketDV(raw.raw.debt, raw.raw.sh, raw.raw.px);
  const ba = F.peers.slice(0, 2).map(x => assetBeta(x.be, x.raw ? dvraw : x.dv)), avg = (ba[0] + ba[1]) / 2;
  const be = leveredBeta(avg, F.tdv), re = capm(F.rf, be, F.erp), w = wacc(1 - F.tdv, re, F.tdv, F.rd, 0.25);
  const R = r ?? w, c = F.cf;
  const f = c.ebit.map((x, i) => fcf({ ebit: x, tax: 0.25, dep: c.dep[i], capex: c.capex[i], dNwc: c.dnwc[i], credit: i === 0 ? (c.credit || 0) : 0 }));
  const tvOf = t => t.g != null ? f[2] * (1 + t.g) / (R - t.g) : t.mult * (c.ebit[2] + c.dep[2]);
  const tv = tvOf(F.term.base), tvd = tvOf(F.term.down), pv = x => x / (1 + R) ** 3;
  const k = { assets, sources, plug, draw: plug, stdHead: p.std - plug, resHead: p.res - plug, resShock: p.res - plug - p.shock, dso, dio, dpo, ccc: cashConversionCycle(dio, dso, dpo), nwc: e.nwc, nopat, ic, charge: e.coc * ic, eva: nopat - e.coc * ic, roic: nopat / ic, dvraw, ba, avg, be, re, w, f, tv, pvtv: pv(tv), tvd };
  if (F.kind === 'project') {
    const f0 = -(c.eq + c.nwc0), base = npv(R, [f0, ...f]);
    Object.assign(k, { f0, npv: base + pv(tv), dnpv: base + pv(tvd) });
  } else {
    const D = F.deal, opv = npv(R, [0, ...f]), ev = opv + pv(tv), eq = ev + D.cash - D.debt, syn = annuityPV(D.syn, R, D.synN) - D.integ;
    Object.assign(k, { ev, eq, ps: eq * 1000 / D.sh, syn, maxps: (eq + syn) * 1000 / D.sh, dps: (opv + pv(tvd) + D.cash - D.debt) * 1000 / D.sh });
  }
  return k;
}

/* ---------------- exhibits ---------------- */
const row = (l, k, ...v) => [l, k, ...v];
export function boardExhibits(F) {
  const p = F.p1, e = F.ev, c = F.cf;
  const t = [
    { title: 'Exhibit 1 · Operating forecast and credit offers ($000)', cols: ['Item', 'Value'], rows: [row('Forecast minimum cash', 'cash', p.cash), row('Forecast receivables', 'ar', p.ar), row('Forecast inventory', 'inv', p.inv), row('Forecast net fixed operating assets', 'nfa', p.nfa), row('Forecast payables and accruals', 'ap', p.ap), row('Existing debt at forecast date', 'debt', p.debt), row('Closing equity including forecast earnings', 'eq', p.eq), row('Standard line limit', 'std', p.std), row('Reserve line limit', 'res', p.res), row('Reserve line commitment fee (after the forecast window)', 'fee', p.fee), row('Extra draw needed if the disclosed supplier shock occurs', 'shock', p.shock)] },
    { title: 'Exhibit 2 · Latest year and next-year EVA inputs ($000; 365-day year; EVA on capital at the start of next year)', cols: ['Item', 'Value'], rows: [row('Credit sales', 'sales', e.sales), row('COGS', 'cogs', e.cogs), row('Ending receivables', 'ar2', e.ar), row('Ending inventory', 'inv2', e.inv), row('Ending trade payables', 'ap2', e.ap), row('Opening net fixed operating assets for next year', 'nfa2', e.nfa), row('Opening operating NWC for next year', 'nwc2', e.nwc), row('Next-year EBIT (forecast)', 'ebit2', e.ebit), row('Tax rate', 'tax', '25%'), row('Cost of capital for existing operations', 'coc', pct(e.coc) + '%')] },
    { title: `Exhibit 3 · Peers${F.kind === 'acquisition' ? ' for SpinWash Co. (target)' : ' and project funding'} (market debt weights, zero debt beta)`, cols: ['Company', 'Business', 'Equity beta', 'Leverage'], rows: F.peers.map(x => row(x.n, x.k, x.what, x.be, x.raw ? `Debt ${x.raw.debt}; ${x.raw.sh} shares at $${x.raw.px}` : `D/V ${pct(x.dv)}%`)) },
    { title: 'Market and financing inputs', cols: ['Input', 'Value'], rows: [row('3-month bill / 30-year bond / historical long bond', 'y', `${F.y[0]}% / ${F.y[1]}% / ${F.y[2]}%`), row('Equity risk premium', 'erp', pct(F.erp).toFixed(1) + '%'), row('Target debt ÷ value', 'tdv', pct(F.tdv) + '%'), row(F.kind === 'acquisition' ? 'Quoted debt cost' : 'Quoted project debt cost', 'rd', pct(F.rd) + '%'), row('Corporate tax', 'tx', '25%')] },
  ];
  if (F.kind === 'project') {
    t.push({ title: 'Exhibit 4 · Project cash flows ($000; year-end; values already include incremental EBIT effects)', cols: ['', 'Year 0', 'Year 1', 'Year 2', 'Year 3'], rows: [row('Equipment', 'eq0', -c.eq, '', '', ''), row('Initial operating NWC', 'nwc0', -c.nwc0, '', '', ''), row('EBIT', 'ebit', '', ...c.ebit), row('Depreciation', 'dep', '', ...c.dep), row('Capex', 'capex', '', ...c.capex), row('Increase in NWC', 'dnwc', '', ...c.dnwc), row('Tax credit (usable once)', 'credit', '', c.credit, 0, 0), row('Headquarters allocation (unchanged if approved)', 'hq', '', 3, 3, 3), row('Feasibility study (already paid)', 'sunk', 7, '', '', ''), row(`Interest on the project loan (${pct(F.rd)}%)`, 'int', '', ...c.interest)] });
    t.push({ title: 'Terminal assumptions (no separate NWC recovery)', cols: ['Case', 'Assumption'], rows: [row('Base', 'tb', F.term.base.g != null ? 'Year-4 FCF grows 2% from year 3, continuing at 2%' : `Sell for ${F.term.base.mult.toFixed(1)}× year-3 EBITDA at the end of year 3`), row('Downside', 'td', F.term.down.g != null ? 'Perpetual growth 0%' : `Sell for ${F.term.down.mult.toFixed(1)}× year-3 EBITDA`), row('Fallback rate if you prefer not to carry your own WACC', 'fb', '10%')] });
  } else {
    const D = F.deal;
    t.push({ title: 'Exhibit 4 · SpinWash standalone forecast ($000; valuation at closing, year-end)', cols: ['', 'Year 1', 'Year 2', 'Year 3'], rows: [row('EBIT', 'ebit', ...c.ebit), row('Depreciation', 'dep', ...c.dep), row('Capex', 'capex', ...c.capex), row('Increase in NWC', 'dnwc', ...c.dnwc), row('Interest on SpinWash debt', 'int', 4.2, 4.2, 4.2), row('Seller’s head-office charge (stays with the seller)', 'hq', 4, 4, 4)] });
    t.push({ title: 'Deal terms', cols: ['Item', 'Value'], rows: [row('Terminal base', 'tb', 'Year-4 FCF grows 2% from year 3, continuing at 2%'), row('Terminal downside', 'td', 'Sell for 6.0× year-3 EBITDA at the end of year 3'), row('Excess cash / debt at closing', 'cd', `${D.cash} / ${D.debt}`), row('Shares outstanding', 'sh', D.sh.toLocaleString('en-US')), row('Seller’s asking price', 'ask', `$${D.ask.toFixed(2)} a share`), row('Synergies (after tax, target risk)', 'syn', `${D.syn} a year in years 1–3; integration ${D.integ} at closing`), row('Our due-diligence spend (already paid)', 'dd', 2), row('Fallback rate', 'fb', '10%')] });
  }
  return t;
}

/* ---------------- items ---------------- */
const choice = (id, part, pts, label, options, answer, accept) => ({ id, part, pts, kind: 'choice', label, options, answer, accept });
const num = (id, part, pts, label, unit, answer, ft, extra = {}) => ({ id, part, pts, kind: 'num', label, unit, answer, ft, ...extra });
export function boardItems(F) {
  const k = boardKey(F), proj = F.kind === 'project', c = F.cf;
  const rate = x => (x.rate === 1 ? 0.10 : Number.isFinite(x.w) ? x.w / 100 : k.w);
  const T = (x, t, R) => t.g != null ? (Number.isFinite(x.f3) ? x.f3 : k.f[2]) * (1 + t.g) / (R - t.g) : t.mult * (c.ebit[2] + c.dep[2]);
  const ok = v => (Number.isFinite(v) ? v : NaN);
  const own = (x, key, i) => (Number.isFinite(x[key]) ? x[key] : k.f[i]);
  const it = [
    num('assets', 1, 2, 'Forecast total assets', '$000', k.assets),
    num('sources', 1, 2, 'Sources before the new borrowing', '$000', k.sources),
    num('plug', 1, 4, 'Funding plug (minimum draw)', '$000', k.plug, x => x.assets - x.sources),
    choice('facility', 1, 2, 'Facility', ['Standard line', 'Reserve line'], 1),
    num('draw', 1, 2, 'Initial draw', '$000', k.plug, x => x.plug),
    num('dso', 1, 1, 'Receivable days (sales)', 'days', k.dso), num('dio', 1, 1, 'Inventory days (COGS)', 'days', k.dio), num('dpo', 1, 1, 'Payable days (COGS)', 'days', k.dpo),
    num('ccc', 1, 2, 'Cash cycle', 'days', k.ccc, x => cashConversionCycle(x.dio, x.dso, x.dpo)),
    choice('cccw', 1, 1, 'What the cash cycle measures', ['Days of operations the company finances between paying suppliers and collecting from customers', 'Days until the loan is repaid', 'Days of sales held as cash'], 0),
    num('nwc', 1, 2, 'Ending operating NWC', '$000', k.nwc, null, { note: 'Receivables + inventory − trade payables' }),
    num('nopat', 1, 1.5, 'Next-year NOPAT', '$000', k.nopat), num('ic', 1, 1.5, 'Beginning invested capital', '$000', k.ic),
    num('charge', 1, 1.5, 'Capital charge', '$000', k.charge, x => F.ev.coc * x.ic),
    num('eva', 1, 1.5, 'EVA', '$000', k.eva, x => x.nopat - x.charge),
    choice('grow', 1, 2, 'Does growth add value if new capital earns the same return as current capital?', ['Yes: the return on capital exceeds the cost of capital', 'No: the return on capital is below the cost of capital', 'Yes: growth always adds value'], k.roic > F.ev.coc ? 0 : 1),
  ];
  F.directors.forEach((d, i) => { it.push(choice(`d${i + 1}c`, 1, 1, `Director ${i + 1}: ${d.q}`, d.c, d.ca), choice(`d${i + 1}r`, 1, 3, `Director ${i + 1}: your reasoning`, d.r, d.ra)); });
  const raw = F.peers.find(x => x.raw), rawI = F.peers.indexOf(raw);
  it.push(
    { id: 'peers', part: 2, pts: 3, kind: 'picks', label: 'Peers to use', options: F.peers.map(x => [x.k, x.n]), answer: ['p1', 'p2'] },
    choice('pwhy', 2, 1, `Why leave out ${F.peers[2].n}?`, ['Different business model, so different systematic risk, even though it shares our customers', 'Its beta is unusual', 'It is too small'], 0),
    num('dvraw', 2, 1, `${raw.n} market debt ÷ value`, '%', pct(k.dvraw)),
    num('ba1', 2, 1.5, `${F.peers[0].n} asset beta`, 'beta', k.ba[0], rawI === 0 ? x => (1 - x.dvraw / 100) * F.peers[0].be : null),
    num('ba2', 2, 1.5, `${F.peers[1].n} asset beta`, 'beta', k.ba[1], rawI === 1 ? x => (1 - x.dvraw / 100) * F.peers[1].be : null),
    num('be', 2, 3, 'Target equity beta', 'beta', k.be, x => leveredBeta((x.ba1 + x.ba2) / 2, F.tdv)),
    choice('rf', 2, 1, 'Risk-free rate', F.y.map((v, i) => `${v}% (${['3-month bill', '30-year bond', 'historical long bond'][i]})`), 1),
    num('re', 2, 2, 'Cost of equity', '%', pct(k.re), x => pct(capm(F.rf, x.be, F.erp))),
    num('w', 2, 4, 'After-tax WACC', '%', pct(k.w), x => pct(wacc(1 - F.tdv, x.re / 100, F.tdv, F.rd, 0.25))),
  );
  if (proj) {
    it.push(num('f0', 2, 3, 'FCF year 0', '$000', k.f0), num('f1', 2, 3, 'FCF year 1', '$000', k.f[0]), num('f2', 2, 3, 'FCF year 2', '$000', k.f[1]), num('f3', 2, 3, 'FCF year 3', '$000', k.f[2]),
      { id: 'treat', part: 2, pts: 4, kind: 'classify', label: 'Treatment in unlevered FCF', options: ['Include', 'Exclude'], items: [['Headquarters allocation', 'Exclude'], ['Feasibility study already paid', 'Exclude'], ['Interest on the project loan', 'Exclude'], ['Year-1 tax credit', 'Include']] });
  } else {
    it.push(num('f1', 2, 4, 'FCF year 1', '$000', k.f[0]), num('f2', 2, 4, 'FCF year 2', '$000', k.f[1]), num('f3', 2, 4, 'FCF year 3', '$000', k.f[2]),
      { id: 'treat', part: 2, pts: 4, kind: 'classify', label: 'Treatment in SpinWash’s unlevered FCF', options: ['Include', 'Exclude'], items: [['Interest on SpinWash debt', 'Exclude'], ['Seller’s head-office charge', 'Exclude'], ['Our due-diligence spend', 'Exclude'], ['Increase in NWC, as an outflow', 'Include']] });
  }
  it.push(
    choice('rate', 2, 0, 'Rate you will use downstream (both earn credit when used consistently)', ['My WACC above', 'The supplied 10% fallback'], 0, [0, 1]),
    num('tv', 2, 4, 'Base terminal value', '$000', k.tv, x => T(x, F.term.base, rate(x))),
    choice('tvt', 2, 3, 'Where the terminal value sits on the timeline', ['End of year 3', 'End of year 4', 'Today'], 0),
    num('pvtv', 2, 3, 'Present value of the terminal value', '$000', k.pvtv, x => ok(x.tv) / (1 + rate(x)) ** 3),
  );
  if (proj) {
    const pv = (x, tvx) => npv(rate(x), [Number.isFinite(x.f0) ? x.f0 : k.f0, own(x, 'f1', 0), own(x, 'f2', 1), own(x, 'f3', 2)]) + tvx / (1 + rate(x)) ** 3;
    it.push(
      num('npv', 2, 6, 'Base NPV', '$000', k.npv, x => pv(x, ok(x.tv))),
      F.id === 'A'
        ? choice('rec', 2, 6, 'Board action', [`Reserve line, draw ${k.plug}; approve: NPV positive in base and downside, with terminal-value dependence noted`, `Standard line, draw ${k.plug}; approve`, `Reserve line, draw ${k.plug}; reject the project`, `Standard line, draw ${k.plug + 12}; defer`], 0)
        : choice('rec', 2, 6, 'Board action', [`Reserve line, draw ${k.plug}; approve conditionally or renegotiate: the downside turns NPV negative (break-even exit ≈ 2.58×)`, `Reserve line, draw ${k.plug}; approve with a quantified case that the downside is unlikely`, `Standard line, draw ${k.plug}; approve unconditionally`, `Reserve line; reject outright because NPV is negative`], 0, [0, 1]),
      num('dnpv', 2, 2, 'Downside NPV', '$000', k.dnpv, x => pv(x, T(x, F.term.down, rate(x)))),
      choice('sens', 2, 2, 'What the downside changes', F.id === 'A' ? ['Approval holds, but most value is terminal, so keep testing the growth assumption', 'Approval no longer holds', 'Nothing: the downside is irrelevant'] : ['The downside turns NPV negative, so approval depends on exit terms', 'Approval holds whatever the exit multiple', 'The downside raises NPV'], 0),
    );
  } else {
    const D = F.deal, opv = x => npv(rate(x), [0, own(x, 'f1', 0), own(x, 'f2', 1), own(x, 'f3', 2)]);
    it.push(
      num('ev', 2, 2, 'SpinWash enterprise value', '$000', k.ev, x => opv(x) + ok(x.tv) / (1 + rate(x)) ** 3),
      num('eq', 2, 2, 'Equity value', '$000', k.eq, x => x.ev + D.cash - D.debt),
      num('ps', 2, 2, 'Value per share', 'ps', k.ps, x => x.eq * 1000 / D.sh),
      num('maxps', 2, 3, 'Maximum price per share including net synergies', 'ps', k.maxps, x => (x.eq + annuityPV(D.syn, rate(x), D.synN) - D.integ) * 1000 / D.sh),
      choice('rec', 2, 3, `Recommendation on the $${D.ask.toFixed(2)} ask`, [`Walk away or counter at no more than about $${k.maxps.toFixed(2)}, citing the downside`, 'Accept: synergies justify the ask', 'Counter above the ask to win the deal'], 0),
      num('dps', 2, 2, 'Downside value per share', 'ps', k.dps, x => (opv(x) + T(x, F.term.down, rate(x)) / (1 + rate(x)) ** 3 + D.cash - D.debt) * 1000 / D.sh),
      choice('sens', 2, 2, 'What the downside changes', ['It widens the gap to the ask, which strengthens walking away or countering low', 'It supports paying the ask', 'Nothing: only the base case matters'], 0),
    );
  }
  return it;
}

const TOL = { days: 0.5, '%': 0.05, '$000': 0.05, beta: 0.005, ps: 0.02 };
const close = (got, want, unit) => typeof got === 'number' && Number.isFinite(got) && Number.isFinite(want) && Math.abs(got - want) <= Math.max(Math.abs(want) * 0.01, TOL[unit] ?? 0.05);
/** Grade a submitted form. Follow-through applies the player's own earlier numbers and chosen rate. */
export function gradeBoard(formId, answers) {
  const F = FORMS[formId], items = boardItems(F), x = {};
  for (const it of items) { const v = answers?.[it.id]; x[it.id] = typeof v === 'number' && Number.isFinite(v) ? v : (it.kind === 'num' ? NaN : v); }
  const fb = boardKey(F, 0.10);
  const rows = items.map(it => {
    const got = answers?.[it.id]; let pts = 0, ok = false, via = '';
    if (it.kind === 'num') {
      ok = close(got, it.answer, it.unit);
      if (!ok && x.rate === 1 && fb[it.id] != null && close(got, typeof fb[it.id] === 'number' ? fb[it.id] : NaN, it.unit)) { ok = true; via = '10% fallback'; }
      if (!ok && it.ft) { let w = NaN; try { w = it.ft(x); } catch { w = NaN; } if (close(got, w, it.unit)) { ok = true; via = 'follow-through'; } }
      pts = ok ? it.pts : 0;
    } else if (it.kind === 'choice') { ok = (it.accept ?? [it.answer]).includes(got); pts = ok ? it.pts : 0; }
    else if (it.kind === 'picks') { const g = Array.isArray(got) ? got : []; const hit = it.answer.filter(k => g.includes(k)).length, miss = g.filter(k => !it.answer.includes(k)).length; pts = Math.max(0, it.pts * (hit - miss) / it.answer.length); ok = pts === it.pts; }
    else if (it.kind === 'classify') { const g = Array.isArray(got) ? got : []; const n = it.items.filter(([, w], i) => g[i] === w).length; pts = it.pts * n / it.items.length; ok = n === it.items.length; }
    return { id: it.id, part: it.part, ok, via, pts: Math.round(pts * 100) / 100, max: it.pts };
  });
  const sum = p => Math.round(rows.filter(r => r.part === p).reduce((a, r) => a + r.pts, 0) * 10) / 10;
  const part1 = sum(1), part2 = sum(2), score = Math.round((part1 + part2) * 10) / 10;
  return { rows, part1, part2, score, ready: score >= 80 && part1 >= 28 && part2 >= 42 };
}
