// Chapters 3–10: the live company after Northfield, the chapter decisions, their previews and scores.
// Pure. Model money is in dollars; postings to the ledger convert to integer cents once.
// Every preview runs on the state the player sees before committing (design-spec §5, §7).
import { npv, annuityPV } from './finance.js';
import { post, C } from './engine.js';

export const FLOOR = 20000;             // minimum cash from Chapter 3 on, $
export const TAX = 0.25;
export const PRICE = 62, KIT = 29, MARGIN = PRICE - KIT, OUT_EXTRA = 8, WEEKS_Q = 13, DAYS_Q = 91;
export const FIXED_Q = 40000;

const d$ = c => c / 100;
const r0 = x => Math.round(x);
export const cashOf = s => d$(s.bal.cash);
export const debtOf = co => co.loans.reduce((a, l) => a + l.bal, 0);
export const undrawn = co => { const l = co.loans.find(x => x.id === 'line'); return l && !co.frozen ? l.limit - l.bal : 0; };
export const totalShares = s => s.holders.reduce((a, h) => a + h.shares, 0);
export const yourPct = s => s.holders[0].shares / totalShares(s);

/* ---------------- live company ---------------- */
export function coInit() {
  return { demand: 200, cap: 200, outCap: 0, saving: 0, shiftQ: 0, depQ: 0, loans: [], frozen: false,
    fleet: 0, fleetFixedQ: 0, util: 0.65, factoryQ: 0, acqQ: 0, regionSalesQ: 0, regionQ: 0, quarters: [], youDivs: 0, exit: null };
}
/** One quarter of trading from the company settings, in dollars. */
export function quarter(co) {
  const inh = Math.min(co.demand, co.cap), out = Math.min(Math.max(0, co.demand - co.cap), co.outCap);
  const crates = WEEKS_Q * (inh + out), trips = co.fleet * 24 * co.util / 4;
  const sales = crates * PRICE + trips * 8 + co.acqQ / 0.25 + co.regionSalesQ + co.factoryQ / 0.3;
  const direct = WEEKS_Q * (inh * (KIT - co.saving) + out * (KIT + OUT_EXTRA)) + trips * 2.5;
  const opex = FIXED_Q + co.shiftQ + co.fleetFixedQ + (co.acqQ / 0.25 - co.acqQ) + (co.regionSalesQ - co.regionQ) + (co.factoryQ / 0.3 - co.factoryQ);
  const ebitda = sales - direct - opex, dep = co.depQ, ebit = ebitda - dep;
  const interest = co.loans.reduce((a, l) => a + l.bal * l.rate / 4, 0), ebt = ebit - interest, tax = Math.max(0, ebt * TAX);
  return { crates, trips, sales, direct, opex, ebitda, dep, ebit, interest, ebt, tax, ni: ebt - tax };
}
export function postQuarter(s, label) {
  const q = quarter(s.co), id = 'q' + (s.co.quarters.length + 1);
  const cents = { sales: C(q.sales), direct: C(q.direct), opex: C(q.opex), dep: C(q.dep), interest: C(q.interest), tax: C(q.tax) };
  const net = cents.sales - cents.direct - cents.opex - cents.interest - cents.tax;
  const lines = [{ a: 'revenue', cr: cents.sales }, { a: 'cogs', dr: cents.direct }, { a: 'opex', dr: cents.opex }, { a: 'interest', dr: cents.interest }, { a: 'tax', dr: cents.tax }];
  if (net >= 0) lines.push({ a: 'cash', dr: net }); else lines.push({ a: 'cash', cr: -net });
  s.day += DAYS_Q;
  post(s, { id: 'tx-' + id, day: s.day, memo: `${label}: quarter of trading (sales ${fmt(q.sales)}, EBIT ${fmt(q.ebit)})`, lines: lines.filter(l => (l.dr || l.cr)) });
  if (cents.dep) post(s, { id: 'tx-' + id + '-dep', day: s.day, memo: `${label}: depreciation`, lines: [{ a: 'depn', dr: cents.dep }, { a: 'ppe', cr: cents.dep }] });
  s.co.quarters.push({ ch: s.chapter, day: s.day, ...Object.fromEntries(Object.entries(q).map(([k, v]) => [k, r0(v)])) });
  if (s.bal.cash < 0) s.unpaid.push('quarter-' + id);
}
const fmt = x => (x < 0 ? '−$' : '$') + Math.abs(r0(x)).toLocaleString('en-US');

