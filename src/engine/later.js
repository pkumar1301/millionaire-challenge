// Learning content for Chapters 3–10 (design-spec §11 placement table).
// Guided worksheets coach one step at a time; independent and transfer projects show
// deliverables only, with the worked solution after submission. Every answer is computed
// from the exhibit with the shared finance functions. All companies and numbers are fictional.
import { daysOf, cashConversionCycle, fundingNeed, fundingPlug, sustainableGrowth, npv, irr, capm, wacc, assetBeta, leveredBeta, marketDV, fcf, taxShields, terminalValue, annuityPV } from './finance.js';

const pct = x => x * 100;
const ch = (label, k, ...v) => [label, k, ...v];

/* ---------------- Formula Book additions (general examples only) ---------------- */
export const FORMULAS_LATER = [
  { id: 'mm', title: 'Capital structure: MM, taxes and distress', f: 'No taxes, no frictions: value with debt = value without debt\nWith permanent debt: value = unlevered value + tax rate × debt\nTrade-off: value = unlevered value + PV(tax shields) − PV(expected distress costs)', when: 'How borrowing changes firm value once one friction at a time is switched on.', ex: 'Unlevered 200, permanent debt 60, tax 30%: shields 18, value 218. Expected distress 20% × 25 = 5 → 213.' },
  { id: 'round', title: 'Priced equity round and dilution', f: 'Price per share = pre-money ÷ existing shares\nNew shares = investment ÷ price\nInvestor stake = investment ÷ post-money\nYour stake after = your stake before × (1 − investor stake)', when: 'Who owns what after outside equity. Equity issued by the company brings cash into the firm.', ex: '100 invested at 400 pre-money: investor 20%; a 60% holder falls to 48%.' },
  { id: 'npv', title: 'NPV, IRR and payback', f: 'NPV = Σ CF_t ÷ (1 + r)^t, with CF_0 undiscounted\nIRR: the rate that makes NPV = 0\nFor exclusive projects of different scale, pick the higher NPV', when: 'Whether a project adds value, and which of two exclusive projects adds more.', ex: '−50 now, +60 in a year at 8%: NPV = −50 + 60/1.08 = 5.56; IRR 20%.' },
  { id: 'fcf', title: 'Unlevered free cash flow', f: 'FCF = EBIT × (1 − t) + depreciation − capex − ΔNWC (+ usable tax credit)\nEBITDA path: (EBITDA − D) × (1 − t) + D − capex − ΔNWC\nExclude interest, sunk costs and unchanged overhead', when: 'Cash a project or company generates for all its investors. Financing enters through the discount rate.', ex: 'EBIT 10, tax 25%, D 3, capex 4, ΔNWC −1: 7.5 + 3 − 4 + 1 = 7.5.' },
  { id: 'beta', title: 'Asset beta, relevering, CAPM and WACC', f: 'Unlever: βA = (D/V)·βD + (E/V)·βE\nRelever at target: βE = βA + (βA − βD)·D/E\nCAPM: rE = rf + βE × ERP (long-term rf)\nWACC = (E/V)·rE + (D/V)·rD·(1 − t)', when: 'A discount rate that matches the project’s risk, from comparable pure plays at market weights.', ex: 'βE 1.4 at D/V 30% → βA 0.98; at target D/V 20%, βE = 0.98 + 0.98 × 0.25 = 1.225.' },
  { id: 'tv', title: 'Terminal value and discounting', f: 'TV at year N = FCF(N+1) ÷ (r − g), needs r > g\nOr TV = exit multiple × year-N EBITDA\nDiscount TV from year N: PV = TV ÷ (1 + r)^N', when: 'Value of cash flows beyond the explicit forecast. State the valuation date and the last forecast year.', ex: 'Year-4 FCF 50, growth 2%, r 9%: TV4 = 51 ÷ 0.07 = 728.6; PV = 728.6 ÷ 1.09⁴ = 516.2.' },
  { id: 'bridge', title: 'Enterprise value to equity per share', f: 'Equity = EV + excess cash + non-operating assets − debt − other senior claims − fees\nValue per share = equity ÷ shares', when: 'Turning an operating valuation into what shareholders get.', ex: 'EV 900, cash 50, debt 300: equity 650; on 100,000 shares, $6.50 a share.' },
  { id: 'apv', title: 'APV and interest tax shields', f: 'APV = NPV at the unlevered rate + PV(financing side effects)\nShield in year t = opening debt × r_D × tax rate\nFixed debt schedule: discount shields at r_D; constant D/V: at the asset rate\nNever add shields to a WACC-based value too', when: 'Valuing financing separately from operations, for example an amortizing acquisition loan.', ex: 'Debt 60 then 30 at 10%, tax 25%: shields 1.5 and 0.75; at 10%, PV = 1.36 + 0.62 = 1.98.' },
  { id: 'syn', title: 'Acquisitions: standalone value, synergies, maximum price', f: 'Value to buyer = standalone value + PV(synergies) − integration costs\nMaximum price = that value; NPV at a price = value − price', when: 'Whether a bid makes sense. Discount synergies at a rate that matches their risk.', ex: 'Standalone 200, synergies 5 a year for 4 years at 10% (15.85), integration 6: max price 209.85.' },
  { id: 'eva', title: 'EVA and value-creating growth', f: 'NOPAT = EBIT × (1 − t)\nEVA = NOPAT − WACC × beginning invested capital\nROIC = NOPAT ÷ invested capital\nGrowth adds value only when return on new capital > cost of capital', when: 'Whether a business, or the next dollar invested in it, earns its cost of capital.', ex: 'EBIT 40, tax 25%: NOPAT 30. Capital 250 at 10%: charge 25, EVA +5, ROIC 12%.' },
  { id: 'payout', title: 'Dividends, buybacks and leverage', f: 'EPS = net income ÷ shares\nBuyback at price P: shares retired = cash ÷ P\nBook D/E uses balance-sheet equity; market D/V uses price × shares', when: 'Payout and recapitalisation claims. A higher EPS alone does not show value creation.', ex: 'Net income 40 on 50 shares: EPS 0.80. Retire 10 shares with idle cash: EPS 1.00, but only if earnings are unchanged.' },
];

/* ======================= Chapter 3 ======================= */
const G3 = {
  id: 'g3-backer', cluster: 'S3', stage: 'guided', chapter: 3, who: 'sam',
  title: 'Debt, taxes and the price of a share issue', formulas: ['mm', 'round'],
  intro: 'Before you choose a backer, switch on one friction at a time. Figures in $000.',
  variants: [{ id: 'base', d: { vu: 480, debt: 100, tax: 0.25, p: 0.10, cost: 60, rd: 0.08, pre: 480, inv: 120, held: 0.5 } }],
  exhibit: d => ({ tables: [
    { title: 'Relay Crate, two financing paths ($000)', cols: ['Item', 'Value'], rows: [ch('Value of operations without debt', 'vu', d.vu), ch('Permanent debt the bank would lend', 'debt', d.debt), ch('Corporate tax rate', 'tax', '25%'), ch('Chance of financial distress', 'p', '10%'), ch('Cost of distress if it happens', 'cost', d.cost), ch('Interest rate on the debt', 'rd', '8%')] },
    { title: 'Equity offer ($000)', cols: ['Item', 'Value'], rows: [ch('Pre-money valuation', 'pre', d.pre), ch('Investment', 'inv', d.inv), ch('Your stake today', 'held', '50%')] },
  ] }),
  steps: d => {
    const ts = d.tax * d.debt, inv = d.inv / (d.pre + d.inv);
    return [
      { id: 'mm', kind: 'num', unit: '$000', label: 'Firm value with the debt, no taxes and no frictions (MM)', answer: d.vu, cells: ['vu', 'debt'], formula: 'Value with debt = value without debt', sub: `${d.vu}`, worked: true, explain: 'With no taxes or frictions, slicing the same cash flows differently does not change their value.' },
      { id: 'ts', kind: 'num', unit: '$000', label: 'Now switch on taxes: PV of the tax shields on permanent debt', answer: ts, cells: ['debt', 'tax'], formula: 'PV(tax shields) = tax rate × permanent debt', sub: `0.25 × ${d.debt}`, hint: 'Interest is deductible every year forever, so the shields are worth t × D today.', explain: '25: the government’s tax bill shrinks.', fresh: { q: 'Permanent debt 40 at a 30% tax rate. PV of the shields?', answer: 12, unit: '$000' } },
      { id: 'vl', kind: 'num', unit: '$000', label: 'Firm value with debt and taxes', answer: d.vu + ts, cells: ['vu', 'debt', 'tax'], formula: 'Value = unlevered value + PV(tax shields)', sub: `${d.vu} + ${ts}`, hint: 'Add the shields to the unlevered value.', explain: '505.' },
      { id: 'td', kind: 'num', unit: '$000', label: 'Now switch on distress: value after expected distress costs', answer: d.vu + ts - d.p * d.cost, cells: ['p', 'cost'], formula: 'Value = unlevered + PV(shields) − probability × cost of distress', sub: `${d.vu} + ${ts} − 0.10 × ${d.cost}`, hint: 'Expected distress cost is the chance times the cost.', explain: '499: debt still helps, but less.', fresh: { q: 'Unlevered 200, shields 15, a 20% chance of a distress cost of 40. Value?', answer: 207, unit: '$000' } },
      { id: 'rd', kind: 'num', unit: '%', label: 'After-tax cost of the debt', answer: pct(d.rd * (1 - d.tax)), cells: ['rd', 'tax'], formula: 'After-tax cost of debt = rD × (1 − t)', sub: '8% × 0.75', hint: 'The deduction saves tax on every dollar of interest.', explain: '6%.', fresh: { q: 'Debt at 10% with a 30% tax rate. After-tax cost in %?', answer: 7, unit: '%' } },
      { id: 'inv', kind: 'num', unit: '%', label: 'Switch to the equity offer: the investor’s stake', answer: pct(inv), cells: ['pre', 'inv'], formula: 'Investor stake = investment ÷ (pre-money + investment)', sub: '120 ÷ 600', hint: 'Post-money is pre-money plus the new cash.', explain: '20%.', fresh: { q: '100 invested at 400 pre-money. Investor stake in %?', answer: 20, unit: '%' } },
      { id: 'you', kind: 'num', unit: '%', label: 'Your stake after the round', answer: pct(d.held * (1 - inv)), cells: ['held'], formula: 'Your stake after = before × (1 − investor stake)', sub: '50% × 0.8', hint: 'Everyone who already owns shares is diluted by the same proportion.', explain: '40%, and the $120,000 goes into the company, not to you.', fresh: { q: 'You own 60% and the round sells 25% of the company. Your stake after, in %?', answer: 45, unit: '%' } },
      { id: 'info', kind: 'choice', label: 'Why does a share price often fall when a company announces an equity issue?', options: ['Investors suspect managers issue shares when they think the shares are overvalued', 'New shares always reduce the value of the company', 'Equity is costlier than debt because dividends are paid every year'], answer: 0, explain: 'Information asymmetry: the announcement itself carries news. That is a reason to price a round carefully, not to never issue equity.' },
    ];
  },
};

