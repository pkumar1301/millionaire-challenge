// Learning content: guided scenarios and independent projects (design-spec §11).
// Every answer is computed from the exhibit data with the shared finance functions,
// so the browser, the tests and the server grade identically. Money here is in $000
// unless a table says otherwise. All companies and numbers are fictional.
import { daysOf, cashConversionCycle, fundingNeed, fundingPlug, sustainableGrowth } from './finance.js';
import { LATER, FORMULAS_LATER } from './later.js';

export const CLUSTERS = [
  ['S1', 'Statements, ratios, cash cycle, sources and uses', ['Ch 1', 'Ch 2', 'Ch 6']],
  ['S2', 'Minimum cash, pro forma funding, ROE, sustainable growth', ['Ch 2', 'Ch 3', 'Ch 6']],
  ['S3', 'Capital structure, tax shields, distress, signaling, payout', ['Ch 3', 'Ch 6', 'Ch 7']],
  ['S4', 'Incremental FCF, NPV, IRR, tax credits, working capital', ['Ch 4', 'Ch 5', 'Ch 9']],
  ['S5', 'Comparables, unlevering and relevering, CAPM, WACC', ['Ch 5', 'Ch 8', 'Ch 9']],
  ['S6', 'DCF, terminal value, multiples, EV to equity per share', ['Ch 5', 'Ch 8', 'Ch 10']],
  ['S7', 'APV, financing side effects, synergies', ['Ch 8', 'Ch 9', 'Ch 10']],
  ['S8', 'Economic value added and value-creating growth', ['Ch 7', 'Ch 9', 'Final']],
];
export const STAGES = ['guided', 'independent', 'transfer'];

const r1 = x => Math.round(x * 10) / 10;

/* ---------------- Formula Book: general examples, never the current case ---------------- */
export const FORMULAS = [
  { id: 'days', title: 'Collection, inventory and payables periods', f: 'Collection period = 365 × receivables ÷ sales\nInventory days = 365 × inventory ÷ COGS\nPayables period = 365 × payables ÷ COGS', when: 'How long cash is tied up in customers and stock, and how long suppliers finance you. State the denominator.', ex: 'A bakery with sales of 730 and receivables of 40: 365 × 40 ÷ 730 = 20 days.' },
  { id: 'ccc', title: 'Cash conversion cycle', f: 'Cash cycle = inventory days + collection period − payables period', when: 'Days of operations the company must finance itself between paying suppliers and collecting from customers.', ex: 'Inventory 30 + collection 25 − payables 20 = 35 days.' },
  { id: 'su', title: 'Sources and uses of funds', f: 'Use: an asset goes up or a liability/equity goes down\nSource: an asset goes down or a liability/equity goes up\nTotal sources = total uses', when: 'Where money came from and went between two balance sheets.', ex: 'Equipment +12 is a use; a new bank loan +8 and cash −4 are sources: 12 = 8 + 4.' },
  { id: 'trough', title: 'Peak borrowing from a cash forecast', f: 'Pre-financing cash path = opening cash + cumulative flows\nPeak borrowing = cash floor − lowest point of the path', when: 'How big a credit line must be to keep the minimum cash balance through the worst week.', ex: 'Opening 10, floor 4, flows −9 then +7: path 1, 8; trough 1; peak borrowing 3.' },
  { id: 'plug', title: 'Pro forma funding plug', f: 'Total assets (with minimum cash) − payables − existing debt − closing equity = new financing needed\nClosing equity = opening equity + net income − dividends', when: 'Balance-sheet financing need at a date. It is a different question from the intra-period cash trough.', ex: 'Assets 80; payables 15, debt 20, equity 38 → plug 7.' },
  { id: 'sgr', title: 'ROE and sustainable growth', f: 'ROE = net income ÷ equity (state beginning or ending)\nSustainable growth = ROE × (1 − payout ratio)', when: 'Fastest growth without new equity at constant leverage and asset intensity.', ex: 'Net income 6 on beginning equity 40 → ROE 15%; payout 1/3 → sustainable growth 10%.' },
];