/** Split an outlay into cash above the floor and an opt-in draw on the bank line. */
export function funding(s, amount) {
  const spare = Math.max(0, cashOf(s) - FLOOR), fromCash = Math.min(amount, spare), draw = amount - fromCash;
  return { fromCash, draw, ok: draw <= undrawn(s.co) + 1e-6 };
}
function spend(s, id, amount, memo, debitLines) {
  const f = funding(s, amount);
  if (f.draw > 0) drawLine(s, id + '-draw', f.draw, `Draw on the bank line for ${memo.toLowerCase()}`);
  post(s, { id, day: s.day, memo, lines: [...debitLines, { a: 'cash', cr: C(amount) }] });
}
export function drawLine(s, id, amount, memo) {
  const l = s.co.loans.find(x => x.id === 'line'); if (!l || amount <= 0) return;
  l.bal += amount;
  post(s, { id, day: s.day, memo, lines: [{ a: 'cash', dr: C(amount) }, { a: 'debt', cr: C(amount) }] });
}
function addLoan(s, id, name, amount, rate, memo) {
  s.co.loans.push({ id, name, bal: amount, rate, limit: amount });
  post(s, { id: 'tx-' + id, day: s.day, memo, lines: [{ a: 'cash', dr: C(amount) }, { a: 'debt', cr: C(amount) }] });
}
function issueShares(s, id, name, shares, amount, memo) {
  const h = s.holders.find(x => x.name === name); if (h) h.shares += shares; else s.holders.push({ name, shares });
  post(s, { id, day: s.day, memo, lines: [{ a: 'cash', dr: C(amount) }, { a: 'equity', cr: C(amount) }] });
}
/** Fair value per share from a simple run-rate multiple, used for buyback and bridge pricing. */
export function fairPrice(s) {
  const q = quarter(s.co), eq = 6 * 4 * q.ebitda - debtOf(s.co) + cashOf(s);
  return Math.max(1, eq / totalShares(s));
}
const ok = (b, t) => ({ ok: !!b, t });