function cashPlan(d, slip) {
  const flows = [d.w1, slip ? d.w2 : d.w2 + d.dep, slip ? d.dep : 0, d.w4];
  return fundingNeed(d.open, flows, d.floor);
}
const I3 = {
  id: 'i3-funding', cluster: 'S2', stage: 'independent', chapter: 3, who: 'priya',
  title: 'Will the line cover it?', formulas: ['trough', 'plug'],
  intro: 'Sam’s line has a cap. Before we sign anything, size the gap yourself. Figures in $000.',
  deliverables: ['Lowest pre-financing cash balance and peak borrowing to hold the floor', 'Shortfall against the line cap', 'Peak borrowing and shortfall if the customer deposit slips to week 3', 'Year-end funding plug, and liabilities ÷ assets versus market debt ÷ value', 'One concrete fix'],
  variants: [
    { id: 'v1', d: { open: 22, floor: 8, w1: -16, dep: 8, w2: -17, w4: 18, line: 9, cash: 12, ar: 40, inv: 30, fixed: 60, ap: 30, debt: 20, eq: 70, mkt: 150 } },
    { id: 'v2', d: { open: 25, floor: 10, w1: -18, dep: 6, w2: -15, w4: 20, line: 10, cash: 15, ar: 36, inv: 28, fixed: 55, ap: 28, debt: 18, eq: 68, mkt: 120 } },
  ],
  exhibit: d => ({ tables: [
    { title: 'Cash plan ($000). Same-week deposits arrive before bills.', cols: ['Item', 'Amount'], rows: [ch('Opening cash', 'open', d.open), ch('Minimum cash', 'floor', d.floor), ch('Week 1: supplier', 'w1', d.w1), ch('Week 2: customer deposit', 'dep', d.dep), ch('Week 2: payroll and rent', 'w2', d.w2), ch('Week 3', 'w3', 0), ch('Week 4: customer pays the balance', 'w4', d.w4), ch('Bank line cap', 'line', d.line)] },
    { title: 'Year-end forecast ($000), before any new loan', cols: ['Item', 'Amount'], rows: [ch('Minimum cash', 'cash', d.cash), ch('Receivables', 'ar', d.ar), ch('Inventory', 'inv', d.inv), ch('Net fixed assets', 'fixed', d.fixed), ch('Payables and accruals', 'ap', d.ap), ch('Existing debt', 'debt', d.debt), ch('Closing equity (book)', 'eq', d.eq), ch('Market value of equity', 'mkt', d.mkt)] },
  ] }),
  items: d => {
    const a = cashPlan(d, false), b = cashPlan(d, true);
    const assets = d.cash + d.ar + d.inv + d.fixed, plug = fundingPlug([d.cash, d.ar, d.inv, d.fixed], [d.ap, d.debt, d.eq]);
    return [
      { id: 'trough', kind: 'num', unit: '$000', label: 'Lowest pre-financing cash balance', answer: a.trough, pts: 10, formula: 'Opening cash + cumulative flows; take the minimum', sub: `${d.open} + (${d.w1}) + ${d.dep} + (${d.w2})` },
      { id: 'peak', kind: 'num', unit: '$000', label: 'Peak borrowing to hold the minimum cash', answer: a.peakNeed, pts: 15, formula: 'Floor − trough', sub: `${d.floor} − (${a.trough})`, ft: x => d.floor - x.trough },
      { id: 'gap', kind: 'num', unit: '$000', label: 'Shortfall against the line cap', answer: Math.max(0, a.peakNeed - d.line), pts: 10, formula: 'Peak borrowing − line cap', sub: `${a.peakNeed} − ${d.line}`, ft: x => Math.max(0, x.peak - d.line) },
      { id: 'speak', kind: 'num', unit: '$000', label: 'Peak borrowing if the deposit slips to week 3', answer: b.peakNeed, pts: 15, formula: 'Rebuild the path with the deposit in week 3', sub: `trough ${d.open} + (${d.w1}) + (${d.w2}) = ${b.trough}; ${d.floor} − (${b.trough})` },
      { id: 'sgap', kind: 'num', unit: '$000', label: 'Shortfall against the cap if the deposit slips', answer: Math.max(0, b.peakNeed - d.line), pts: 10, formula: 'Peak borrowing − line cap', sub: `${b.peakNeed} − ${d.line}`, ft: x => Math.max(0, x.speak - d.line) },
      { id: 'plug', kind: 'num', unit: '$000', label: 'Year-end funding plug', answer: plug, pts: 15, formula: 'Total assets − (payables + existing debt + closing equity)', sub: `${assets} − ${d.ap + d.debt + d.eq}` },
      { id: 'la', kind: 'num', unit: '%', label: 'Liabilities ÷ assets after the plug is borrowed', answer: pct((d.ap + d.debt + plug) / assets), pts: 5, formula: '(payables + debt + new loan) ÷ total assets', sub: `(${d.ap} + ${d.debt} + ${plug}) ÷ ${assets}`, ft: x => pct((d.ap + d.debt + x.plug) / assets) },
      { id: 'dv', kind: 'num', unit: '%', label: 'Debt ÷ value at market after the plug', answer: pct((d.debt + plug) / (d.debt + plug + d.mkt)), pts: 5, formula: 'Financial debt ÷ (financial debt + market equity)', sub: `(${d.debt} + ${plug}) ÷ (${d.debt + plug} + ${d.mkt})`, ft: x => pct((d.debt + x.plug) / (d.debt + x.plug + d.mkt)), explain: 'The two ratios answer different questions: one counts payables and book values, the other only financial debt at market value.' },
      { id: 'fix', kind: 'choice', label: 'The most direct fix for the shortfall', options: ['Get the deposit before the supplier bill, or negotiate a larger line', 'Book the deposit as revenue now', 'Lower the minimum cash to zero'], answer: 0, pts: 15 },
    ];
  },
};

/* ======================= Chapter 4 ======================= */
const G4 = {
  id: 'g4-capacity', cluster: 'S4', stage: 'guided', chapter: 4, who: 'mateo',
  title: 'Two machines, one choice', formulas: ['npv', 'fcf'],
  intro: 'Before the big capacity decision, practise ranking projects. Machine figures in $, cash-flow figures in $000.',
  variants: [{ id: 'base', d: { a0: -20000, a1: 28000, b0: -80000, b1: 102000, r: 0.10, ebit: 40, dep: 4, tax: 0.25, dnwc: 6, sunk: 4000 } }],
  exhibit: d => ({ tables: [
    { title: 'Two mutually exclusive machines ($)', cols: ['', 'Now', 'Year 1'], rows: [ch('Machine A', 'a', d.a0, d.a1), ch('Machine B', 'b', d.b0, d.b1), ch('Discount rate', 'r', '10%', ''), ch('Engineering study, already paid', 'sunk', d.sunk, '')] },
    { title: 'Second shift, year 1 ($000)', cols: ['Item', 'Year 1'], rows: [ch('Incremental EBIT', 'ebit', d.ebit), ch('Depreciation', 'dep', d.dep), ch('Tax rate', 'tax', '25%'), ch('Capex', 'capex', 0), ch('Increase in working capital', 'dnwc', d.dnwc)] },
  ] }),
  steps: d => {
    const A = [d.a0, d.a1], B = [d.b0, d.b1];
    return [
      { id: 'npva', kind: 'num', unit: '$', label: 'NPV of machine A at 10%', answer: npv(d.r, A), cells: ['a', 'r'], formula: 'NPV = CF₀ + CF₁ ÷ (1 + r)', sub: '−20,000 + 28,000 ÷ 1.10', worked: true, explain: 'About $5,455.' },
      { id: 'irra', kind: 'num', unit: '%', label: 'IRR of machine A', answer: pct(irr(A)), cells: ['a'], formula: 'IRR solves CF₀ + CF₁ ÷ (1 + IRR) = 0', sub: '28,000 ÷ 20,000 − 1', hint: 'With one future cash flow, IRR = CF₁ ÷ outlay − 1.', explain: '40%.', fresh: { q: '−50 now, +60 in a year. IRR in %?', answer: 20, unit: '%' } },
      { id: 'npvb', kind: 'num', unit: '$', label: 'NPV of machine B at 10%', answer: npv(d.r, B), cells: ['b', 'r'], formula: 'NPV = CF₀ + CF₁ ÷ (1 + r)', sub: '−80,000 + 102,000 ÷ 1.10', hint: 'Same method as A, bigger numbers.', explain: 'About $12,727.' },
      { id: 'irrb', kind: 'num', unit: '%', label: 'IRR of machine B', answer: pct(irr(B)), cells: ['b'], formula: 'IRR = CF₁ ÷ outlay − 1', sub: '102,000 ÷ 80,000 − 1', hint: 'Divide the payoff by the outlay.', explain: '27.5%.' },
      { id: 'pick', kind: 'choice', label: 'We can afford either but not both, and the risk is the same. Which adds more value?', options: ['B: higher NPV, even though its IRR is lower', 'A: higher IRR', 'Neither: B’s IRR is below A’s'], answer: 0, explain: 'IRR is a rate, NPV is dollars. For exclusive choices of different scale, the higher NPV adds more value.' },
      { id: 'sunk', kind: 'choice', label: 'Does the $4,000 study belong in either NPV?', options: ['No: it is already paid whatever we choose', 'Yes: subtract it from both', 'Yes, but only from the machine we pick'], answer: 0, explain: 'Sunk costs are not incremental.' },
      { id: 'fcf', kind: 'num', unit: '$000', label: 'Year-1 free cash flow of the second shift', answer: fcf({ ebit: d.ebit, tax: d.tax, dep: d.dep, capex: 0, dNwc: d.dnwc }), cells: ['ebit', 'dep', 'tax', 'dnwc'], formula: 'FCF = EBIT × (1 − t) + depreciation − capex − ΔNWC', sub: '40 × 0.75 + 4 − 0 − 6', hint: 'Tax the EBIT, add back depreciation, subtract the working capital we tie up.', explain: '28.', fresh: { q: 'EBIT 20, tax 25%, depreciation 2, capex 1, ΔNWC 3. FCF?', answer: 13, unit: '$000' } },
    ];
  },
};