/* ---------------- Chapter 1 · guided: your first cash cycle (S1) ---------------- */
const G1 = {
  id: 'g1-first-cycle', cluster: 'S1', stage: 'guided', chapter: 1, who: 'priya',
  title: 'Your first cash cycle', formulas: ['days', 'ccc', 'su'],
  intro: 'Every cash cycle on the exam is this same story with bigger numbers. Let us measure ours.',
  variants: [{ id: 'base', d: { buy: 0, ship: 7, paid: 37, supplierDays: 0, cash0: 50, cash14: 42, ar0: 0, ar14: 13, re0: 0, re14: 5 } }],
  exhibit: d => ({ tables: [
    { title: 'Order timeline (days)', cols: ['Event', 'Day'], rows: [['Kits bought and paid in cash', 'buy', d.buy], ['Crates shipped and invoiced', 'ship', d.ship], ['Harbor Greens paid', 'paid', d.paid]] },
    { title: 'Balance sheet, $000', cols: ['', 'Day 0 (after deposits)', 'Day 14'], rows: [['Cash', 'cash', d.cash0, d.cash14], ['Receivables', 'ar', d.ar0, d.ar14], ['Inventory', 'inv', 0, 0], ['Contributed equity', 'eq', 50, 50], ['Retained profit', 're', d.re0, d.re14]] },
  ] }),
  steps: d => [
    { id: 'dio', kind: 'num', unit: 'days', label: 'Inventory days: from buying the kits to shipping the crates', answer: d.ship - d.buy, cells: ['buy', 'ship'], formula: 'Inventory days = ship day − purchase day', sub: `${d.ship} − ${d.buy} = ${d.ship - d.buy}`, worked: true, explain: 'The kits sat with us, first as kits and then as crates, for 7 days.' },
    { id: 'dso', kind: 'num', unit: 'days', label: 'Collection period: from invoice to payment', answer: d.paid - d.ship, cells: ['ship', 'paid'], formula: 'Collection period = payment day − invoice day', sub: `${d.paid} − ${d.ship}`, hint: 'Count from the day we invoiced, not the day we bought kits.', explain: 'Harbor Greens took 30 days to pay.', fresh: { q: 'If a customer invoiced on day 7 paid on day 52, what is the collection period?', answer: 45, unit: 'days' } },
    { id: 'dpo', kind: 'num', unit: 'days', label: 'Payables period: how long our supplier waited', answer: d.supplierDays, cells: ['buy'], formula: 'Payables period = supplier payment day − purchase day', sub: 'Paid in cash on the day we bought', hint: 'We paid for the kits on the day we bought them.', explain: 'Zero: the supplier financed none of the cycle.', fresh: { q: 'If the supplier had given us 10 days to pay, what would the payables period be?', answer: 10, unit: 'days' } },
    { id: 'ccc', kind: 'num', unit: 'days', label: 'Cash cycle', answer: cashConversionCycle(d.ship - d.buy, d.paid - d.ship, d.supplierDays), cells: ['buy', 'ship', 'paid'], formula: 'Cash cycle = inventory days + collection period − payables period', sub: '7 + 30 − 0', hint: 'Add the two periods we finance, subtract the one the supplier finances.', explain: '37 days: exactly from cash out on day 0 to cash back on day 37.', fresh: { q: 'Inventory 10 days, collection 45, payables 14. Cash cycle?', answer: 41, unit: 'days' } },
    { id: 'su', kind: 'classify', label: 'Sources and uses from day 0 to day 14: classify each change', options: ['Use', 'Source'], items: [['Receivables +13', 'Use'], ['Cash −8', 'Source'], ['Retained profit +5', 'Source']], answer: ['Use', 'Source', 'Source'], cells: ['cash', 'ar', 're'], formula: 'Asset up = use; asset down or claim up = source', hint: 'Money a customer owes us is an asset that went up.', explain: 'Receivables rising used 13. It was funded by spending 8 of cash and by 5 of profit.' },
    { id: 'tot', kind: 'num', unit: '$000', label: 'Total uses, which must equal total sources', answer: 13, cells: ['ar'], formula: 'Total uses = total sources', sub: '13 = 8 + 5', hint: 'Add up the uses.', explain: 'Both sides are 13.', fresh: { q: 'Equipment +12 is the only use; a loan +8 and what cash change complete the sources? Enter the cash decrease.', answer: 4, unit: '$000' } },
    { id: 'why', kind: 'choice', label: 'What does our 37-day cash cycle measure?', options: ['The days between paying for kits and collecting from the customer', 'The days it took to earn the profit', 'The days until payroll'], answer: 0, explain: 'The cash cycle is the gap the company must finance itself.' },
  ],
};