/* ======================= decisions ======================= */
// Each preview returns { opt, label, value (objective basis, $), feasible, robust, rows: [[label, text, bad?]], note }.
export const DECISIONS = {
  3: {
    who: 'sam', title: 'Choose the first backer',
    brief: 'Northfield wants a standing order of 200 crates a week. That ties up $93,600 in receivables and inventory before the first payment, the plug you found in Chapter 2. Cash must stay above $20,000.',
    rubric: 'Up to 50 for value added to your stake relative to the best option, 30 if cash stays above $20,000 after the build-up, 20 if the plan survives the disclosed downside (demand falls to 95 crates a week for a quarter) without breaking a loan covenant.',
    options: { line: 'Bank line: $120,000 limit at 8% (4% benchmark + 4 points), $1,500 fee, interest cover of at least 2.0×', equity: 'Equity: Northside Ventures invests $120,000 at $480,000 pre-money for 25,000 new shares and a board observer', small: 'Smaller plan: 150 crates a week, no outside money' },
    preview(s, opt) {
      const cash = cashOf(s), pct0 = yourPct(s), base = 45800, down = 95 * WEEKS_Q * MARGIN - FIXED_Q;
      if (opt === 'line') {
        const draw = Math.max(0, Math.ceil((FLOOR - (cash - 1500 - 93600)) / 1000) * 1000), after = cash - 1500 - 93600 + draw, iq = draw * 0.08 / 4;
        const value = (160000 + TAX * draw - 6000) * pct0;
        const cov = iq ? base / iq : Infinity, covD = iq ? down / iq : Infinity;
        return { opt, value, feasible: draw <= 120000 && after >= FLOOR, robust: covD >= 2, draw, rows: [['Cash in', `${fmt(draw)} drawn of $120,000`], ['Cash after the build-up', fmt(after), after < FLOOR], ['Interest and fee, first year', fmt(draw * 0.08 + 1500)], ['Your ownership after', `${(pct0 * 100).toFixed(0)}%`], ['Value added to your stake', `${fmt(value)} (plan +$160,000, tax shields ${fmt(TAX * draw)}, expected distress −$6,000)`], ['Interest cover: base / downside', `${cov.toFixed(1)}× / ${covD.toFixed(1)}×`, covD < 2]] };
      }
      if (opt === 'equity') {
        const after = cash + 120000 - 93600, sh = totalShares(s), p1 = s.holders[0].shares / (sh + 25000);
        const value = p1 * (480000 + 160000 + 120000) - pct0 * 480000;
        return { opt, value, feasible: after >= FLOOR, robust: true, rows: [['Cash in', '$120,000 for 25,000 shares ($4.80 each)'], ['Cash after the build-up', fmt(after), after < FLOOR], ['Fixed financing cost', 'None'], ['Your ownership after', `${(p1 * 100).toFixed(0)}% (investor 20%)`], ['Value added to your stake', `${fmt(value)} (the $480,000 price leaves out the plan’s $160,000)`], ['Interest cover', 'No debt, no covenant']] };
      }
      const after = cash - 36000, value = 60000 * pct0;
      return { opt, value, feasible: after >= FLOOR, robust: true, rows: [['Cash in', 'None'], ['Cash after a $36,000 build-up', fmt(after), after < FLOOR], ['Fixed financing cost', 'None'], ['Your ownership after', `${(pct0 * 100).toFixed(0)}%`], ['Value added to your stake', `${fmt(value)} (smaller plan +$60,000)`], ['Interest cover', 'No debt']] };
    },
    apply(s, opt, p) {
      const co = s.co;
      if (opt === 'line') {
        co.loans.push({ id: 'line', name: 'Bank line', bal: 0, rate: 0.08, limit: 120000, cov: 2 });
        post(s, { id: 'tx-c3-fee', day: s.day, memo: 'Bank line setup fee', lines: [{ a: 'fees', dr: C(1500) }, { a: 'cash', cr: C(1500) }] });
        drawLine(s, 'tx-c3-draw', p.draw, 'Draw on the bank line for the Northfield build-up');
      }
      if (opt === 'equity') { issueShares(s, 'tx-c3-equity', 'Northside Ventures', 25000, 120000, 'Northside Ventures buys 25,000 new shares at $4.80'); co.observer = true; }
      const wc = opt === 'small' ? [24000, 12000] : [62400, 31200];
      post(s, { id: 'tx-c3-wc', day: s.day, memo: 'Working capital for the standing order: receivables and stock', lines: [{ a: 'ar', dr: C(wc[0]) }, { a: 'inv', dr: C(wc[1]) }, { a: 'cash', cr: C(wc[0] + wc[1]) }] });
      co.demand = opt === 'small' ? 150 : 200;
    },
  },
  4: {
    who: 'mateo', title: 'Add capacity',
    brief: 'Demand has reached 360 crates a week and the bench makes 200. Every plan is compared with turning the extra work away, over three years at 10%.',
    rubric: 'Up to 50 for NPV relative to the best option, 30 if we can fund the upfront cost and keep $20,000, 20 if we lose no more than $15,000 when demand falls back to 200 a week.',
    options: { none: 'Turn the extra work away', outsource: 'Outsource up to 100 crates a week ($8 extra each)', shift: 'Second shift: +120 a week, $12,000 setup, $1,100 a week while running', combo: 'Second shift and outsourcing', automate: 'Automate: +200 a week, saves $3 a crate, $110,000 (60% vendor loan at 9%)' },
    plans: { none: [200, 0, 0, 0, 0], outsource: [200, 100, 0, 0, 0], shift: [320, 0, 0, 57200, 12000], combo: [320, 100, 0, 57200, 12000], automate: [400, 0, 3, 0, 110000] },
    calc(opt, demand) {
      const [cap, out, sav, shiftY, capex] = this.plans[opt];
      const inh = Math.min(demand, cap), o = Math.min(Math.max(0, demand - cap), out);
      const contrib = 52 * (inh * (MARGIN + sav) + o * (MARGIN - OUT_EXTRA)) - 52 * Math.min(demand, 200) * MARGIN;
      const dep = capex / 3, pre = contrib - (demand > 200 ? shiftY : 0) - dep, f = pre * (1 - TAX) + dep;
      return npv(0.10, [-capex, f, f, f]);
    },
    preview(s, opt) {
      const [cap, out, , , capex] = this.plans[opt], loan = opt === 'automate' ? 66000 : 0, cashNeed = capex - loan;
      const f = funding(s, cashNeed), base = this.calc(opt, 360), down = this.calc(opt, 200);
      return { opt, value: base, feasible: f.ok, robust: down >= -15000, fund: f, rows: [['Weekly capacity', `${cap}${out ? ` + ${out} outsourced` : ''} crates`], ['Upfront', capex ? `${fmt(capex)}${loan ? ` (${fmt(loan)} vendor loan)` : ''}` : 'None'], ['Paid from', cashNeed ? `${fmt(f.fromCash)} cash${f.draw ? ` + ${fmt(f.draw)} from the line` : ''}` : '—', !f.ok], ['NPV over three years at 10%', fmt(base)], ['NPV if demand falls back to 200', fmt(down), down < -15000]] };
    },
    apply(s, opt, p) {
      const co = s.co, [cap, out, sav, shiftY, capex] = this.plans[opt];
      if (capex) {
        if (opt === 'automate') addLoan(s, 'c4-loan', 'Equipment loan', 66000, 0.09, 'Vendor loan for the automated line');
        spend(s, 'tx-c4-capex', capex, opt === 'automate' ? 'Automated line installed' : 'Second-shift setup', [{ a: 'ppe', dr: C(capex) }]);
        co.depQ += capex / 12;
      }
      Object.assign(co, { cap, outCap: out, saving: sav, shiftQ: shiftY / 4, demand: 360 });
      void p;
    },
  },
  5: {
    who: 'elena', title: 'Rent by the trip',
    brief: 'Customers want to rent crates by the trip: $8 a trip, $2.50 of service cost, up to 24 trips a crate a year. Rental comps imply an 11% WACC; our company-wide hurdle is 9%. Five-year horizon.',
    rubric: 'Up to 50 for NPV at the 11% rental rate relative to the best option, 30 if we can fund it and keep $20,000, 20 if NPV stays positive when utilization falls from 65% to 40%.',
    options: { keep: 'Keep selling crates only', pilot: 'Regional pilot: 400 rental crates', full: 'Full launch: 2,000 crates, $45,000 setup' },
    plans: { keep: null, pilot: { crates: 400, fixed: 12000, setup: 0, repl: 1200, nwc: 2000 }, full: { crates: 2000, fixed: 70000, setup: 45000, repl: 6000, nwc: 10000 } },
    calc(p, u, r) {
      const capex = p.crates * 30 + p.setup, dep = capex / 5, ebit = p.crates * 24 * u * 5.5 - p.fixed - dep, f = ebit * (1 - TAX) + dep - p.repl;
      return { capex, out: capex + p.nwc, npv: npv(r, [-(capex + p.nwc), f, f, f, f, f + p.nwc]), be: (p.fixed + dep) / (p.crates * 24 * 5.5) };
    },
    preview(s, opt) {
      const p = this.plans[opt];
      if (!p) return { opt, value: 0, feasible: true, robust: true, rows: [['Outlay', 'None'], ['NPV', '$0']] };
      const b = this.calc(p, 0.65, 0.11), d = this.calc(p, 0.40, 0.11), h = this.calc(p, 0.65, 0.09), f = funding(s, b.out);
      return { opt, value: b.npv, feasible: f.ok, robust: d.npv >= 0, rows: [['Outlay (crates, setup, working capital)', fmt(b.out)], ['Paid from', `${fmt(f.fromCash)} cash${f.draw ? ` + ${fmt(f.draw)} from the line` : ''}`, !f.ok], ['NPV at 11% (rental risk)', fmt(b.npv)], ['NPV at the 9% blanket hurdle', fmt(h.npv)], ['NPV at 40% utilization', fmt(d.npv), d.npv < 0], ['Break-even utilization', `${(b.be * 100).toFixed(1)}%`]] };
    },
    apply(s, opt) {
      const p = this.plans[opt]; if (!p) return;
      const capex = p.crates * 30 + p.setup;
      spend(s, 'tx-c5-fleet', capex + p.nwc, `Rental fleet of ${p.crates} crates`, [{ a: 'ppe', dr: C(capex) }, { a: 'ar', dr: C(p.nwc) }]);
      Object.assign(s.co, { fleet: p.crates, fleetFixedQ: (p.fixed + p.repl) / 4, depQ: s.co.depQ + capex / 20 });
    },
  },
  6: {
    who: 'priya', title: 'Rescue the bad quarter',
    brief: 'A defective batch costs $12,000 to replace, and our largest customer payment, about 30% of a quarter’s sales, slips 28 days while some of the period’s bills fall due first. Cash must stay above $20,000 through the next eight weeks.',
    rubric: 'Up to 50 for the lowest cost to shareholders relative to the costliest remedy, 30 if the remedy covers the gap, 20 if it still covers it when another 10% of a quarter’s sales pays late, without breaking a loan covenant.',
    options: { ride: 'Ride it out on our cash reserve', draw: 'Draw on the bank line', supplier: 'Ask Cedar Kits for 21 more days on our bills (2% surcharge)', mix: 'Supplier extension first, then the bank line for the rest', sale: 'Sell a quarter of our equipment and fleet at 70% of book value', bridge: 'Bridge equity from Northside Ventures at 25% below fair value' },
    shared(s) { const g = this.gap(s); return [['Lowest cash before any remedy', `${fmt(g.trough)} (late payment ${fmt(g.R)}, replacement $12,000, bills due first ${fmt(g.bills)})`, g.trough < FLOOR], ['Gap to $20,000', fmt(g.need), g.need > 0], ['Gap if another 10% of sales pays late', fmt(g.stress), g.stress > 0]]; },
    gap(s) {
      const q = quarter(s.co), R = 0.3 * q.sales, bills = 0.15 * (q.direct + q.opex), trough = cashOf(s) - R - 12000 - bills;
      return { q, R, bills, trough, need: Math.max(0, FLOOR - trough), stress: Math.max(0, FLOOR - trough + 0.1 * q.sales) };
    },
    preview(s, opt) {
      const g = this.gap(s), co = s.co, q = g.q, ppe = d$(s.bal.ppe);
      const head = [];
      if (opt === 'ride') return { opt, cost: 0, feasible: g.need === 0, robust: g.stress === 0, rows: [['Cash after the dip', fmt(g.trough), g.trough < FLOOR], ['Cost', '$0']] };
      if (opt === 'draw') {
        const cap = undrawn(co), amt = Math.min(cap, Math.max(g.need, 1000)), iq = q.interest + amt * 0.08 / 4, cov = iq ? (q.ebit - 12000) / iq : Infinity;
        const has = co.loans.some(l => l.id === 'line');
        return { opt, cost: amt * 0.08 * 28 / 365, amt, feasible: has && cap >= g.need, robust: has && cap >= g.stress && cov >= 2, rows: [...head, ['Undrawn line', has ? fmt(cap) : 'No line signed', !has || cap < g.need], ['Interest for four weeks', fmt(amt * 0.08 * 28 / 365)], ['Interest cover after the shock', has ? `${cov.toFixed(1)}× (minimum 2.0×)` : '—', has && cov < 2]] };
      }
      if (opt === 'mix') {
        const sup = Math.min(co.demand, co.cap) * 3 * KIT, has = co.loans.some(l => l.id === 'line'), un = undrawn(co);
        const amt = Math.max(0, g.need - sup), iq = q.interest + amt * 0.08 / 4, cov = iq ? (q.ebit - 12000) / iq : Infinity, cost = 0.02 * sup + amt * 0.08 * 28 / 365;
        return { opt, cost, amt, sup, feasible: has && sup + un >= g.need, robust: has && sup + un >= g.stress && cov >= 2, rows: [...head, ['Supplier extension + undrawn line', has ? `${fmt(sup)} + ${fmt(un)}` : 'No line signed', !has || sup + un < g.need], ['Surcharge and four weeks of interest', fmt(cost)], ['Interest cover after the shock', has ? `${cov.toFixed(1)}× (minimum 2.0×)` : '—', has && cov < 2]] };
      }
      if (opt === 'supplier') {
        const cap = Math.min(co.demand, co.cap) * 3 * KIT;
        return { opt, cost: 0.02 * cap, feasible: cap >= g.need, robust: cap >= g.stress, rows: [...head, ['Bills we can push back', fmt(cap), cap < g.need], ['Surcharge (≈ 35% a year)', fmt(0.02 * cap)]] };
      }
      if (opt === 'sale') {
        const sold = 0.25 * ppe, cash = 0.7 * sold;
        return { opt, cost: 0.7 * sold, feasible: sold > 0 && cash >= g.need, robust: sold > 0 && cash >= g.stress, rows: [...head, ['Cash raised', fmt(cash), cash < g.need], ['Value given up (30% discount + lost earnings)', fmt(0.7 * sold)]] };
      }
      const amt = Math.max(30000, Math.ceil((g.stress + 10000) / 5000) * 5000), fv = fairPrice(s), px = 0.75 * fv, sh = Math.round(amt / px);
      const p1 = s.holders[0].shares / (totalShares(s) + sh);
      return { opt, cost: amt / 3, amt, px, sh, feasible: true, robust: true, rows: [...head, ['Raise', `${fmt(amt)} at $${px.toFixed(2)} a share (fair value $${fv.toFixed(2)})`], ['Value transferred to the new money', fmt(amt / 3)], ['Your ownership after', `${(p1 * 100).toFixed(1)}%`]] };
    },
    apply(s, opt, p) {
      const co = s.co;
      post(s, { id: 'tx-c6-replace', day: s.day, memo: 'Replacement crates for the defective batch', lines: [{ a: 'opex', dr: C(12000) }, { a: 'cash', cr: C(12000) }] });
      if (opt === 'draw') { drawLine(s, 'tx-c6-draw', p.amt, 'Draw on the bank line to bridge the late payment'); post(s, { id: 'tx-c6-int', day: s.day, memo: 'Interest on the bridging draw', lines: [{ a: 'interest', dr: C(p.cost) }, { a: 'cash', cr: C(p.cost) }] }); }
      if (opt === 'mix') {
        post(s, { id: 'tx-c6-sur', day: s.day, memo: 'Supplier extension surcharge', lines: [{ a: 'fees', dr: C(0.02 * p.sup) }, { a: 'cash', cr: C(0.02 * p.sup) }] });
        if (p.amt > 0) { drawLine(s, 'tx-c6-draw', p.amt, 'Draw on the bank line for the rest of the gap'); post(s, { id: 'tx-c6-int', day: s.day, memo: 'Interest on the bridging draw', lines: [{ a: 'interest', dr: C(p.amt * 0.08 * 28 / 365) }, { a: 'cash', cr: C(p.amt * 0.08 * 28 / 365) }] }); }
      }
      if (opt === 'supplier') post(s, { id: 'tx-c6-sur', day: s.day, memo: 'Supplier extension surcharge', lines: [{ a: 'fees', dr: C(p.cost) }, { a: 'cash', cr: C(p.cost) }] });
      if (opt === 'sale') {
        const sold = C(0.25 * d$(s.bal.ppe)), cash = Math.round(sold * 0.7);
        post(s, { id: 'tx-c6-sale', day: s.day, memo: 'Sold a quarter of the equipment and fleet', lines: [{ a: 'cash', dr: cash }, { a: 'fees', dr: sold - cash }, { a: 'ppe', cr: sold }] });
        co.depQ *= 0.75; co.fleet = Math.round(co.fleet * 0.75); co.fleetFixedQ *= 0.75; co.cap = 200 + Math.round((co.cap - 200) * 0.75);
      }
      if (opt === 'bridge') issueShares(s, 'tx-c6-bridge', 'Northside Ventures', p.sh, p.amt, `Bridge equity: ${p.sh.toLocaleString('en-US')} shares at $${p.px.toFixed(2)}`);
      const q = quarter(co), line = co.loans.find(l => l.id === 'line');
      if (line && q.interest > 0 && (q.ebit - 12000) / q.interest < 2) { co.frozen = true; co.breach = true; }
    },
  },
  7: {
    who: 'jordan', title: 'What to do with the cash',
    brief: 'The board wants a decision on spare cash. Options: keep it, pay a $25,000 dividend, buy back $25,000 of shares at the quoted price (15% above our fair value), or build an $80,000 factory extension.',
    rubric: 'Up to 50 for value to shareholders relative to the best option, 30 if cash stays above $20,000, 20 if cash plus the undrawn line could still absorb a repeat of the bad quarter (≥ $50,000).',
    options: { retain: 'Keep the cash as a reserve', dividend: 'Pay a $25,000 ordinary dividend', buyback: 'Buy back $25,000 of shares at the quoted price', factory: 'Build the $80,000 factory extension' },
    preview(s, opt) {
      const fv = fairPrice(s), cash = cashOf(s), un = undrawn(s.co);
      if (opt === 'factory') {
        const f = funding(s, 80000), v = -80000 + 22600 * annuityPV(1, 0.10, 7), left = cash - f.fromCash + un - f.draw;
        return { opt, value: v, feasible: f.ok, robust: left >= 50000, rows: [['Outlay', '$80,000'], ['Paid from', `${fmt(f.fromCash)} cash${f.draw ? ` + ${fmt(f.draw)} from the line` : ''}`, !f.ok], ['NPV at 10% (FCF $22,600 a year for 7 years)', fmt(v)], ['Cash plus undrawn line after', fmt(left), left < 50000]] };
      }
      if (opt === 'retain') return { opt, value: 0, feasible: true, robust: cash + un >= 50000, rows: [['Cash kept', fmt(cash)], ['Value change', '$0'], ['Cash plus undrawn line', fmt(cash + un), cash + un < 50000]] };
      const after = cash - 25000, left = after + un;
      if (opt === 'dividend') {
        const per = 25000 / totalShares(s);
        return { opt, value: 0, feasible: after >= FLOOR, robust: left >= 50000, rows: [['Per share', `$${per.toFixed(3)}`], ['To you', fmt(per * s.holders[0].shares)], ['Value change', '$0: cash moves from the company to owners'], ['Cash after', fmt(after), after < FLOOR], ['Cash plus undrawn line', fmt(left), left < 50000]] };
      }
      const px = 1.15 * fv, sh = Math.round(25000 / px), v = -25000 * 0.15 / 1.15, p1 = s.holders[0].shares / (totalShares(s) - sh);
      return { opt, value: v, px, sh, feasible: after >= FLOOR, robust: left >= 50000, rows: [['Price', `$${px.toFixed(2)} (fair value $${fv.toFixed(2)})`], ['Shares retired', `${sh.toLocaleString('en-US')}, tendered by Dana`], ['Value to remaining holders', fmt(v)], ['Your ownership after', `${(p1 * 100).toFixed(1)}%`], ['Cash after', fmt(after), after < FLOOR]] };
    },
    apply(s, opt, p) {
      if (opt === 'dividend') {
        post(s, { id: 'tx-c7-div', day: s.day, memo: 'Ordinary dividend of $25,000', lines: [{ a: 'divs', dr: C(25000) }, { a: 'cash', cr: C(25000) }] });
        s.co.youDivs += 25000 * yourPct(s);
      }
      if (opt === 'buyback') {
        post(s, { id: 'tx-c7-bb', day: s.day, memo: `Bought back ${p.sh.toLocaleString('en-US')} shares from Dana at $${p.px.toFixed(2)}`, lines: [{ a: 'treasury', dr: C(25000) }, { a: 'cash', cr: C(25000) }] });
        s.holders[1].shares -= p.sh;
      }
      if (opt === 'factory') { spend(s, 'tx-c7-factory', 80000, 'Factory extension', [{ a: 'ppe', dr: C(80000) }]); s.co.depQ += 80000 / 28; s.co.factoryQ = (22600 - 80000 / 7 * TAX) / (1 - TAX) / 4; }
    },
  },
  8: {
    who: 'elena', title: 'Buy the missing piece',
    brief: 'A wash-and-repair network is for sale at $350,000. Standalone it is worth $377,778 (FCF $34,000 growing 2% at 11%). Together we save $13,000 a year after tax for five years, with $28,000 of integration. Sam offers a $100,000 acquisition loan at 8%, repaid in two years.',
    rubric: 'Up to 50 for value to us (APV) relative to the best option, 30 if we can fund it and keep $20,000, 20 if value stays positive when synergies are 40% lower and the target stops growing.',
    options: { accept: 'Accept the $350,000 ask', counter: 'Counter at $330,000 (the seller’s broker says they will take it)', partner: 'Service partnership instead: share 40% of the synergies, no purchase', walk: 'Walk away' },
    vals(price, synF, g) { const sa = 34000 / (0.11 - g), syn = synF * 13000 * annuityPV(1, 0.11, 5); return sa + syn - 28000 - price + 2709.19; },
    preview(s, opt) {
      if (opt === 'walk') return { opt, value: 0, feasible: true, robust: true, rows: [['Outlay', 'None'], ['Value', '$0']] };
      if (opt === 'partner') { const v = 0.4 * 13000 * annuityPV(1, 0.11, 5); return { opt, value: v, feasible: true, robust: 0.6 * v >= 0, rows: [['Outlay', 'None'], ['PV of our share of synergies', fmt(v)], ['If synergies are 40% lower', fmt(0.6 * v)]] }; }
      const price = opt === 'accept' ? 350000 : 330000, v = this.vals(price, 1, 0.02), d = this.vals(price, 0.6, 0), f = funding(s, price + 28000 - 100000);
      return { opt, value: v, feasible: f.ok, robust: d >= 0, price, rows: [['Price + integration', fmt(price + 28000)], ['Paid from', `$100,000 loan + ${fmt(f.fromCash)} cash${f.draw ? ` + ${fmt(f.draw)} from the line` : ''}`, !f.ok], ['APV: standalone + synergies − integration − price + loan shields ($2,709)', fmt(v)], ['Downside value', fmt(d), d < 0]] };
    },
    apply(s, opt, p) {
      if (opt === 'partner') { s.co.acqQ += 0.4 * 13000 / (1 - TAX) / 4; s.co.partner = true; return; }
      if (opt !== 'accept' && opt !== 'counter') return;
      addLoan(s, 'c8-loan', 'Acquisition loan', 100000, 0.08, 'Acquisition loan from Sam’s bank');
      spend(s, 'tx-c8-buy', p.price + 28000, 'Bought the wash-and-repair network, with integration', [{ a: 'acq', dr: C(p.price) }, { a: 'opex', dr: C(28000) }]);
      s.co.acqQ += (34000 / (1 - TAX) + 13000 / (1 - TAX)) / 4; s.co.acquired = true;
    },
  },
  9: {
    who: 'elena', title: 'The national account',
    brief: 'A national chain offers $450,000 a year of rentals on 60-day terms at a 25% contribution margin, with $80,000 of added overhead and $180,000 of fleet and depots. The cost of capital is 10.5%.',
    rubric: 'Up to 50 for value created relative to the best option, 30 if we can fund the capital and keep $20,000, 20 if value stays positive when demand comes in 30% lower.',
    options: { full: 'Full national rollout', pilot: 'Regional pilot: a quarter of the demand and fleet, $10,000 overhead', focus: 'Stay regional' },
    plans: { full: { sales: 450000, fixed: 80000, capex: 180000 }, pilot: { sales: 112500, fixed: 10000, capex: 45000 } },
    calc(p, k) { const nop = (p.sales * k * 0.25 - p.fixed) * (1 - TAX), nwc = p.sales * k * 60 / 365; return { nop, cap: p.capex + nwc, nwc, val: nop / 0.105 - p.capex - nwc, roic: nop / (p.capex + nwc) }; },
    preview(s, opt) {
      const p = this.plans[opt];
      if (!p) return { opt, value: 0, feasible: true, robust: true, rows: [['Capital', 'None'], ['Value created', '$0']] };
      const b = this.calc(p, 1), d = this.calc(p, 0.7), f = funding(s, b.cap);
      return { opt, value: b.val, feasible: f.ok, robust: d.val >= 0, rows: [['Capital (fleet + receivables)', fmt(b.cap)], ['Paid from', `${fmt(f.fromCash)} cash${f.draw ? ` + ${fmt(f.draw)} from the line` : ''}`, !f.ok], ['ROIC vs 10.5% cost of capital', `${(b.roic * 100).toFixed(1)}%`, b.roic < 0.105], ['Value created', fmt(b.val), b.val < 0], ['Value if demand is 30% lower', fmt(d.val), d.val < 0]] };
    },
    apply(s, opt) {
      const p = this.plans[opt]; if (!p) return;
      const b = this.calc(p, 1);
      spend(s, 'tx-c9-roll', b.cap, opt === 'full' ? 'National rollout: fleet, depots and receivables' : 'Regional pilot: fleet, depot and receivables', [{ a: 'ppe', dr: C(p.capex) }, { a: 'ar', dr: C(b.nwc) }]);
      s.co.regionSalesQ = p.sales / 4; s.co.regionQ = (p.sales * 0.25 - p.fixed) / 4;
    },
  },
  10: {
    who: 'jordan', title: 'The millionaire decision',
    brief: 'A buyer offers 6.0× our trailing EBITDA for the whole company, less 2% in fees, if trailing earnings are positive. Or we keep going. Our own DCF uses a 12% WACC and 2.5% growth, with reinvestment of growth ÷ 12% return on new capital.',
    rubric: 'Up to 50 for your base-case wealth relative to the better path, 30 if the path is available, 20 if your wealth holds up in the downside (13% WACC, 1% growth) at least as well as the certain sale.',
    options: { sell: 'Sell the whole company to the buyer', hold: 'Keep running Relay Crate' },
    ttm(s) { const q = s.co.quarters.slice(-4), k = 4 / Math.max(1, q.length); return { ebitda: k * q.reduce((a, x) => a + x.ebitda, 0), dep: k * q.reduce((a, x) => a + x.dep, 0), ni: k * q.reduce((a, x) => a + x.ni, 0) }; },
    dcf(s, r, g) { const t = this.ttm(s), nop = (t.ebitda - t.dep) * (1 - TAX), f1 = nop * (1 + g) * (1 - g / 0.12); return f1 / (r - g); },
    wealth(s, ev, fees = 0) { const eq = ev - fees - debtOf(s.co) + cashOf(s); return { eq, you: yourPct(s) * eq + s.co.youDivs }; },
    preview(s, opt) {
      const t = this.ttm(s);
      if (opt === 'sell') {
        const ev = 6 * t.ebitda, fees = 0.02 * ev, w = this.wealth(s, ev, fees), elig = t.ni > 0 && !s.unpaid.length;
        return { opt, value: w.you, feasible: elig, robust: true, ev, fees, eq: w.eq, rows: [['Trailing EBITDA', fmt(t.ebitda)], ['Offer (6.0×) less 2% fees', `${fmt(ev)} − ${fmt(fees)}`], ['Less debt, plus cash', `−${fmt(debtOf(s.co))} + ${fmt(cashOf(s))}`], ['Equity proceeds', fmt(w.eq)], ['Your share plus dividends received', fmt(w.you)], ['Eligible (positive trailing earnings)', elig ? 'Yes' : 'No', !elig]] };
      }
      const b = this.wealth(s, this.dcf(s, 0.12, 0.025)), u = this.wealth(s, this.dcf(s, 0.11, 0.03)), d = this.wealth(s, this.dcf(s, 0.13, 0.01));
      const sell = this.preview(s, 'sell');
      return { opt, value: b.you, feasible: true, robust: d.you >= sell.value, ev: this.dcf(s, 0.12, 0.025), eq: b.eq, rows: [['DCF enterprise value (base)', fmt(this.dcf(s, 0.12, 0.025))], ['Your stake: downside / base / upside', `${fmt(d.you)} / ${fmt(b.you)} / ${fmt(u.you)}`, d.you < sell.value], ['Cash in hand', 'None: value stays at risk in the business']] };
    },
    apply(s, opt, p) { s.co.exit = { sold: opt === 'sell', ev: r0(p.ev), eq: r0(p.eq), you: r0(p.value), millionaire: p.value >= 1e6 }; },
  },
};