/* ======================= Chapter 5 ======================= */
const G5A = {
  id: 'g5-wacc', cluster: 'S5', stage: 'guided', chapter: 5, who: 'priya',
  title: 'A discount rate for the rental pilot', formulas: ['beta'],
  intro: 'Renting crates is a different business from making them. Find a rate that matches its risk.',
  variants: [{ id: 'base', d: { be: 1.2, dv: 0.25, bd: 0, tdv: 0.25, rd: 0.06, rf: 0.04, erp: 0.06, tax: 0.25 } }],
  exhibit: d => ({ tables: [{ title: 'Pure-play crate renter and our target', cols: ['Input', 'Value'], rows: [ch('Peer equity beta', 'be', d.be), ch('Peer market debt ÷ value', 'dv', '25%'), ch('Debt beta', 'bd', 0), ch('Our target debt ÷ value', 'tdv', '25%'), ch('Cost of debt', 'rd', '6%'), ch('Long-term risk-free rate', 'rf', '4%'), ch('Equity risk premium', 'erp', '6%'), ch('Tax rate', 'tax', '25%')] }] }),
  steps: d => {
    const ba = assetBeta(d.be, d.dv, d.bd), be = leveredBeta(ba, d.tdv, d.bd), re = capm(d.rf, be, d.erp);
    return [
      { id: 'ba', kind: 'num', unit: 'beta', label: 'Peer asset beta', answer: ba, cells: ['be', 'dv', 'bd'], formula: 'βA = (D/V)·βD + (E/V)·βE', sub: '0.25 × 0 + 0.75 × 1.20', worked: true, explain: '0.90: the risk of the rental business itself.' },
      { id: 'be', kind: 'num', unit: 'beta', label: 'Equity beta at our target leverage', answer: be, cells: ['tdv'], formula: 'βE = βA + (βA − βD) × D/E', sub: '0.90 + 0.90 × (0.25 ÷ 0.75)', hint: 'Convert target D/V of 25% into D/E of 1/3.', explain: '1.20.', fresh: { q: 'Asset beta 0.8, target D/V 20%, zero debt beta. Equity beta?', answer: 1, unit: 'beta' } },
      { id: 're', kind: 'num', unit: '%', label: 'Cost of equity', answer: pct(re), cells: ['rf', 'erp'], formula: 'rE = rf + βE × ERP', sub: '4% + 1.20 × 6%', hint: 'CAPM with the long-term risk-free rate.', explain: '11.2%.' },
      { id: 'w', kind: 'num', unit: '%', label: 'WACC for the rental pilot', answer: pct(wacc(1 - d.tdv, re, d.tdv, d.rd, d.tax)), cells: ['tdv', 'rd', 'tax'], formula: 'WACC = (E/V)·rE + (D/V)·rD·(1 − t)', sub: '0.75 × 11.2% + 0.25 × 6% × 0.75', hint: 'Tax enters only through the debt term.', explain: '9.525%.', fresh: { q: 'E/V 70%, rE 12%, D/V 30%, rD 8%, tax 25%. WACC in %?', answer: 10.2, unit: '%' } },
      { id: 'why', kind: 'choice', label: 'Why not just use the company’s blanket hurdle?', options: ['The rate should match the project’s systematic risk, which differs from crate making', 'Blanket hurdles are always too low', 'WACC only applies to whole companies'], answer: 0, explain: 'A rate that is too low accepts risky projects that destroy value; too high rejects safe ones that create it.' },
    ];
  },
};
const G5B = {
  id: 'g5-dcf', cluster: 'S6', stage: 'guided', chapter: 5, who: 'priya',
  title: 'Valuing the rental pilot', formulas: ['fcf', 'tv'],
  intro: 'Now the four-step workflow: free cash flow, rate, terminal value, value. Figures in $000; use the 9.525% from the last sheet.',
  variants: [{ id: 'base', d: { eq: 36, nwc0: 4, ebit: [16, 18], dep: [8, 8], capex: [4, 4], dnwc: [2, 1], tax: 0.25, r: 0.09525, g: 0.02 } }],
  exhibit: d => ({ tables: [{ title: 'Rental pilot ($000)', cols: ['', 'Year 0', 'Year 1', 'Year 2'], rows: [ch('Equipment', 'eq', -d.eq, '', ''), ch('Initial working capital', 'nwc0', -d.nwc0, '', ''), ch('EBIT', 'ebit', '', ...d.ebit), ch('Depreciation', 'dep', '', ...d.dep), ch('Capex', 'capex', '', ...d.capex), ch('Increase in NWC', 'dnwc', '', ...d.dnwc), ch('Tax rate', 'tax', '25%', '', ''), ch('WACC / growth after year 2', 'r', '9.525% / 2%', '', '')] }] }),
  steps: d => {
    const f = [0, 1].map(i => fcf({ ebit: d.ebit[i], tax: d.tax, dep: d.dep[i], capex: d.capex[i], dNwc: d.dnwc[i] }));
    const nxt = f[1] * (1 + d.g), tv = terminalValue(nxt, d.r, d.g), v = npv(d.r, [-(d.eq + d.nwc0), f[0], f[1] + tv]);
    return [
      { id: 'f0', kind: 'num', unit: '$000', label: 'Time-zero cash flow', answer: -(d.eq + d.nwc0), cells: ['eq', 'nwc0'], formula: 'Equipment + initial working capital, both outflows', sub: '−36 − 4', worked: true, explain: '−40.' },
      { id: 'f1', kind: 'num', unit: '$000', label: 'Year-1 FCF', answer: f[0], cells: ['ebit', 'dep', 'capex', 'dnwc'], formula: 'EBIT × (1 − t) + D − capex − ΔNWC', sub: '16 × 0.75 + 8 − 4 − 2', hint: 'Start from EBIT after tax.', explain: '14.00.', fresh: { q: 'EBIT 12, tax 25%, D 5, capex 3, ΔNWC 1. FCF?', answer: 10, unit: '$000' } },
      { id: 'f2', kind: 'num', unit: '$000', label: 'Year-2 FCF', answer: f[1], cells: ['ebit', 'dep', 'capex', 'dnwc'], formula: 'EBIT × (1 − t) + D − capex − ΔNWC', sub: '18 × 0.75 + 8 − 4 − 1', hint: 'Same formula, year-2 column.', explain: '16.50.' },
      { id: 'tv', kind: 'num', unit: '$000', label: 'Terminal value at the end of year 2', answer: tv, cells: ['r'], formula: 'TV₂ = FCF₃ ÷ (r − g), FCF₃ = FCF₂ × (1 + g)', sub: '16.50 × 1.02 ÷ (0.09525 − 0.02)', hint: 'The first terminal cash flow is year 3’s, grown from year 2.', explain: 'About 223.65, sitting at year 2 on the timeline.', fresh: { q: 'FCF next year 10.2, r 10%, g 2%. Terminal value?', answer: 127.5, unit: '$000' } },
      { id: 'npv', kind: 'num', unit: '$000', label: 'Project NPV', answer: v, cells: ['eq', 'nwc0', 'r'], formula: 'NPV = CF₀ + FCF₁ ÷ (1 + r) + (FCF₂ + TV₂) ÷ (1 + r)²', sub: '−40 + 14 ÷ 1.09525 + (16.5 + 223.65) ÷ 1.09525²', hint: 'Terminal value is discounted from year 2, not year 3.', explain: 'About 172.98.' },
      { id: 'sens', kind: 'choice', label: 'Most of that NPV comes from the terminal value. What follows?', options: ['Test the growth and rate assumptions before relying on it', 'Ignore it: terminal values are always wrong', 'Use a higher growth rate to be safe'], answer: 0, explain: 'The terminal value is about 186 of the 213 of present value, so small changes in g or r swing the answer.' },
    ];
  },
};
function fleetCalc(d) {
  const trips = d.crates * d.trips * d.u, rev = trips * d.price, contrib = trips * (d.price - d.var), capex0 = d.crates * d.cost;
  const dep = capex0 / d.n, ebit = contrib - d.fixed - dep, f = ebit * (1 - d.tax) + dep - d.repl;
  const flows = [-(capex0 + d.nwc), ...Array.from({ length: d.n }, (_, i) => f + (i === d.n - 1 ? d.nwc : 0))];
  return { trips, rev, contrib, outlay: capex0 + d.nwc, ebit, fcf: f, npv: npv(d.r, flows), be: (d.fixed + dep) / (d.crates * d.trips * (d.price - d.var)), dep, capex0 };
}
const I5 = {
  id: 'i5-fleet', cluster: 'S4', stage: 'independent', chapter: 5, who: 'elena',
  title: 'Should we own a rental fleet?', formulas: ['fcf', 'npv'],
  intro: 'Customers want to rent crates by the trip. Evaluate a 400-crate pilot at the hurdle Priya supplied. Figures in $.',
  deliverables: ['Trips, revenue and contribution per year', 'Time-zero outlay', 'Annual free cash flow (years 1–5)', 'NPV at the supplied hurdle, recovering working capital in year 5', 'Break-even utilization (EBIT = 0)', 'A recommendation'],
  variants: [
    { id: 'v1', d: { crates: 400, cost: 30, trips: 24, u: 0.65, price: 8, var: 2.5, fixed: 12000, repl: 1200, nwc: 2000, n: 5, tax: 0.25, r: 0.11 } },
    { id: 'v2', d: { crates: 400, cost: 30, trips: 24, u: 0.50, price: 9, var: 2.5, fixed: 12000, repl: 1200, nwc: 2000, n: 5, tax: 0.25, r: 0.11 } },
  ],
  exhibit: d => ({ tables: [{ title: 'Rental pilot ($)', cols: ['Input', 'Value'], rows: [ch('Crates', 'crates', d.crates), ch('Cost per crate (depreciated straight-line over 5 years)', 'cost', d.cost), ch('Possible trips per crate per year', 'trips', d.trips), ch('Expected utilization', 'u', pct(d.u) + '%'), ch('Price per trip', 'price', d.price), ch('Variable service cost per trip', 'var', d.var), ch('Fleet coordinator, per year', 'fixed', d.fixed), ch('Replacement crates (capex), per year', 'repl', d.repl), ch('Working capital at start, recovered in year 5', 'nwc', d.nwc), ch('Tax rate', 'tax', '25%'), ch('Hurdle rate for rental risk', 'r', pct(d.r) + '%'), ch('Head-office cost already allocated to rentals', 'hq', '5,000 a year (unchanged either way)')] }] }),
  items: d => {
    const c = fleetCalc(d);
    return [
      { id: 'trips', kind: 'num', unit: 'n', label: 'Trips per year', answer: c.trips, pts: 10, formula: 'Crates × possible trips × utilization', sub: `${d.crates} × ${d.trips} × ${d.u}` },
      { id: 'rev', kind: 'num', unit: '$', label: 'Revenue per year', answer: c.rev, pts: 5, formula: 'Trips × price', sub: `${c.trips} × ${d.price}`, ft: x => x.trips * d.price },
      { id: 'contrib', kind: 'num', unit: '$', label: 'Contribution per year (before fixed costs)', answer: c.contrib, pts: 10, formula: 'Trips × (price − variable cost)', sub: `${c.trips} × ${d.price - d.var}`, ft: x => x.trips * (d.price - d.var) },
      { id: 'out', kind: 'num', unit: '$', label: 'Time-zero outlay', answer: c.outlay, pts: 10, formula: 'Crates × cost + initial working capital', sub: `${c.capex0} + ${d.nwc}` },
      { id: 'fcf', kind: 'num', unit: '$', label: 'Annual free cash flow, years 1–5 (before the working-capital recovery)', answer: c.fcf, pts: 20, formula: '(contribution − fixed − depreciation) × (1 − t) + depreciation − replacement capex', sub: `(${c.contrib} − ${d.fixed} − ${c.dep}) × 0.75 + ${c.dep} − ${d.repl}`, ft: x => (x.contrib - d.fixed - c.dep) * (1 - d.tax) + c.dep - d.repl, explain: 'The head-office allocation is not incremental, so it stays out.' },
      { id: 'npv', kind: 'num', unit: '$', label: 'NPV at the hurdle', answer: c.npv, pts: 20, formula: '−outlay + FCF × annuity factor + NWC ÷ (1 + r)⁵', sub: `−${c.outlay} + ${c.fcf.toFixed(0)} × ${annuityPV(1, d.r, d.n).toFixed(4)} + ${d.nwc} ÷ ${((1 + d.r) ** d.n).toFixed(4)}`, ft: x => -x.out + x.fcf * annuityPV(1, d.r, d.n) + d.nwc / (1 + d.r) ** d.n },
      { id: 'be', kind: 'num', unit: '%', label: 'Break-even utilization (EBIT = 0)', answer: pct(c.be), pts: 10, formula: '(fixed + depreciation) ÷ (crates × trips × (price − variable cost))', sub: `(${d.fixed} + ${c.dep}) ÷ (${d.crates} × ${d.trips} × ${d.price - d.var})` },
      { id: 'rec', kind: 'choice', label: 'Your recommendation', options: ['Run the pilot: NPV is positive at the rental hurdle and break-even utilization is well below the expected rate', 'Reject: payback takes too long', 'Run it only if the company-wide 9% hurdle is used instead'], answer: 0, pts: 15 },
    ];
  },
};