/* ---------------- Chapter 2 · guided: weekly liquidity (S2), design-spec §11 fixture ---------------- */
const G2A = {
  id: 'g2-liquidity', cluster: 'S2', stage: 'guided', chapter: 2, who: 'priya',
  title: 'How deep is the dip?', formulas: ['trough'],
  intro: 'Before we plan Northfield, practise on last month’s small pilot plan. Figures are in $000.',
  variants: [{ id: 'base', d: { open: 16, floor: 5, w1: -18, w2: -6, w3: 22, line: 10 } }],
  exhibit: d => ({ tables: [{ title: 'Pilot cash plan, $000', cols: ['Item', 'Amount'], rows: [['Opening cash', 'open', d.open], ['Minimum cash we hold', 'floor', d.floor], ['Week 1: pay supplier', 'w1', d.w1], ['Week 2: payroll', 'w2', d.w2], ['Week 3: customer pays', 'w3', d.w3], ['Bank line offered (cap)', 'line', d.line]] }] }),
  steps: d => {
    const n = fundingNeed(d.open, [d.w1, d.w2, d.w3], d.floor);
    return [
      { id: 'c1', kind: 'num', unit: '$000', label: 'Cash at the end of week 1, before any borrowing', answer: d.open + d.w1, cells: ['open', 'w1'], formula: 'Cash = opening + flows so far', sub: `${d.open} + (${d.w1})`, worked: true, explain: 'We would be 2 overdrawn.' },
      { id: 'c2', kind: 'num', unit: '$000', label: 'Cash at the end of week 2', answer: d.open + d.w1 + d.w2, cells: ['open', 'w1', 'w2'], formula: 'Week 1 cash + week 2 flow', sub: '−2 + (−6)', hint: 'Start from week 1’s −2 and add payroll.', explain: '−8 is the trough.', fresh: { q: 'If week-2 payroll were 9 instead, what would week-2 cash be?', answer: -11, unit: '$000' } },
      { id: 'c3', kind: 'num', unit: '$000', label: 'Cash at the end of week 3', answer: n.endBalance, cells: ['w3'], formula: 'Week 2 cash + collection', sub: '−8 + 22', hint: 'The customer’s 22 arrives in week 3.', explain: 'Back to 14 once the customer pays.' },
      { id: 'peak', kind: 'num', unit: '$000', label: 'Peak borrowing needed to keep the minimum cash', answer: n.peakNeed, cells: ['floor', 'w2'], formula: 'Peak borrowing = floor − trough', sub: '5 − (−8)', hint: 'The worst week is week 2, and we must still hold the floor.', explain: '13: enough to lift −8 back up to 5.', fresh: { q: 'Trough −4 with a floor of 5. Peak borrowing?', answer: 9, unit: '$000' } },
      { id: 'gap', kind: 'num', unit: '$000', label: 'Shortfall left if the line is capped at 10', answer: n.peakNeed - d.line, cells: ['line'], formula: 'Gap = peak borrowing − line cap', sub: '13 − 10', hint: 'Compare what we need with what the bank offers.', explain: '3 short of the floor in week 2.', fresh: { q: 'Need 13, line 15. Shortfall?', answer: 0, unit: '$000' } },
      { id: 'fix', kind: 'choice', label: 'Which change most directly closes the gap?', options: ['Ask the customer for part of the payment earlier, or push the supplier payment back', 'Raise prices on future orders', 'Report a larger profit this month'], answer: 0, explain: 'Timing problems are fixed by moving cash timing. Profit does not pay bills in week 2.' },
    ];
  },
};