/** Previews for every option of a chapter, with the published 50/30/20 score. */
export function decisionBoard(s, n) {
  const D = DECISIONS[n], ps = Object.keys(D.options).map(o => ({ ...D.preview(s, o), label: D.options[o] }));
  if (n === 6) {
    const max = Math.max(...ps.map(p => p.cost));
    for (const p of ps) p.objective = max > 0 ? 50 * (1 - p.cost / max) : 50;
  } else if (n === 7) {
    const vs = ps.map(p => p.value), lo = Math.min(...vs), hi = Math.max(...vs);
    for (const p of ps) p.objective = hi > lo ? 50 * (p.value - lo) / (hi - lo) : 50;
  } else {
    const best = Math.max(0, ...ps.filter(p => p.feasible).map(p => p.value), ...ps.map(p => p.value));
    for (const p of ps) p.objective = best > 0 ? 50 * Math.max(0, p.value) / best : 50;
  }
  if (D.shared) ps.shared = D.shared(s);
  for (const p of ps) {
    p.feasibility = p.feasible ? 30 : 0; p.robustness = p.robust ? 20 : 0;
    p.objective = Math.round(p.objective * 10) / 10; p.total = Math.round((p.objective + p.feasibility + p.robustness) * 10) / 10;
  }
  return ps;
}