/* ======================= Chapter 6 ======================= */
const cc = (ar, inv, ap, sales, cogs) => { const s = daysOf(ar, sales), i = daysOf(inv, cogs), p = daysOf(ap, cogs); return { s, i, p, c: cashConversionCycle(i, s, p) }; };
const T6A = {
  id: 't6-service', cluster: 'S1', stage: 'transfer', chapter: 6, who: 'maya',
  title: 'A wash-service contract', formulas: ['days', 'ccc'],
  intro: 'A hospital group offers a crate-washing service contract with almost no inventory. Compare its cash cycle with the workshop. Figures in $000.',
  deliverables: ['Collection, inventory and payables days for the service contract', 'Its cash cycle', 'The workshop’s cash cycle', 'Which needs less working-capital financing per dollar of sales'],
  variants: [
    { id: 'v1', d: { s: [730, 584, 60, 8, 48], w: [730, 438, 90, 36, 24] } },
    { id: 'v2', d: { s: [1095, 730, 120, 10, 70], w: [730, 438, 90, 36, 24] } },
  ],
  exhibit: d => ({ tables: [{ title: 'Annual figures and ending balances ($000)', cols: ['', 'Service contract', 'Workshop'], rows: [ch('Sales', 'sales', d.s[0], d.w[0]), ch('Cost of sales', 'cogs', d.s[1], d.w[1]), ch('Receivables', 'ar', d.s[2], d.w[2]), ch('Inventory (supplies or crates)', 'inv', d.s[3], d.w[3]), ch('Payables', 'ap', d.s[4], d.w[4])] }] }),
  items: d => {
    const S = cc(d.s[2], d.s[3], d.s[4], d.s[0], d.s[1]), W = cc(d.w[2], d.w[3], d.w[4], d.w[0], d.w[1]);
    return [
      { id: 'dso', kind: 'num', unit: 'days', label: 'Service: collection period', answer: S.s, pts: 15, formula: '365 × receivables ÷ sales', sub: `365 × ${d.s[2]} ÷ ${d.s[0]}` },
      { id: 'dio', kind: 'num', unit: 'days', label: 'Service: inventory days', answer: S.i, pts: 15, formula: '365 × inventory ÷ cost of sales', sub: `365 × ${d.s[3]} ÷ ${d.s[1]}` },
      { id: 'dpo', kind: 'num', unit: 'days', label: 'Service: payables period', answer: S.p, pts: 15, formula: '365 × payables ÷ cost of sales', sub: `365 × ${d.s[4]} ÷ ${d.s[1]}` },
      { id: 'ccc', kind: 'num', unit: 'days', label: 'Service: cash cycle', answer: S.c, pts: 15, formula: 'Inventory days + collection − payables', ft: x => cashConversionCycle(x.dio, x.dso, x.dpo) },
      { id: 'wccc', kind: 'num', unit: 'days', label: 'Workshop: cash cycle', answer: W.c, pts: 20, formula: 'Same three ratios for the workshop', sub: `${W.i.toFixed(1)} + ${W.s.toFixed(1)} − ${W.p.toFixed(1)}` },
      { id: 'pick', kind: 'choice', label: 'Which needs less working-capital financing per dollar of sales?', options: ['The service contract: its cash cycle is much shorter', 'The workshop: it has more inventory to borrow against', 'They are the same: both are profitable'], answer: 0, pts: 20 },
    ];
  },
};
const T6B = {
  id: 't6-plug', cluster: 'S2', stage: 'transfer', chapter: 6, who: 'priya',
  title: 'Growth and funding memo', formulas: ['plug', 'sgr'],
  intro: 'The board wants to know how much we must borrow at year end and whether our growth is sustainable. Figures in $000.',
  deliverables: ['Total assets and sources before the new loan', 'Funding plug, then the plug with lower inventory', 'ROE on beginning equity and sustainable growth', 'What the plan means for financing, and why the plug differs from the in-month cash trough'],
  variants: [
    { id: 'v1', d: { cash: 10, ar: 34, inv: 24, fixed: 52, ap: 26, debt: 14, eq: 63, cut: 7, ni: 9, eq0: 54, pay: 1 / 3, growth: 20 } },
    { id: 'v2', d: { cash: 12, ar: 40, inv: 30, fixed: 50, ap: 30, debt: 16, eq: 70, cut: 6, ni: 12, eq0: 60, pay: 0.25, growth: 25 } },
  ],
  exhibit: d => ({ tables: [
    { title: 'Year-end forecast ($000)', cols: ['Item', 'Amount'], rows: [ch('Minimum cash', 'cash', d.cash), ch('Receivables', 'ar', d.ar), ch('Inventory', 'inv', d.inv), ch('Net fixed assets', 'fixed', d.fixed), ch('Payables and accruals', 'ap', d.ap), ch('Existing debt', 'debt', d.debt), ch('Closing equity including retained earnings', 'eq', d.eq)] },
    { title: 'Growth inputs', cols: ['Item', 'Value'], rows: [ch('Net income this year', 'ni', d.ni), ch('Beginning equity', 'eq0', d.eq0), ch('Payout ratio', 'pay', (d.pay * 100).toFixed(1) + '%'), ch('Planned asset growth', 'growth', d.growth + '%'), ch('Possible inventory reduction', 'cut', d.cut)] },
  ] }),
  items: d => {
    const A = d.cash + d.ar + d.inv + d.fixed, S = d.ap + d.debt + d.eq, roe = d.ni / d.eq0;
    return [
      { id: 'a', kind: 'num', unit: '$000', label: 'Total assets', answer: A, pts: 10, formula: 'Minimum cash + receivables + inventory + net fixed assets' },
      { id: 's', kind: 'num', unit: '$000', label: 'Sources before the new loan', answer: S, pts: 10, formula: 'Payables + existing debt + closing equity' },
      { id: 'plug', kind: 'num', unit: '$000', label: 'Funding plug', answer: A - S, pts: 15, formula: 'Assets − sources', ft: x => x.a - x.s },
      { id: 'plug2', kind: 'num', unit: '$000', label: 'Plug if inventory is lower, all else fixed', answer: A - S - d.cut, pts: 15, formula: 'Plug − inventory reduction', ft: x => x.plug - d.cut },
      { id: 'roe', kind: 'num', unit: '%', label: 'ROE on beginning equity', answer: pct(roe), pts: 10, formula: 'Net income ÷ beginning equity' },
      { id: 'sgr', kind: 'num', unit: '%', label: 'Sustainable growth rate', answer: pct(sustainableGrowth(roe, d.pay)), pts: 15, formula: 'ROE × (1 − payout)', ft: x => x.roe * (1 - d.pay) },
      { id: 'fin', kind: 'choice', label: `Planned asset growth is ${d.growth}%. What does that imply?`, options: ['It exceeds sustainable growth, so we need new outside money or leverage rises', 'It is below sustainable growth, so we can pay a larger dividend', 'Growth does not affect financing'], answer: 0, pts: 10 },
      { id: 'why', kind: 'choice', label: 'Why can the year-end plug differ from the lowest cash point during the month?', options: ['The plug is a balance at one date; the trough depends on the timing of flows within the period', 'They are always equal', 'The plug ignores minimum cash'], answer: 0, pts: 15 },
    ];
  },
};
const I6 = {
  id: 'i6-restructure', cluster: 'S3', stage: 'independent', chapter: 6, who: 'sam',
  title: 'Price the rescue options', formulas: ['payout', 'round'],
  intro: 'A training snapshot of a company like ours in a squeeze. Put a price on each remedy before you choose one for real. Figures in $000 unless marked.',
  deliverables: ['Interest coverage, book debt ÷ equity and market debt ÷ value', 'Annual cost of the supplier extension', 'Shares issued in the bridge and value transferred to the new investor', 'Loss on the asset sale', 'The remedy you would pick for a short timing gap'],
  variants: [
    { id: 'v1', d: { ebit: 40, int: 8, debt: 100, beq: 60, sh: 100, px: 4, sur: 0.02, days: 21, bridge: 60, bpx: 3, book: 30, sale: 21 } },
    { id: 'v2', d: { ebit: 30, int: 10, debt: 120, beq: 80, sh: 100, px: 3.5, sur: 0.03, days: 30, bridge: 70, bpx: 2.8, book: 40, sale: 30 } },
  ],
  exhibit: d => ({ tables: [
    { title: 'Company snapshot', cols: ['Item', 'Value'], rows: [ch('Trailing EBIT ($000)', 'ebit', d.ebit), ch('Interest expense ($000)', 'int', d.int), ch('Debt ($000)', 'debt', d.debt), ch('Book equity ($000)', 'beq', d.beq), ch('Shares outstanding (000)', 'sh', d.sh), ch('Share price ($)', 'px', d.px)] },
    { title: 'Remedies on offer', cols: ['Remedy', 'Terms'], rows: [ch('Supplier extension', 'sup', `${d.days} more days for a ${d.sur * 100}% surcharge`), ch('Bridge equity', 'br', `${d.bridge} at $${d.bpx.toFixed(2)} a share`), ch('Asset sale', 'as', `Machine with book value ${d.book} sold for ${d.sale}`)] },
  ] }),
  items: d => {
    const newSh = d.bridge / d.bpx;
    return [
      { id: 'cov', kind: 'num', unit: 'x', label: 'Interest coverage (×)', answer: d.ebit / d.int, pts: 10, formula: 'EBIT ÷ interest' },
      { id: 'de', kind: 'num', unit: 'x', label: 'Book debt ÷ equity (×)', answer: d.debt / d.beq, pts: 10, formula: 'Debt ÷ book equity' },
      { id: 'dv', kind: 'num', unit: '%', label: 'Market debt ÷ value', answer: pct(d.debt / (d.debt + d.sh * d.px)), pts: 15, formula: 'Debt ÷ (debt + price × shares)', sub: `${d.debt} ÷ (${d.debt} + ${d.px} × ${d.sh})` },
      { id: 'apr', kind: 'num', unit: '%', label: 'Approximate annual cost of the supplier extension', answer: pct(d.sur * 365 / d.days), pts: 15, formula: 'Surcharge × 365 ÷ extra days', sub: `${d.sur * 100}% × 365 ÷ ${d.days}` },
      { id: 'nsh', kind: 'num', unit: 'n', label: 'New shares issued in the bridge (000)', answer: newSh, pts: 10, formula: 'Bridge amount ÷ bridge price' },
      { id: 'xfer', kind: 'num', unit: '$000', label: 'Value transferred to the bridge investor', answer: newSh * (d.px - d.bpx), pts: 15, formula: 'New shares × (market price − bridge price)', ft: x => x.nsh * (d.px - d.bpx), explain: 'Existing holders give up this much because the shares are sold below their market value.' },
      { id: 'loss', kind: 'num', unit: '$000', label: 'Loss on the asset sale', answer: d.book - d.sale, pts: 5, formula: 'Book value − sale price' },
      { id: 'pick', kind: 'choice', label: 'For a four-week timing gap, which remedy costs existing shareholders least?', options: ['The supplier extension: a high annual rate, but a small dollar cost for a short gap', 'Bridge equity: no interest to pay', 'The asset sale: it raises the most cash'], answer: 0, pts: 20 },
    ];
  },
};