/* ---------------- Chapter 2 · guided: pro forma plug and sustainable growth (S2) ---------------- */
const G2B = {
  id: 'g2-proforma', cluster: 'S2', stage: 'guided', chapter: 2, who: 'priya',
  title: 'Next year’s balance sheet', formulas: ['plug', 'sgr'],
  intro: 'If Northfield-size orders become normal, here is our year-end forecast. Some lines are blank: that is the point.',
  variants: [{ id: 'base', d: { cash: 15, ar: 118.4, inv: 59.2, fixed: 30, ap: 27.6, debt: 0, eq0: 54, ni: 47.4, div: 0 } }],
  exhibit: d => ({ tables: [
    { title: 'Forecast assets, $000', cols: ['', 'Year end'], rows: [['Minimum cash', 'cash', d.cash], ['Receivables', 'ar', d.ar], ['Inventory', 'inv', d.inv], ['Net fixed assets', 'fixed', d.fixed], ['Total assets', 'ta', '?']] },
    { title: 'Forecast sources, $000', cols: ['', 'Year end'], rows: [['Payables', 'ap', d.ap], ['Existing debt', 'debt', d.debt], ['Opening equity (today)', 'eq0', d.eq0], ['Forecast net income', 'ni', d.ni], ['Dividends', 'div', d.div], ['Closing equity', 'eq1', '?'], ['New financing needed', 'loan', '?']] },
  ] }),
  steps: d => {
    const ta = d.cash + d.ar + d.inv + d.fixed, eq1 = d.eq0 + d.ni - d.div, src = d.ap + d.debt + eq1;
    const plug = fundingPlug([d.cash, d.ar, d.inv, d.fixed], [d.ap, d.debt, eq1]);
    const roe = d.ni / d.eq0 * 100;
    return [
      { id: 'ta', kind: 'num', unit: '$000', label: 'Total assets, including minimum cash', answer: r1(ta), cells: ['cash', 'ar', 'inv', 'fixed'], formula: 'Total assets = cash + receivables + inventory + net fixed assets', sub: '15 + 118.4 + 59.2 + 30', worked: true, explain: '222.6.' },
      { id: 'eq1', kind: 'num', unit: '$000', label: 'Closing equity', answer: r1(eq1), cells: ['eq0', 'ni', 'div'], formula: 'Closing equity = opening equity + net income − dividends', sub: '54 + 47.4 − 0', hint: 'Profit we keep becomes equity.', explain: '101.4.', fresh: { q: 'Opening equity 40, net income 10, dividends 4. Closing equity?', answer: 46, unit: '$000' } },
      { id: 'src', kind: 'num', unit: '$000', label: 'Sources before any new financing', answer: r1(src), cells: ['ap', 'debt', 'eq1'], formula: 'Payables + existing debt + closing equity', sub: '27.6 + 0 + 101.4', hint: 'Everything on the right-hand side except the new loan.', explain: '129.0.' },
      { id: 'plug', kind: 'num', unit: '$000', label: 'New financing needed (the plug)', answer: r1(plug), cells: ['ta', 'loan'], formula: 'Plug = total assets − sources before new financing', sub: '222.6 − 129.0', hint: 'What is left over after every other source.', explain: '93.6. This is the gap Chapter 3 must fill.', fresh: { q: 'Assets 120; payables 26, debt 14, equity 63. Plug?', answer: 17, unit: '$000' } },
      { id: 'roe', kind: 'num', unit: '%', label: 'ROE on beginning equity', answer: r1(roe), cells: ['ni', 'eq0'], formula: 'ROE = net income ÷ beginning equity', sub: '47.4 ÷ 54', hint: 'This question uses today’s (beginning) equity.', explain: '87.8%.', fresh: { q: 'Net income 6 on beginning equity 40. ROE in %?', answer: 15, unit: '%' } },
      { id: 'sgr', kind: 'num', unit: '%', label: 'Sustainable growth rate (no dividends)', answer: r1(sustainableGrowth(roe, d.div / d.ni)), cells: ['ni', 'eq0', 'div'], formula: 'Sustainable growth = ROE × (1 − payout)', sub: '87.8% × (1 − 0)', hint: 'With no dividends we retain everything.', explain: '87.8%.', fresh: { q: 'ROE 20% and payout 25%. Sustainable growth in %?', answer: 15, unit: '%' } },
      { id: 'ag', kind: 'num', unit: '%', label: 'Planned asset growth from today’s 54', answer: r1((ta - d.eq0) / d.eq0 * 100), cells: ['ta', 'eq0'], formula: 'Asset growth = (new assets − old assets) ÷ old assets', sub: '(222.6 − 54) ÷ 54', hint: 'Today our assets equal our 54 of equity.', explain: '312%, far above 87.8%.' },
      { id: 'so', kind: 'choice', label: 'What does planned growth far above the sustainable rate mean?', options: ['We need outside money, and leverage rises unless we raise equity', 'Profit will cover it by year end', 'Growth is impossible'], answer: 0, explain: 'Growing assets faster than retained profit can fund means new debt or equity. That is Chapter 3.' },
    ];
  },
};