/** Concept checks: a choice question, and a fresh numeric question after a wrong answer. */
export const CHECKS = {
  3: { who: 'priya', q: 'If Northside Ventures puts in $120,000, where does that money go?', options: ['Into the company’s bank account, in exchange for new shares', 'To you and Dana, for some of your shares', 'It is a loan the company must repay'], answer: 0, good: 'Right. A primary issue brings cash into the firm and dilutes every existing holder.', bad: 'New shares issued by the company bring cash into the company. Selling your own shares would put cash in your pocket instead.', fresh: { q: 'You held 50% and a round sells 20% of the company. Your stake after, in %?', answer: 40, unit: '%' } },
  4: { who: 'mateo', q: 'Why rank the shift and the automated line by NPV rather than by IRR?', options: ['They are mutually exclusive and differ in scale; NPV measures the dollars each adds', 'IRR ignores the time value of money', 'NPV is always the larger number'], answer: 0, good: 'Exactly. A small project can have a huge IRR and still add fewer dollars.', bad: 'IRR does use time value. The issue is scale: for exclusive choices, the dollars added decide.', fresh: { q: 'A: −20,000 now, +28,000 in a year. IRR in %?', answer: 40, unit: '%' } },
  5: { who: 'priya', q: 'What goes wrong if we judge rental projects at the 9% blanket hurdle instead of 11%?', options: ['We overvalue riskier projects and can accept some that destroy value', 'We reject every rental project', 'Nothing: one rate fits every project'], answer: 0, good: 'Yes. The rate must match the project’s systematic risk.', bad: 'A lower rate makes every risky project look better than it is.', fresh: { q: 'Asset beta 0.9, target D/V 25%, zero debt beta. Equity beta?', answer: 1.2, unit: 'beta' } },
  6: { who: 'sam', q: 'Which remedies fix the timing gap without giving away much value?', options: ['A line draw or a supplier extension', 'An asset sale or bridge equity', 'All four cost the same'], answer: 0, good: 'Right. The asset sale and the cheap bridge shift value away from shareholders; the others mostly move timing.', bad: 'Selling assets at a discount or shares below fair value hands value to someone else. Borrowing for four weeks mostly moves timing.', fresh: { q: 'A 2% surcharge for 21 extra days. Approximate annual rate in %?', answer: 34.76, unit: '%' } },
  7: { who: 'jordan', q: 'The buyback raises earnings per share. Does that prove it created value?', options: ['No: EPS can rise while we overpay for the shares', 'Yes: higher EPS always means a higher share price', 'Only if the dividend is cut too'], answer: 0, good: 'Correct. Paying 15% above fair value transfers value to the sellers whatever happens to EPS.', bad: 'EPS is an accounting ratio. Value depends on the price paid against what the shares are worth.', fresh: { q: '25,000 of 100,000 shares are retired; net income stays 60,000. New EPS in $?', answer: 0.8, unit: 'ps' } },
  8: { who: 'sam', q: 'We valued the target at a WACC that uses the after-tax cost of debt. Should we add the loan’s tax shields on top?', options: ['No: the WACC already counts them, so adding them double counts', 'Yes: always add them', 'Only the first year’s shield'], answer: 0, good: 'Right. Use APV or WACC, not both for the same shield.', bad: 'The after-tax cost of debt inside WACC is where the shield already lives.', fresh: { q: 'Debt of $100,000 at 8% with a 25% tax rate. First-year shield in $?', answer: 2000, unit: '$' } },
  9: { who: 'priya', q: 'The full rollout adds $450,000 of sales. Why can it still lower value?', options: ['Its return on new capital is below the cost of capital', 'Sales growth always lowers value', 'Depreciation makes the numbers negative'], answer: 0, good: 'Yes. Growth at a return below 10.5% destroys value however big the sales line.', bad: 'Compare the return on the new capital with what that capital costs.', fresh: { q: 'NOPAT 24,375 on invested capital 253,973. ROIC in %?', answer: 9.6, unit: '%' } },
  10: { who: 'jordan', q: 'Enterprise value, equity value and your proceeds: why are they different numbers?', options: ['Debt and fees come out of EV, cash is added, and you receive only your share of the equity', 'They are the same thing', 'Equity value is always larger than EV'], answer: 0, good: 'Exactly. That bridge is half of every valuation question on the final.', bad: 'Walk the bridge: EV − fees − debt + cash = equity, then multiply by your ownership.', fresh: { q: 'EV $3,000,000, cash $250,000, debt $500,000. A 40% stake is worth how many $?', answer: 1100000, unit: '$' } },
};