/* ======================= Chapter 7 ======================= */
const G7 = {
  id: 'g7-eva', cluster: 'S8', stage: 'guided', chapter: 7, who: 'priya',
  title: 'Does the next dollar earn its keep?', formulas: ['eva'],
  intro: 'Before deciding what to do with spare cash, measure whether our capital earns its cost. Figures in $000.',
  variants: [{ id: 'base', d: { ebit: 80, tax: 0.25, cap: 500, w: 0.10, inv: 100, nop: 8 } }],
  exhibit: d => ({ tables: [{ title: 'Relay Crate, next year ($000)', cols: ['Item', 'Value'], rows: [ch('EBIT', 'ebit', d.ebit), ch('Tax rate', 'tax', '25%'), ch('Beginning invested capital', 'cap', d.cap), ch('Cost of capital', 'w', '10%'), ch('Proposed new investment', 'inv', d.inv), ch('NOPAT the new investment adds', 'nop', d.nop)] }] }),
  steps: d => {
    const nopat = d.ebit * (1 - d.tax);
    return [
      { id: 'nopat', kind: 'num', unit: '$000', label: 'NOPAT', answer: nopat, cells: ['ebit', 'tax'], formula: 'NOPAT = EBIT × (1 − t)', sub: '80 × 0.75', worked: true, explain: '60.' },
      { id: 'chg', kind: 'num', unit: '$000', label: 'Capital charge', answer: d.w * d.cap, cells: ['cap', 'w'], formula: 'Charge = cost of capital × beginning invested capital', sub: '10% × 500', hint: 'Use capital at the start of the year.', explain: '50.', fresh: { q: 'Capital 300 at 12%. Charge?', answer: 36, unit: '$000' } },
      { id: 'eva', kind: 'num', unit: '$000', label: 'EVA', answer: nopat - d.w * d.cap, cells: ['ebit', 'cap'], formula: 'EVA = NOPAT − charge', sub: '60 − 50', hint: 'Subtract the charge from NOPAT.', explain: '+10: we earn more than our capital costs.' },
      { id: 'roic', kind: 'num', unit: '%', label: 'ROIC today', answer: pct(nopat / d.cap), cells: ['cap'], formula: 'ROIC = NOPAT ÷ invested capital', sub: '60 ÷ 500', hint: 'Divide NOPAT by capital.', explain: '12%, above the 10% cost of capital.' },
      { id: 'neva', kind: 'num', unit: '$000', label: 'EVA of the new investment alone', answer: d.nop - d.w * d.inv, cells: ['inv', 'nop', 'w'], formula: 'EVA = new NOPAT − cost of capital × new capital', sub: '8 − 10% × 100', hint: 'Treat the investment as its own little business.', explain: '−2: it earns 8% on capital that costs 10%.', fresh: { q: 'Invest 50 to earn NOPAT 6 at a 10% cost of capital. EVA?', answer: 1, unit: '$000' } },
      { id: 'pick', kind: 'choice', label: 'Profit would rise by 8. Should we invest?', options: ['No: it earns less than its cost of capital, so it lowers value', 'Yes: profit goes up', 'Yes: our overall ROIC is still above 10%'], answer: 0, explain: 'Growth adds value only when the return on the new capital beats its cost.' },
    ];
  },
};
const T7 = {
  id: 't7-buyback', cluster: 'S3', stage: 'transfer', chapter: 7, who: 'jordan',
  title: 'The debt-funded buyback pitch', formulas: ['payout', 'mm'],
  intro: 'A banker pitches borrowing to buy back shares “because EPS goes up.” Check the claims. Figures in $000 unless marked.',
  deliverables: ['Shares repurchased and EPS before and after', 'Book debt ÷ equity and market debt ÷ value after', 'PV of the tax shield on the new permanent debt', 'Whether the EPS rise proves value creation, and a better alternative'],
  variants: [
    { id: 'v1', d: { ni: 60, sh: 100, px: 6, beq: 300, borrow: 150, rd: 0.08, tax: 0.25 } },
    { id: 'v2', d: { ni: 48, sh: 80, px: 5, beq: 240, borrow: 100, rd: 0.07, tax: 0.25 } },
  ],
  exhibit: d => ({ tables: [{ title: 'Company today (no debt)', cols: ['Item', 'Value'], rows: [ch('Net income ($000)', 'ni', d.ni), ch('Shares outstanding (000)', 'sh', d.sh), ch('Share price ($)', 'px', d.px), ch('Book equity ($000)', 'beq', d.beq), ch('Proposed permanent borrowing ($000)', 'borrow', d.borrow), ch('Interest rate', 'rd', pct(d.rd) + '%'), ch('Tax rate', 'tax', '25%'), ch('Buyback price', 'bp', 'at today’s price')] }] }),
  items: d => {
    const rep = d.borrow / d.px, ni2 = d.ni - d.borrow * d.rd * (1 - d.tax);
    return [
      { id: 'rep', kind: 'num', unit: 'n', label: 'Shares repurchased (000)', answer: rep, pts: 10, formula: 'Borrowing ÷ price' },
      { id: 'eps0', kind: 'num', unit: 'ps', label: 'EPS before ($)', answer: d.ni / d.sh, pts: 10, formula: 'Net income ÷ shares' },
      { id: 'eps1', kind: 'num', unit: 'ps', label: 'EPS after ($)', answer: ni2 / (d.sh - rep), pts: 15, formula: '(Net income − after-tax interest) ÷ remaining shares', sub: `(${d.ni} − ${d.borrow} × ${d.rd} × 0.75) ÷ (${d.sh} − ${rep})`, ft: x => ni2 / (d.sh - x.rep) },
      { id: 'de', kind: 'num', unit: 'x', label: 'Book debt ÷ equity after (×)', answer: d.borrow / (d.beq - d.borrow), pts: 10, formula: 'New debt ÷ (book equity − buyback)' },
      { id: 'dv', kind: 'num', unit: '%', label: 'Market debt ÷ value after (price unchanged)', answer: pct(d.borrow / (d.borrow + (d.sh - rep) * d.px)), pts: 10, formula: 'Debt ÷ (debt + remaining shares × price)', ft: x => pct(d.borrow / (d.borrow + (d.sh - x.rep) * d.px)) },
      { id: 'pvts', kind: 'num', unit: '$000', label: 'PV of the tax shield on the permanent debt', answer: d.tax * d.borrow, pts: 15, formula: 'Tax rate × permanent debt' },
      { id: 'claim', kind: 'choice', label: '“EPS rises, so the buyback creates value.” Your verdict', options: ['False: EPS rises because equity is now riskier; any value comes from the tax shield, less expected distress costs', 'True: higher EPS always means a higher share price', 'True, but only if dividends are cut'], answer: 0, pts: 15 },
      { id: 'alt', kind: 'choice', label: 'A better alternative to put to the board', options: ['Stage the decision: keep the cash buffer, improve disclosure, and buy back only below fair value', 'Borrow twice as much to lift EPS further', 'Pay out all cash as a special dividend funded by debt'], answer: 0, pts: 15 },
    ];
  },
};