/* ---------------- Chapter 2 · independent project: Northfield credit file (S1) ---------------- */
function northfield(over) {
  const y0 = { cash: 600, ar: 900, inv: 1700, ppe: 4200, ap: 1200, notes: 1500, ltd: 2000, eq: 2700 };
  const y1 = Object.assign({ cash: 520, ar: 1110, inv: 1980, ppe: 4690, ap: 1380, notes: 1550, ltd: 2000, eq: 3370 }, over);
  return { is: { sales: [18400, 20240], cogs: [13800, 15180], sga: [3300, 3600], int: [300, 320], tax: [210, 240], ni: [790, 900] }, y0, y1 };
}
export const NF_LINES = [['cash', 'Cash', 'A'], ['ar', 'Receivables', 'A'], ['inv', 'Inventory', 'A'], ['ppe', 'Net property, plant and equipment', 'A'], ['ap', 'Payables', 'L'], ['notes', 'Notes payable (short-term)', 'L'], ['ltd', 'Long-term debt', 'L'], ['eq', 'Shareholders’ equity', 'L']];
export function sourcesUses(y0, y1) {
  const su = NF_LINES.map(([k, label, side]) => {
    const ch = y1[k] - y0[k];
    const type = ch === 0 ? 'none' : (side === 'A' ? (ch > 0 ? 'use' : 'source') : (ch > 0 ? 'source' : 'use'));
    return { k, label, ch, type, size: Math.abs(ch) };
  });
  const top = t => su.filter(x => x.type === t).sort((a, b) => b.size - a.size).slice(0, 2).map(x => x.k);
  return { su, uses: top('use'), sources: top('source') };
}
const REASONS = [
  ['r1', 'They collect from their own customers in about three weeks, pay suppliers in about a month, and fund growth with retained profit.'],
  ['r2', 'Their receivables jumped and they financed it with short-term notes, so their own cash is tight.'],
  ['r3', 'They are stretching suppliers to about 55 days to pay down bank debt, so expect them to pay us late too.'],
  ['r4', 'Their sales grew 10% and they made a profit, so they can pay.'],
];
const CLAIMS = [['offer', 'Offer the standard 45-day terms'], ['deposit', 'Ask for a deposit before extending 45-day terms'], ['decline', 'Decline the order']];
const I1 = {
  id: 'i1-northfield', cluster: 'S1', stage: 'independent', chapter: 2, who: 'elena',
  title: 'Can Northfield pay us?', formulas: ['days', 'ccc', 'su'],
  intro: 'Northfield Grocers sent two years of statements with their order. Judge their credit before we give them 45 days.',
  deliverables: ['Collection period, inventory days and payables period for 2026 (ending balances; sales for receivables, COGS for inventory and payables)', 'Cash cycle', 'The two largest uses and two largest sources of funds, 2025 to 2026', 'A recommendation on credit terms with the reason'],
  variants: [
    { id: 'v1', d: northfield({}), claim: ['offer'], reason: 'r1' },
    { id: 'v2', d: northfield({ ar: 2010, notes: 2450 }), claim: ['deposit'], reason: 'r2' },
    { id: 'v3', d: northfield({ ap: 2280, notes: 650 }), claim: ['deposit'], reason: 'r3' },
  ],
  exhibit: d => ({ tables: [
    { title: 'Northfield Grocers · income statement, $000', cols: ['', '2025', '2026'], rows: [['Sales', 'sales', ...d.is.sales], ['Cost of goods sold', 'cogs', ...d.is.cogs], ['SG&A', 'sga', ...d.is.sga], ['Interest', 'int', ...d.is.int], ['Tax', 'tax', ...d.is.tax], ['Net income', 'ni', ...d.is.ni]] },
    { title: 'Northfield Grocers · balance sheet, $000', cols: ['', '2025', '2026'], rows: [...NF_LINES.map(([k, l]) => [l, k, d.y0[k], d.y1[k]]), ['Total assets', 'ta', d.y0.cash + d.y0.ar + d.y0.inv + d.y0.ppe, d.y1.cash + d.y1.ar + d.y1.inv + d.y1.ppe]] },
  ] }),
  items: (d, v) => {
    const s = d.is.sales[1], c = d.is.cogs[1];
    const dso = daysOf(d.y1.ar, s), dio = daysOf(d.y1.inv, c), dpo = daysOf(d.y1.ap, c);
    const su = sourcesUses(d.y0, d.y1);
    return [
      { id: 'dso', kind: 'num', unit: 'days', label: 'Collection period (days)', answer: dso, pts: 15, formula: '365 × receivables ÷ sales', sub: `365 × ${d.y1.ar} ÷ ${s}` },
      { id: 'dio', kind: 'num', unit: 'days', label: 'Inventory days', answer: dio, pts: 15, formula: '365 × inventory ÷ COGS', sub: `365 × ${d.y1.inv} ÷ ${c}` },
      { id: 'dpo', kind: 'num', unit: 'days', label: 'Payables period (days)', answer: dpo, pts: 15, formula: '365 × payables ÷ COGS', sub: `365 × ${d.y1.ap} ÷ ${c}` },
      { id: 'ccc', kind: 'num', unit: 'days', label: 'Cash cycle (days)', answer: cashConversionCycle(dio, dso, dpo), pts: 15, formula: 'Inventory days + collection period − payables period', ft: x => cashConversionCycle(x.dio, x.dso, x.dpo) },
      { id: 'uses', kind: 'picks', label: 'Two largest uses of funds', options: NF_LINES.map(([k, l]) => [k, l]), answer: su.uses, pts: 10, explain: su.su.filter(x => x.type === 'use').map(x => `${x.label} ${x.ch > 0 ? '+' : ''}${x.ch}`).join('; ') },
      { id: 'sources', kind: 'picks', label: 'Two largest sources of funds', options: NF_LINES.map(([k, l]) => [k, l]), answer: su.sources, pts: 10, explain: su.su.filter(x => x.type === 'source').map(x => `${x.label} ${x.ch > 0 ? '+' : ''}${x.ch}`).join('; ') },
      { id: 'claim', kind: 'choice', label: 'Your recommendation', options: CLAIMS.map(x => x[1]), answer: CLAIMS.findIndex(x => x[0] === v.claim[0]), accept: v.claim.map(k => CLAIMS.findIndex(x => x[0] === k)), pts: 10 },
      { id: 'reason', kind: 'choice', label: 'The main reason', options: REASONS.map(x => x[1]), answer: REASONS.findIndex(x => x[0] === v.reason), pts: 10 },
    ];
  },
};

