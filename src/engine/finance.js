// Course formulas used across chapters. Pure functions; rates are decimals.
// Pinned by canonical fixtures in tests/finance.test.ts (design-spec §6 and §11, board-vote.md).

/** Cash conversion cycle in days = inventory days + receivable days − payable days. */
export const cashConversionCycle = (invDays, arDays, apDays) => invDays + arDays - apDays;

/** Days ratios on a 365-day year, using the stated balance and flow. */
export const daysOf = (balance, annualFlow) => (365 * balance) / annualFlow;

/**
 * Funding need against a named cash floor. Flows apply in order to the opening balance.
 * peakNeed: largest gap below the floor at any point before financing.
 * endShortfall: gap below the floor after the last flow.
 */
export function fundingNeed(opening, flows, floor) {
  let bal = opening, peakNeed = Math.max(0, floor - bal), trough = bal;
  for (const f of flows) { bal += f; trough = Math.min(trough, bal); peakNeed = Math.max(peakNeed, floor - bal); }
  return { peakNeed, endShortfall: Math.max(0, floor - bal), endBalance: bal, trough };
}

/** Balance-sheet funding plug: assets − (sources before the new loan). */
export const fundingPlug = (assets, sourcesBeforeLoan) =>
  assets.reduce((a, b) => a + b, 0) - sourcesBeforeLoan.reduce((a, b) => a + b, 0);

/** Priced equity round. */
export function dilution(preMoney, invest, existingShares) {
  const price = preMoney / existingShares;
  const newShares = Math.round(invest / price);
  const total = existingShares + newShares;
  return { price, newShares, postMoney: preMoney + invest, investorPct: newShares / total,
    holderPctAfter: held => held / total };
}

/** NPV with the time-zero flow undiscounted; flows[t] at the end of period t. */
export const npv = (rate, flows) => flows.reduce((s, f, t) => s + f / (1 + rate) ** t, 0);

export function signChanges(flows) {
  let n = 0, prev = 0;
  for (const f of flows) { if (f === 0) continue; if (prev && Math.sign(f) !== Math.sign(prev)) n++; prev = f; }
  return n;
}

/** IRR by bisection; null without a sign change in [lo, hi]. Check signChanges() for ambiguity. */
export function irr(flows, lo = -0.99, hi = 10) {
  let fLo = npv(lo, flows); const fHi = npv(hi, flows);
  if (Math.sign(fLo) === Math.sign(fHi)) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2, fm = npv(mid, flows);
    if (Math.abs(fm) < 1e-9) return mid;
    if (Math.sign(fm) === Math.sign(fLo)) { lo = mid; fLo = fm; } else { hi = mid; }
  }
  return (lo + hi) / 2;
}

/** Simple payback in periods, interpolated; null if never paid back. */
export function payback(flows) {
  let cum = 0;
  for (let t = 0; t < flows.length; t++) {
    const prev = cum; cum += flows[t];
    if (t > 0 && prev < 0 && cum >= 0) return t - 1 + -prev / flows[t];
  }
  return null;
}

/** CAPM: rE = rf + βE × ERP. */
export const capm = (rf, beta, erp) => rf + beta * erp;

/** WACC with market weights and after-tax cost of debt. */
export const wacc = (wE, rE, wD, rD, tax) => wE * rE + wD * rD * (1 - tax);

/**
 * Course convention (design-spec §11): market-value-weighted betas.
 * Unlever: βA = (D/V)·βD + (E/V)·βE.
 */
export const assetBeta = (betaE, dv, betaD = 0) => dv * betaD + (1 - dv) * betaE;

/** Relever at target D/V: βE = βA + (βA − βD)·D/E. */
export const leveredBeta = (betaA, dvTarget, betaD = 0) => betaA + (betaA - betaD) * (dvTarget / (1 - dvTarget));

/** Market D/V from book debt and price × shares. */
export const marketDV = (debt, shares, price) => debt / (debt + shares * price);

/** Legacy helpers kept for earlier fixtures: unlever/relever with D/E and zero debt beta. */
export const unleverBeta = (betaE, debtToEquity, tax = 0) => betaE / (1 + (1 - tax) * debtToEquity);
export const releverBeta = (betaA, debtToEquity, tax = 0) => betaA * (1 + (1 - tax) * debtToEquity);

/** Unlevered FCF = EBIT(1 − t) + D − capex − ΔNWC (+ a usable tax credit in its period). */
export const fcf = ({ ebit, tax, dep, capex, dNwc, credit = 0 }) => ebit * (1 - tax) + dep - capex - dNwc + credit;

/** APV interest tax shields on scheduled opening debt balances. */
export function taxShields(openingDebt, rate, tax, discount) {
  const shields = openingDebt.map(d => d * rate * tax);
  const pv = shields.reduce((s, x, i) => s + x / (1 + discount) ** (i + 1), 0);
  return { shields, pv };
}

/** Growing-perpetuity terminal value at year N from FCF(N+1). Requires r > g. */
export function terminalValue(fcfNext, r, g) {
  if (!(r > g)) throw new RangeError('Terminal value needs r > g');
  return fcfNext / (r - g);
}

/** Enterprise value → equity value. */
export const equityBridge = (ev, excessCash, nonOperating, debtAndSenior, fees = 0) =>
  ev + excessCash + nonOperating - debtAndSenior - fees;

/** EVA = NOPAT − WACC × beginning invested capital. */
export const eva = (nopat, waccRate, beginCapital) => nopat - waccRate * beginCapital;

/** Sustainable growth = ROE × retention. State which equity base produced ROE. */
export const sustainableGrowth = (roe, payoutRatio) => roe * (1 - payoutRatio);

/** Present value of a level annuity. */
export const annuityPV = (pmt, r, n) => Array.from({ length: n }, (_, i) => pmt / (1 + r) ** (i + 1)).reduce((a, b) => a + b, 0);