/* ======================= Chapter 8 ======================= */
const G8 = {
  id: 'g8-apv', cluster: 'S7', stage: 'guided', chapter: 8, who: 'sam',
  title: 'What the acquisition loan is worth', formulas: ['apv'],
  intro: 'The deal comes with an amortizing loan. Value its tax shields on their own. Figures in $.',
  variants: [{ id: 'base', d: { debt: 100000, rd: 0.08, tax: 0.25, rep: 50000, base: -1500 } }],
  exhibit: d => ({ tables: [{ title: 'Acquisition loan', cols: ['Item', 'Value'], rows: [ch('Opening debt', 'debt', d.debt), ch('Interest rate', 'rd', '8%'), ch('Tax rate', 'tax', '25%'), ch('Principal repaid at the end of each year', 'rep', `${d.rep.toLocaleString('en-US')} (years 1 and 2)`), ch('Shield discount rate (fixed schedule)', 'disc', '8%'), ch('Project NPV at the unlevered rate', 'base', d.base)] }] }),
  steps: d => {
    const t = taxShields([d.debt, d.debt - d.rep], d.rd, d.tax, d.rd);
    return [
      { id: 'i1', kind: 'num', unit: '$', label: 'Year-1 interest', answer: d.debt * d.rd, cells: ['debt', 'rd'], formula: 'Interest = opening debt × rate', sub: '100,000 × 8%', worked: true, explain: '$8,000.' },
      { id: 's1', kind: 'num', unit: '$', label: 'Year-1 interest tax shield', answer: t.shields[0], cells: ['tax'], formula: 'Shield = interest × tax rate', sub: '8,000 × 25%', hint: 'Every dollar of interest saves 25 cents of tax.', explain: '$2,000.', fresh: { q: 'Interest of $6,000 at a 30% tax rate. Shield in $?', answer: 1800, unit: '$' } },
      { id: 's2', kind: 'num', unit: '$', label: 'Year-2 interest tax shield', answer: t.shields[1], cells: ['debt', 'rep', 'rd', 'tax'], formula: 'Shield = (opening debt − year-1 repayment) × rate × tax', sub: '50,000 × 8% × 25%', hint: 'Year 2 starts with half the debt.', explain: '$1,000.' },
      { id: 'pv', kind: 'num', unit: '$', label: 'PV of the shields at 8%', answer: t.pv, cells: ['disc'], formula: 'PV = S₁ ÷ 1.08 + S₂ ÷ 1.08²', sub: '2,000 ÷ 1.08 + 1,000 ÷ 1.1664', hint: 'A fixed schedule is as safe as the debt, so discount at the debt rate.', explain: 'About $2,709.19.' },
      { id: 'apv', kind: 'num', unit: '$', label: 'APV of the project', answer: d.base + t.pv, cells: ['base'], formula: 'APV = base-case NPV + PV(financing side effects)', sub: '−1,500 + 2,709.19', hint: 'Add the financing value to the operating value.', explain: 'About $1,209: positive once the financing is counted.' },
      { id: 'twice', kind: 'choice', label: 'If we had valued the deal at a tax-adjusted WACC, should we add these shields too?', options: ['No: WACC already counts the shields through the after-tax cost of debt', 'Yes: always add them', 'Only the year-1 shield'], answer: 0, explain: 'Adding them again counts the same tax saving twice.' },
    ];
  },
};
function compSet(d) {
  const dv2 = marketDV(d.p2.debt, d.p2.sh, d.p2.px);
  const b1 = assetBeta(d.p1.be, d.p1.dv), b2 = assetBeta(d.p2.be, dv2), avg = (b1 + b2) / 2;
  const be = leveredBeta(avg, d.tdv), re = capm(d.rf, be, d.erp);
  return { dv2, b1, b2, avg, be, re, w: wacc(1 - d.tdv, re, d.tdv, d.rd, d.tax) };
}
const I8A = {
  id: 'i8-comps', cluster: 'S5', stage: 'independent', chapter: 8, who: 'priya',
  title: 'A discount rate for the wash network', formulas: ['beta'],
  intro: 'Three listed companies look similar to the repair network we might buy. Only some are real comparables.',
  deliverables: ['Choose the pure plays and say why', 'Market debt ÷ value for the peer that shows raw inputs', 'Each asset beta and their average', 'Equity beta at the target mix, cost of equity with the right risk-free rate, and WACC'],
  variants: [
    { id: 'v1', d: { p1: { n: 'SudsCo', be: 1.3, dv: 0.30 }, p2: { n: 'RinseLine', be: 1.1, debt: 30, sh: 14, px: 10 }, x: { n: 'CartHub', what: 'online marketplace', be: 2.0, dv: 0.10 }, tdv: 0.35, y: [3.0, 4.2, 5.0], rf: 0.042, erp: 0.055, rd: 0.07, tax: 0.25 } },
    { id: 'v2', d: { p1: { n: 'SudsCo', be: 1.4, dv: 0.25 }, p2: { n: 'RinseLine', be: 1.2, debt: 40, sh: 20, px: 8 }, x: { n: 'FreshCart', what: 'meal-kit retailer', be: 0.7, dv: 0.05 }, tdv: 0.30, y: [3.1, 4.0, 5.1], rf: 0.04, erp: 0.05, rd: 0.075, tax: 0.25 } },
  ],
  exhibit: d => ({ tables: [
    { title: 'Listed companies (debt weights at market; debt beta 0)', cols: ['Company', 'Business', 'Equity beta', 'Leverage'], rows: [ch(d.p1.n, 'p1', 'Commercial crate washing and repair', d.p1.be, `D/V ${pct(d.p1.dv)}%`), ch(d.p2.n, 'p2', 'Crate and pallet repair depots', d.p2.be, `Debt ${d.p2.debt}; ${d.p2.sh} shares at $${d.p2.px}`), ch(d.x.n, 'x', d.x.what + ', shares our customers', d.x.be, `D/V ${pct(d.x.dv)}%`)] },
    { title: 'Market inputs', cols: ['Input', 'Value'], rows: [ch('3-month bill / 30-year bond / historical long bond', 'y', `${d.y[0]}% / ${d.y[1]}% / ${d.y[2]}%`), ch('Equity risk premium', 'erp', pct(d.erp) + '%'), ch('Target debt ÷ value', 'tdv', pct(d.tdv) + '%'), ch('Cost of debt', 'rd', pct(d.rd) + '%'), ch('Tax rate', 'tax', '25%')] },
  ] }),
  items: d => {
    const c = compSet(d);
    return [
      { id: 'peers', kind: 'picks', label: 'Pure plays to use', options: [['p1', d.p1.n], ['p2', d.p2.n], ['x', d.x.n]], answer: ['p1', 'p2'], pts: 10 },
      { id: 'dv2', kind: 'num', unit: '%', label: `${d.p2.n} market debt ÷ value`, answer: pct(c.dv2), pts: 5, formula: 'Debt ÷ (debt + shares × price)', sub: `${d.p2.debt} ÷ (${d.p2.debt} + ${d.p2.sh} × ${d.p2.px})` },
      { id: 'b1', kind: 'num', unit: 'beta', label: `${d.p1.n} asset beta`, answer: c.b1, pts: 10, formula: 'βA = (E/V) × βE with zero debt beta' },
      { id: 'b2', kind: 'num', unit: 'beta', label: `${d.p2.n} asset beta`, answer: c.b2, pts: 10, formula: 'βA = (E/V) × βE', ft: x => (1 - x.dv2 / 100) * d.p2.be },
      { id: 'avg', kind: 'num', unit: 'beta', label: 'Average asset beta', answer: c.avg, pts: 5, ft: x => (x.b1 + x.b2) / 2 },
      { id: 'be', kind: 'num', unit: 'beta', label: 'Equity beta at the target mix', answer: c.be, pts: 15, formula: 'βE = βA × (1 + D/E)', sub: `${c.avg.toFixed(4)} × (1 + ${d.tdv} ÷ ${1 - d.tdv})`, ft: x => leveredBeta(x.avg, d.tdv) },
      { id: 'rf', kind: 'choice', label: 'Risk-free rate for a long-lived acquisition', options: [`${d.y[0]}% (3-month bill)`, `${d.y[1]}% (30-year bond)`, `${d.y[2]}% (historical long bond)`], answer: 1, pts: 5 },
      { id: 're', kind: 'num', unit: '%', label: 'Cost of equity', answer: pct(c.re), pts: 15, formula: 'rE = rf + βE × ERP', ft: x => pct(capm(d.rf, x.be, d.erp)) },
      { id: 'w', kind: 'num', unit: '%', label: 'WACC', answer: pct(c.w), pts: 20, formula: 'WACC = (E/V)·rE + (D/V)·rD·(1 − t)', sub: `${1 - d.tdv} × ${pct(c.re).toFixed(3)}% + ${d.tdv} × ${pct(d.rd)}% × 0.75`, ft: x => pct(wacc(1 - d.tdv, x.re / 100, d.tdv, d.rd, d.tax)) },
      { id: 'why', kind: 'choice', label: `Why leave out ${d.x.n}?`, options: ['Its business model has different systematic risk, even though it shares our customers', 'Its beta is too far from 1', 'It has too little debt'], answer: 0, pts: 5 },
    ];
  },
};
function standalone(d) {
  const v = d.f1 / (d.r - d.g), syn = d.syn * annuityPV(1, d.r, d.n), net = syn - d.integ;
  return { v, syn, net, npv: v + net - d.ask, max: v + net };
}
const I8B = {
  id: 'i8-standalone', cluster: 'S6', stage: 'independent', chapter: 8, who: 'elena',
  title: 'What is the repair network worth?', formulas: ['tv', 'syn'],
  intro: 'The owner of a wash-and-repair network wants to sell. Value it on its own, then with what we bring. Figures in $000.',
  deliverables: ['Standalone enterprise value', 'PV of synergies and the net after integration', 'NPV to us at the asking price and the maximum price', 'A recommendation'],
  variants: [
    { id: 'v1', d: { f1: 34, g: 0.02, r: 0.11, syn: 13, n: 5, integ: 28, ask: 350 } },
    { id: 'v2', d: { f1: 30, g: 0.025, r: 0.11, syn: 10, n: 5, integ: 25, ask: 340 } },
  ],
  exhibit: d => ({ tables: [{ title: 'Target and deal ($000)', cols: ['Input', 'Value'], rows: [ch('Standalone FCF next year', 'f1', d.f1), ch('Growth after that, forever', 'g', pct(d.g) + '%'), ch('Unlevered cost of capital', 'r', pct(d.r) + '%'), ch('After-tax synergies per year, years 1–5 (same risk)', 'syn', d.syn), ch('Integration cost at closing', 'integ', d.integ), ch('Asking price (enterprise value)', 'ask', d.ask)] }] }),
  items: d => {
    const c = standalone(d);
    return [
      { id: 'v', kind: 'num', unit: '$000', label: 'Standalone enterprise value', answer: c.v, pts: 25, formula: 'FCF₁ ÷ (r − g)', sub: `${d.f1} ÷ (${d.r} − ${d.g})` },
      { id: 'syn', kind: 'num', unit: '$000', label: 'PV of synergies', answer: c.syn, pts: 15, formula: 'Synergy × annuity factor (5 years)', sub: `${d.syn} × ${annuityPV(1, d.r, d.n).toFixed(4)}` },
      { id: 'net', kind: 'num', unit: '$000', label: 'Synergies net of integration', answer: c.net, pts: 10, formula: 'PV synergies − integration', ft: x => x.syn - d.integ },
      { id: 'npv', kind: 'num', unit: '$000', label: 'NPV to us at the asking price', answer: c.npv, pts: 20, formula: 'Standalone + net synergies − price', ft: x => x.v + x.net - d.ask },
      { id: 'max', kind: 'num', unit: '$000', label: 'Maximum price we should pay', answer: c.max, pts: 15, formula: 'Standalone + net synergies', ft: x => x.v + x.net },
      { id: 'rec', kind: 'choice', label: 'Recommendation', options: ['Buy at or below the maximum, and try to negotiate below the ask to keep more of the synergies', 'Pay any price up to the standalone value plus all synergies before integration', 'Walk away: synergies should never be paid for'], answer: 0, pts: 15 },
    ];
  },
};