FORMULAS.push(...FORMULAS_LATER);
export const EXERCISES = Object.fromEntries([G1, G2A, G2B, I1, ...LATER].map(x => [x.id, x]));
/** Exercises in the order a chapter presents them. */
export const exercisesFor = n => Object.values(EXERCISES).filter(x => x.chapter === n);

/* ---------------- grading ---------------- */
const UNIT_TOL = { days: 0.5, '%': 0.15, '$000': 0.05, x: 0.02, $: 1, beta: 0.01, ps: 0.02, n: 0.5 };
export function numOk(got, want, unit) {
  if (typeof got !== 'number' || !Number.isFinite(got)) return false;
  return Math.abs(got - want) <= Math.max(Math.abs(want) * 0.01, UNIT_TOL[unit] ?? 0.05);
}
/** Parses what a player typed: "1,234", "$13", "87.8%", "−8". Percent answers typed as 0.878 are scaled. */
export function parseNum(text, unit, want) {
  if (typeof text === 'number') return text;
  const t = String(text ?? '').replace(/[−–]/g, '-').replace(/[,$%\s×]|days?|x$/gi, '');
  if (t === '' || !/^-?\d*\.?\d+(e-?\d+)?$/i.test(t)) return NaN;
  let v = Number(t);
  if (unit === '%' && Math.abs(v) <= 1.5 && Math.abs(want ?? 0) > 1.5) v *= 100;
  return v;
}
export function itemOk(item, got) {
  if (item.kind === 'num') return numOk(got, item.answer, item.unit);
  if (item.kind === 'choice') return (item.accept ?? [item.answer]).includes(got);
  if (item.kind === 'classify') return Array.isArray(got) && item.items.every(([, want], i) => got[i] === want);
  if (item.kind === 'picks') return Array.isArray(got) && got.length === item.answer.length && item.answer.every(k => got.includes(k));
  return false;
}
export const variantOf = (ex, vid) => ex.variants.find(v => v.id === vid) ?? ex.variants[0];
export const itemsOf = (ex, vid) => { const v = variantOf(ex, vid); return ex.stage === 'guided' ? ex.steps(v.d) : ex.items(v.d, v); };

/** Independent and transfer grading with follow-through: a derived item is correct if it correctly applies the player's own earlier values. */
export function gradeIndependent(ex, vid, answers) {
  const items = itemsOf(ex, vid);
  const own = {}; for (const it of items) { const v = answers?.[it.id]; if (it.kind === 'num' && typeof v === 'number' && Number.isFinite(v)) own[it.id] = v; }
  let score = 0, max = 0;
  const rows = items.map(it => {
    const got = answers?.[it.id];
    let ok = itemOk(it, got), via = '';
    if (!ok && it.ft && it.kind === 'num' && typeof got === 'number' && Number.isFinite(got)) {
      let want = null; try { want = it.ft(own); } catch { want = null; }
      if (typeof want === 'number' && Number.isFinite(want) && numOk(got, want, it.unit)) { ok = true; via = 'follow-through'; }
    }
    let pts = 0;
    if (it.kind === 'picks' && Array.isArray(got)) pts = (it.pts / it.answer.length) * it.answer.filter(k => got.includes(k)).length;
    else pts = ok ? it.pts : 0;
    score += pts; max += it.pts;
    return { id: it.id, ok, via, got, pts, max: it.pts };
  });
  return { rows, score: Math.round(score), max };
}