/* ======================= Chapter 9 ======================= */
function hub(d) {
  const f1 = fcf({ ebit: d.ebit[0], tax: d.tax, dep: d.dep[0], capex: d.capex[0], dNwc: d.dnwc[0], credit: d.credit });
  const f2 = fcf({ ebit: d.ebit[1], tax: d.tax, dep: d.dep[1], capex: d.capex[1], dNwc: d.dnwc[1] });
  const ba = assetBeta(d.pbe, d.pdv), be = leveredBeta(ba, d.tdv), re = capm(d.rf, be, d.erp), w = wacc(1 - d.tdv, re, d.tdv, d.rd, d.tax);
  const tv = d.mult * (d.ebit[1] + d.dep[1]), f0 = -(d.eq + d.nwc0);
  return { f0, f1, f2, ba, be, re, w, tv, npv: npv(w, [f0, f1, f2 + tv]) };
}
const T9A = {
  id: 't9-hub', cluster: 'S5', stage: 'transfer', chapter: 9, who: 'mateo',
  title: 'A service hub with its own risk', formulas: ['fcf', 'beta', 'tv'],
  intro: 'A regional service hub. Its risk is not ours, and the hub will be sold after two years. Figures in $000.',
  deliverables: ['Free cash flow for years 0, 1 and 2', 'A discount rate from the risk-matched peer', 'Exit value and NPV', 'What happens if the corporate rate is imposed instead'],
  variants: [
    { id: 'v1', d: { eq: 90, nwc0: 12, ebit: [20, 26], dep: [10, 10], capex: [6, 8], dnwc: [3, 4], credit: 5, tax: 0.25, pbe: 1.5, pdv: 0.2, tdv: 0.4, rd: 0.07, rf: 0.04, erp: 0.05, mult: 3.0 } },
    { id: 'v2', d: { eq: 90, nwc0: 12, ebit: [20, 26], dep: [10, 10], capex: [6, 8], dnwc: [3, 4], credit: 5, tax: 0.25, pbe: 1.5, pdv: 0.2, tdv: 0.4, rd: 0.07, rf: 0.04, erp: 0.05, mult: 2.5 } },
  ],
  exhibit: d => ({ tables: [
    { title: 'Service hub ($000)', cols: ['', 'Year 0', 'Year 1', 'Year 2'], rows: [ch('Equipment', 'eq', -d.eq, '', ''), ch('Initial NWC', 'nwc0', -d.nwc0, '', ''), ch('EBIT (after depreciation)', 'ebit', '', ...d.ebit), ch('Depreciation', 'dep', '', ...d.dep), ch('Capex', 'capex', '', ...d.capex), ch('Increase in NWC', 'dnwc', '', ...d.dnwc), ch('Usable tax credit', 'credit', '', d.credit, 0)] },
    { title: 'Rate and exit inputs', cols: ['Input', 'Value'], rows: [ch('Risk-matched peer: equity beta, market D/V', 'peer', `${d.pbe}, ${pct(d.pdv)}%`), ch('Debt beta (peer and project)', 'bd', 0), ch('Project target D/V; rate on project debt', 'tdv', `${pct(d.tdv)}%; ${pct(d.rd)}%`), ch('Long risk-free rate; ERP', 'rf', `${pct(d.rf)}%; ${pct(d.erp)}%`), ch('Tax rate', 'tax', '25%'), ch('Exit: sell at a multiple of year-2 EBITDA, no separate NWC recovery', 'mult', `${d.mult.toFixed(1)}×`), ch('Corporate WACC used elsewhere', 'corp', '8%')] },
  ] }),
  items: d => {
    const c = hub(d);
    return [
      { id: 'f0', kind: 'num', unit: '$000', label: 'Year-0 FCF', answer: c.f0, pts: 5 },
      { id: 'f1', kind: 'num', unit: '$000', label: 'Year-1 FCF', answer: c.f1, pts: 10, formula: 'EBIT × (1 − t) + D − capex − ΔNWC + tax credit', sub: '20 × 0.75 + 10 − 6 − 3 + 5' },
      { id: 'f2', kind: 'num', unit: '$000', label: 'Year-2 FCF', answer: c.f2, pts: 10, formula: 'EBIT × (1 − t) + D − capex − ΔNWC', sub: '26 × 0.75 + 10 − 8 − 4' },
      { id: 'ba', kind: 'num', unit: 'beta', label: 'Peer asset beta', answer: c.ba, pts: 10 },
      { id: 'be', kind: 'num', unit: 'beta', label: 'Project equity beta', answer: c.be, pts: 10, ft: x => leveredBeta(x.ba, d.tdv) },
      { id: 're', kind: 'num', unit: '%', label: 'Cost of equity', answer: pct(c.re), pts: 5, ft: x => pct(capm(d.rf, x.be, d.erp)) },
      { id: 'w', kind: 'num', unit: '%', label: 'Project WACC', answer: pct(c.w), pts: 15, ft: x => pct(wacc(1 - d.tdv, x.re / 100, d.tdv, d.rd, d.tax)) },
      { id: 'tv', kind: 'num', unit: '$000', label: 'Exit value at the end of year 2', answer: c.tv, pts: 10, formula: 'Multiple × year-2 EBITDA (EBIT + depreciation)', sub: `${d.mult} × (26 + 10)` },
      { id: 'npv', kind: 'num', unit: '$000', label: 'NPV', answer: c.npv, pts: 15, formula: 'CF₀ + FCF₁ ÷ (1 + r) + (FCF₂ + exit) ÷ (1 + r)²', ft: x => npv(x.w / 100, [x.f0, x.f1, x.f2 + x.tv]) },
      { id: 'corp', kind: 'choice', label: 'If the board imposed the 8% corporate WACC instead', options: ['NPV would look higher than it is, so we could approve a riskier project that destroys value', 'NPV would fall, so we would reject it', 'Nothing changes: the rate does not affect NPV'], answer: 0, pts: 10 },
    ];
  },
};
function rollout(d) {
  const contrib = d.sales * d.cm, dep = d.capex / 3, ebit = contrib - d.fixed - dep, nwc = d.sales * d.dso / 365;
  const nop = ebit * (1 - d.tax);
  const f1 = nop + dep - nwc + d.credit, f2 = nop + dep, f3 = nop + dep + nwc;
  return { contrib, dep, ebit, nwc, f1, f2, f3, npv: npv(d.r, [-d.capex, f1, f2, f3]) };
}
const T9B = {
  id: 't9-rollout', cluster: 'S4', stage: 'transfer', chapter: 9, who: 'elena',
  title: 'The national account, three years', formulas: ['fcf', 'npv'],
  intro: 'A national grocer offers a three-year contract on long payment terms. Decide what is incremental. Figures in $000.',
  deliverables: ['Annual EBIT', 'Working capital tied up by the payment terms', 'Free cash flow for years 1, 2 and 3', 'NPV and a recommendation'],
  variants: [
    { id: 'v1', d: { sales: 450, cm: 0.25, fixed: 40, hq: 15, capex: 180, dso: 60, credit: 18, tax: 0.25, r: 0.10 } },
    { id: 'v2', d: { sales: 450, cm: 0.25, fixed: 40, hq: 15, capex: 180, dso: 30, credit: 18, tax: 0.25, r: 0.10 } },
  ],
  exhibit: d => ({ tables: [{ title: 'Three-year contract ($000)', cols: ['Input', 'Value'], rows: [ch('Equipment and fit-out at year 0 (straight-line, 3 years, no salvage)', 'capex', d.capex), ch('Sales per year, years 1–3', 'sales', d.sales), ch('Contribution margin', 'cm', pct(d.cm) + '%'), ch('Incremental fixed costs per year', 'fixed', d.fixed), ch('Head-office overhead allocated to the contract per year (unchanged either way)', 'hq', d.hq), ch('Customer pays after (days)', 'dso', d.dso), ch('Receivables recovered at the end of year 3', 'rec', 'yes'), ch('One-time tax credit, usable in year 1', 'credit', d.credit), ch('Tax rate; discount rate', 'r', `25%; ${pct(d.r)}%`)] }] }),
  items: d => {
    const c = rollout(d);
    return [
      { id: 'ebit', kind: 'num', unit: '$000', label: 'Annual incremental EBIT', answer: c.ebit, pts: 10, formula: 'Sales × margin − incremental fixed − depreciation', sub: `${d.sales} × ${d.cm} − ${d.fixed} − ${c.dep}`, explain: 'The head-office allocation is not incremental.' },
      { id: 'nwc', kind: 'num', unit: '$000', label: 'Receivables tied up', answer: c.nwc, pts: 10, formula: 'Sales × days ÷ 365', sub: `${d.sales} × ${d.dso} ÷ 365` },
      { id: 'f1', kind: 'num', unit: '$000', label: 'Year-1 FCF', answer: c.f1, pts: 15, formula: 'EBIT × (1 − t) + D − ΔNWC + tax credit', ft: x => x.ebit * (1 - d.tax) + c.dep - x.nwc + d.credit },
      { id: 'f2', kind: 'num', unit: '$000', label: 'Year-2 FCF', answer: c.f2, pts: 10, formula: 'EBIT × (1 − t) + D', ft: x => x.ebit * (1 - d.tax) + c.dep },
      { id: 'f3', kind: 'num', unit: '$000', label: 'Year-3 FCF', answer: c.f3, pts: 15, formula: 'EBIT × (1 − t) + D + receivables recovered', ft: x => x.ebit * (1 - d.tax) + c.dep + x.nwc },
      { id: 'npv', kind: 'num', unit: '$000', label: 'NPV', answer: c.npv, pts: 20, formula: '−capex + Σ FCF ÷ (1 + r)^t', ft: x => npv(d.r, [-d.capex, x.f1, x.f2, x.f3]) },
      { id: 'hq', kind: 'choice', label: 'The head-office allocation', options: ['Leave it out: it does not change if we sign', 'Subtract it every year', 'Subtract it only in year 1'], answer: 0, pts: 5 },
      { id: 'rec', kind: 'choice', label: 'Recommendation', options: c.npv >= 0 ? ['Sign: NPV is positive, but watch the cash tied up in receivables', 'Decline: the contract loses money on an accounting basis', 'Sign only if the overhead allocation is waived'] : ['Do not sign on these terms: negotiate shorter payment terms, which turn NPV positive', 'Sign: sales growth is always worth it', 'Sign: EBIT is positive'], answer: 0, pts: 15 },
    ];
  },
};
const I9A = {
  id: 'i9-complements', cluster: 'S7', stage: 'independent', chapter: 9, who: 'mateo',
  title: 'Two facilities, apart and together', formulas: ['npv', 'syn'],
  intro: 'A wash line and a repair bay. Each alone, then both together with shared staff. Five-year projects at 10%. Figures in $000.',
  deliverables: ['NPV of each facility on its own', 'NPV of both together', 'Value of the combination beyond the separate projects', 'What to do'],
  variants: [
    { id: 'v1', d: { a0: 60, a: 14, b0: 40, b: 11, s: 6, r: 0.10, n: 5 } },
    { id: 'v2', d: { a0: 50, a: 12, b0: 45, b: 12, s: 5, r: 0.10, n: 5 } },
  ],
  exhibit: d => ({ tables: [{ title: 'Facilities ($000)', cols: ['', 'Cost now', 'FCF per year, years 1–5'], rows: [ch('Wash line', 'a', d.a0, d.a), ch('Repair bay', 'b', d.b0, d.b), ch('Extra FCF if both run (shared staff)', 's', '', d.s), ch('Discount rate', 'r', '10%', '')] }] }),
  items: d => {
    const af = annuityPV(1, d.r, d.n), A = d.a * af - d.a0, B = d.b * af - d.b0, T = (d.a + d.b + d.s) * af - d.a0 - d.b0;
    return [
      { id: 'na', kind: 'num', unit: '$000', label: 'NPV of the wash line alone', answer: A, pts: 20, formula: 'FCF × annuity factor − cost', sub: `${d.a} × ${af.toFixed(4)} − ${d.a0}` },
      { id: 'nb', kind: 'num', unit: '$000', label: 'NPV of the repair bay alone', answer: B, pts: 20, formula: 'FCF × annuity factor − cost' },
      { id: 'nt', kind: 'num', unit: '$000', label: 'NPV of both together', answer: T, pts: 20, formula: '(FCF A + FCF B + shared saving) × annuity − both costs' },
      { id: 'syn', kind: 'num', unit: '$000', label: 'Value of combining them beyond the separate NPVs', answer: T - A - B, pts: 20, formula: 'Joint NPV − NPV A − NPV B', ft: x => x.nt - x.na - x.nb },
      { id: 'rec', kind: 'choice', label: 'What should we do?', options: [A < 0 ? 'Build both together: the wash line alone destroys value, but the pair creates it' : 'Build both together: the pair is worth more than the parts', 'Build only the project with the higher IRR', 'Build neither until both are positive alone'], answer: 0, pts: 20 },
    ];
  },
};
function roic(d) {
  const ebit = d.sales * d.cm - d.fixed, nop = ebit * (1 - d.tax), cap = d.capex + d.sales * d.dso / 365;
  return { ebit, nop, cap, roic: nop / cap, eva: nop - d.w * cap, val: nop / d.w - cap };
}
const I9B = {
  id: 'i9-roic', cluster: 'S8', stage: 'independent', chapter: 9, who: 'priya',
  title: 'Is the growth worth it?', formulas: ['eva'],
  intro: 'Steady-state economics of a rollout, assuming maintenance capex equals depreciation. Figures in $000.',
  deliverables: ['NOPAT and invested capital', 'ROIC and EVA', 'Value created by the rollout', 'Verdict'],
  variants: [
    { id: 'v1', d: { sales: 450, cm: 0.25, fixed: 80, capex: 180, dso: 60, tax: 0.25, w: 0.105 } },
    { id: 'v2', d: { sales: 450, cm: 0.25, fixed: 60, capex: 180, dso: 60, tax: 0.25, w: 0.105 } },
  ],
  exhibit: d => ({ tables: [{ title: 'Rollout at steady state ($000)', cols: ['Input', 'Value'], rows: [ch('Added sales per year', 'sales', d.sales), ch('Contribution margin', 'cm', pct(d.cm) + '%'), ch('Incremental fixed overhead (including depreciation)', 'fixed', d.fixed), ch('Fleet and facility', 'capex', d.capex), ch('Collection period (days)', 'dso', d.dso), ch('Tax rate', 'tax', '25%'), ch('Cost of capital', 'w', pct(d.w) + '%')] }] }),
  items: d => {
    const c = roic(d);
    return [
      { id: 'nop', kind: 'num', unit: '$000', label: 'NOPAT', answer: c.nop, pts: 15, formula: '(Sales × margin − fixed) × (1 − t)' },
      { id: 'cap', kind: 'num', unit: '$000', label: 'Invested capital (fleet plus receivables)', answer: c.cap, pts: 15, formula: 'Capex + sales × days ÷ 365' },
      { id: 'roic', kind: 'num', unit: '%', label: 'ROIC', answer: pct(c.roic), pts: 15, ft: x => pct(x.nop / x.cap) },
      { id: 'eva', kind: 'num', unit: '$000', label: 'EVA per year', answer: c.eva, pts: 15, formula: 'NOPAT − cost of capital × capital', ft: x => x.nop - d.w * x.cap },
      { id: 'val', kind: 'num', unit: '$000', label: 'Value created (NOPAT ÷ cost of capital − capital)', answer: c.val, pts: 20, ft: x => x.nop / d.w - x.cap },
      { id: 'rec', kind: 'choice', label: 'Verdict', options: c.roic < d.w ? ['Do not roll out on these terms: the return on new capital is below its cost', 'Roll out: sales grow by 450', 'Roll out: EBIT is positive'] : ['Roll out: the return on new capital beats its cost', 'Do not roll out: growth always needs capital', 'Do not roll out: EVA ignores taxes'], answer: 0, pts: 20 },
    ];
  },
};

/* ======================= Chapter 10 ======================= */
function relay(d) {
  const tvg = d.f[2] * (1 + d.g) / (d.r - d.g), tvx = d.mult * d.ebitda;
  const ev = tv => npv(d.r, [0, d.f[0], d.f[1], d.f[2] + tv]);
  const evg = ev(tvg), evx = ev(tvx);
  return { tvg, tvx, evg, evx, eqg: evg + d.cash - d.debt, psg: (evg + d.cash - d.debt) * 1000 / d.sh, psx: (evx + d.cash - d.debt) * 1000 / d.sh, implied: tvg / d.ebitda };
}
const T10A = {
  id: 't10-relay', cluster: 'S6', stage: 'transfer', chapter: 10, who: 'priya',
  title: 'What is Relay Crate worth a share?', formulas: ['tv', 'bridge'],
  intro: 'A buyer is circling. Value our own equity per share two ways before we listen to them. Figures in $000.',
  deliverables: ['Terminal value and EV with perpetual growth', 'Equity value and value per share', 'Terminal value, EV and value per share with an exit multiple', 'The exit multiple the growth case implies'],
  variants: [
    { id: 'v1', d: { f: [220, 240, 255], r: 0.10, g: 0.03, ebitda: 420, mult: 6, debt: 300, cash: 120, sh: 125000 } },
    { id: 'v2', d: { f: [200, 215, 230], r: 0.095, g: 0.025, ebitda: 380, mult: 6.5, debt: 250, cash: 100, sh: 125000 } },
  ],
  exhibit: d => ({ tables: [{ title: 'Relay Crate forecast ($000; valuation today, year-end flows)', cols: ['Input', 'Value'], rows: [ch('FCF years 1 / 2 / 3', 'f', d.f.join(' / ')), ch('WACC', 'r', pct(d.r) + '%'), ch('Growth after year 3 (case 1)', 'g', pct(d.g) + '%'), ch('Year-3 EBITDA; exit multiple (case 2)', 'm', `${d.ebitda}; ${d.mult}×`), ch('Debt', 'debt', d.debt), ch('Excess cash', 'cash', d.cash), ch('Shares outstanding', 'sh', d.sh.toLocaleString('en-US'))] }] }),
  items: d => {
    const c = relay(d), ev = tv => npv(d.r, [0, d.f[0], d.f[1], d.f[2] + tv]);
    return [
      { id: 'tvg', kind: 'num', unit: '$000', label: 'Year-3 terminal value, growth case', answer: c.tvg, pts: 15, formula: 'FCF₃ × (1 + g) ÷ (r − g)' },
      { id: 'evg', kind: 'num', unit: '$000', label: 'Enterprise value, growth case', answer: c.evg, pts: 15, formula: 'Σ FCF ÷ (1 + r)^t + TV ÷ (1 + r)³', ft: x => ev(x.tvg) },
      { id: 'eqg', kind: 'num', unit: '$000', label: 'Equity value, growth case', answer: c.eqg, pts: 10, formula: 'EV + excess cash − debt', ft: x => x.evg + d.cash - d.debt },
      { id: 'psg', kind: 'num', unit: 'ps', label: 'Value per share, growth case ($)', answer: c.psg, pts: 10, formula: 'Equity × 1,000 ÷ shares', ft: x => x.eqg * 1000 / d.sh },
      { id: 'tvx', kind: 'num', unit: '$000', label: 'Year-3 terminal value, exit multiple', answer: c.tvx, pts: 10, formula: 'Multiple × year-3 EBITDA' },
      { id: 'evx', kind: 'num', unit: '$000', label: 'Enterprise value, exit multiple', answer: c.evx, pts: 15, ft: x => ev(x.tvx) },
      { id: 'psx', kind: 'num', unit: 'ps', label: 'Value per share, exit multiple ($)', answer: c.psx, pts: 10, ft: x => (x.evx + d.cash - d.debt) * 1000 / d.sh },
      { id: 'impl', kind: 'num', unit: 'x', label: 'Exit multiple implied by the growth case (×)', answer: c.implied, pts: 5, formula: 'Growth-case TV ÷ year-3 EBITDA', ft: x => x.tvg / d.ebitda },
      { id: 'pick', kind: 'choice', label: 'What explains the gap between the two answers?', options: ['The terminal assumption: the growth case implies a much higher multiple than the exit case', 'The explicit-year cash flows differ', 'Debt is counted twice in one case'], answer: 0, pts: 10 },
    ];
  },
};
function buyer(d) {
  const tv = d.f[1] * (1 + d.g) / (d.r - d.g), ev = npv(d.r, [0, d.f[0], d.f[1] + tv]), eq = ev + d.cash - d.debt;
  const syn = d.syn * annuityPV(1, d.r, d.n) - d.integ;
  return { tv, ev, eq, ps: eq * 1000 / d.sh, syn, max: ev + syn, gain: ev + syn - d.price };
}
const T10B = {
  id: 't10-buyer', cluster: 'S7', stage: 'transfer', chapter: 10, who: 'sam',
  title: 'Should the buyer pay that?', formulas: ['tv', 'bridge', 'syn'],
  intro: 'A practice case from the buyer’s side: a smaller wash-and-repair target. Figures in $000.',
  deliverables: ['Year-2 terminal value and standalone EV', 'Standalone equity and value per share', 'PV of synergies net of integration', 'Maximum enterprise price and the buyer’s gain at the quote, with a recommendation'],
  variants: [
    { id: 'v1', d: { f: [42, 45], g: 0.02, r: 0.11, price: 450, cash: 20, debt: 80, sh: 100000, integ: 15, syn: 8, n: 3 } },
    { id: 'v2', d: { f: [40, 44], g: 0.02, r: 0.11, price: 440, cash: 15, debt: 70, sh: 100000, integ: 12, syn: 7, n: 3 } },
  ],
  exhibit: d => ({ tables: [{ title: 'Target and deal ($000)', cols: ['Input', 'Value'], rows: [ch('Unlevered FCF years 1 / 2', 'f', d.f.join(' / ')), ch('Growth after year 2; WACC', 'g', `${pct(d.g)}%; ${pct(d.r)}%`), ch('Quoted price (enterprise basis)', 'price', d.price), ch('Excess cash; debt', 'cd', `${d.cash}; ${d.debt}`), ch('Ordinary shares', 'sh', d.sh.toLocaleString('en-US')), ch('Integration cost now', 'integ', d.integ), ch(`After-tax synergies per year, years 1–${d.n} (target risk)`, 'syn', d.syn)] }] }),
  items: d => {
    const c = buyer(d);
    return [
      { id: 'tv', kind: 'num', unit: '$000', label: 'Year-2 terminal value', answer: c.tv, pts: 15, formula: 'FCF₂ × (1 + g) ÷ (r − g)' },
      { id: 'ev', kind: 'num', unit: '$000', label: 'Standalone EV', answer: c.ev, pts: 15, ft: x => npv(d.r, [0, d.f[0], d.f[1] + x.tv]) },
      { id: 'eq', kind: 'num', unit: '$000', label: 'Standalone equity', answer: c.eq, pts: 10, ft: x => x.ev + d.cash - d.debt },
      { id: 'ps', kind: 'num', unit: 'ps', label: 'Value per share ($)', answer: c.ps, pts: 10, ft: x => x.eq * 1000 / d.sh },
      { id: 'syn', kind: 'num', unit: '$000', label: 'PV of synergies net of integration', answer: c.syn, pts: 15 },
      { id: 'max', kind: 'num', unit: '$000', label: 'Maximum enterprise price', answer: c.max, pts: 15, ft: x => x.ev + x.syn },
      { id: 'gain', kind: 'num', unit: '$000', label: 'Buyer’s gain at the quoted price', answer: c.gain, pts: 10, ft: x => x.max - d.price },
      { id: 'rec', kind: 'choice', label: 'Recommendation', options: ['Accept, noting that financing, downside or integration risk could narrow the gain', 'Reject: synergies are speculative so never count them', 'Offer the maximum price to be safe'], answer: 0, pts: 10 },
    ];
  },
};
function mixed(d) {
  const roic0 = d.nop0 / d.cap0, eva0 = d.nop0 - d.w * d.cap0, dn = d.nop1 - d.nop0, dc = d.cap1 - d.cap0;
  return { roic0, eva0, dn, dc, inc: dn / dc, eva1: d.nop1 - d.w * d.cap1, val: dn / d.w - dc };
}
const TF = {
  id: 'tf-growth', cluster: 'S8', stage: 'transfer', chapter: 11, who: 'jordan',
  title: 'Faster growth, lower value?', formulas: ['eva'],
  intro: 'A peer grew revenue 40% and its equity value fell. Reconcile the two with reinvestment and the return spread. Figures in $000.',
  deliverables: ['ROIC and EVA before the expansion', 'Incremental NOPAT, capital and return', 'EVA after', 'Value created by the expansion and why'],
  variants: [
    { id: 'v1', d: { nop0: 60, cap0: 500, nop1: 75, cap1: 900, w: 0.10 } },
    { id: 'v2', d: { nop0: 48, cap0: 400, nop1: 60, cap1: 700, w: 0.09 } },
  ],
  exhibit: d => ({ tables: [{ title: 'Before and after the expansion ($000, steady state)', cols: ['', 'Before', 'After'], rows: [ch('NOPAT', 'nop', d.nop0, d.nop1), ch('Invested capital', 'cap', d.cap0, d.cap1), ch('Cost of capital', 'w', pct(d.w) + '%', pct(d.w) + '%'), ch('Revenue growth', 'g', '', '+40%')] }] }),
  items: d => {
    const c = mixed(d);
    return [
      { id: 'roic0', kind: 'num', unit: '%', label: 'ROIC before', answer: pct(c.roic0), pts: 10 },
      { id: 'eva0', kind: 'num', unit: '$000', label: 'EVA before', answer: c.eva0, pts: 10 },
      { id: 'dn', kind: 'num', unit: '$000', label: 'Incremental NOPAT', answer: c.dn, pts: 10 },
      { id: 'dc', kind: 'num', unit: '$000', label: 'Incremental capital', answer: c.dc, pts: 10 },
      { id: 'inc', kind: 'num', unit: '%', label: 'Return on the new capital', answer: pct(c.inc), pts: 15, ft: x => pct(x.dn / x.dc) },
      { id: 'eva1', kind: 'num', unit: '$000', label: 'EVA after', answer: c.eva1, pts: 15 },
      { id: 'val', kind: 'num', unit: '$000', label: 'Value created by the expansion (new NOPAT ÷ cost of capital − new capital)', answer: c.val, pts: 15, ft: x => x.dn / d.w - x.dc },
      { id: 'why', kind: 'choice', label: 'Why did value fall while revenue grew?', options: ['The new capital earns far less than its cost, so growth destroyed value', 'Revenue growth always lowers value', 'Higher taxes on higher revenue'], answer: 0, pts: 15 },
    ];
  },
};

export const LATER = [G3, I3, G4, G5A, G5B, I5, T6A, T6B, I6, G7, T7, G8, I8A, I8B, T9A, T9B, I9A, I9B, T10A, T10B, TF];
