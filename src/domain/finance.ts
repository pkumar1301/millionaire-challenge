// Course formulas used across chapters. Pure functions, decimals for rates.
// Each one is pinned by a canonical fixture in tests/finance.test.ts (spec §6).

/** Cash conversion cycle in days = inventory days + receivable days − payable days. */
export const cashConversionCycle = (invDays: number, arDays: number, apDays: number) =>
  invDays + arDays - apDays;

/**
 * Funding need against a named cash floor.
 * flows are applied in order to the opening balance.
 * peakNeed: largest gap below the floor at any point, before financing.
 * endShortfall: gap below the floor after the last flow.
 */
export function fundingNeed(opening: number, flows: number[], floor: number) {
  let bal = opening, peakNeed = Math.max(0, floor - bal);
  for (const f of flows) { bal += f; peakNeed = Math.max(peakNeed, floor - bal); }
  return { peakNeed, endShortfall: Math.max(0, floor - bal), endBalance: bal };
}

/** Priced equity round. */
export function dilution(preMoney: number, invest: number, existingShares: number) {
  const price = preMoney / existingShares;
  const newShares = Math.round(invest / price);
  const total = existingShares + newShares;
  return { price, newShares, postMoney: preMoney + invest, investorPct: newShares / total,
    holderPctAfter: (heldShares: number) => heldShares / total };
}

/** NPV with time-zero flow undiscounted. flows[t] occurs at end of period t. */
export const npv = (rate: number, flows: number[]) =>
  flows.reduce((s, f, t) => s + f / (1 + rate) ** t, 0);

export const signChanges = (flows: number[]) => {
  let n = 0, prev = 0;
  for (const f of flows) { if (f === 0) continue; if (prev && Math.sign(f) !== Math.sign(prev)) n++; prev = f; }
  return n;
};

/** IRR by bisection. Returns null when no sign change in [lo, hi]. Flag ambiguity via signChanges(). */
export function irr(flows: number[], lo = -0.99, hi = 10): number | null {
  let fLo = npv(lo, flows), fHi = npv(hi, flows);
  if (Math.sign(fLo) === Math.sign(fHi)) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2, fm = npv(mid, flows);
    if (Math.abs(fm) < 1e-9) return mid;
    if (Math.sign(fm) === Math.sign(fLo)) { lo = mid; fLo = fm; } else { hi = mid; fHi = fm; }
  }
  return (lo + hi) / 2;
}

/** Simple (undiscounted) payback in periods, interpolated; null if never paid back. */
export function payback(flows: number[]): number | null {
  let cum = 0;
  for (let t = 0; t < flows.length; t++) {
    const prev = cum; cum += flows[t];
    if (t > 0 && prev < 0 && cum >= 0) return t - 1 + -prev / flows[t];
  }
  return null;
}

/** CAPM: rE = rf + βE × ERP. */
export const capm = (rf: number, beta: number, erp: number) => rf + beta * erp;

/** WACC with market weights and after-tax cost of debt. Weights are E/V and D/V. */
export const wacc = (wE: number, rE: number, wD: number, rD: number, tax: number) =>
  wE * rE + wD * rD * (1 - tax);

/**
 * Unlever an equity beta assuming debt beta = 0.
 * tax = 0 reproduces the course's simplified βA = E/V × βE.
 */
export const unleverBeta = (betaE: number, debtToEquity: number, tax = 0) =>
  betaE / (1 + (1 - tax) * debtToEquity);
export const releverBeta = (betaA: number, debtToEquity: number, tax = 0) =>
  betaA * (1 + (1 - tax) * debtToEquity);

/**
 * APV interest tax shields for a scheduled debt balance.
 * openingDebt[t] is debt at the start of year t+1; shield = opening debt × rate × tax.
 */
export function taxShields(openingDebt: number[], rate: number, tax: number, discount: number) {
  const shields = openingDebt.map(d => d * rate * tax);
  const pv = shields.reduce((s, x, i) => s + x / (1 + discount) ** (i + 1), 0);
  return { shields, pv };
}

/** Growing-perpetuity terminal value at year N from FCFF(N+1). Requires r > g. */
export function terminalValue(fcfNext: number, r: number, g: number) {
  if (!(r > g)) throw new RangeError('Terminal value needs r > g');
  return fcfNext / (r - g);
}

/** Enterprise value → equity value. */
export const equityBridge = (ev: number, excessCash: number, nonOperating: number, debtAndSenior: number, fees = 0) =>
  ev + excessCash + nonOperating - debtAndSenior - fees;

/** EVA for a period = NOPAT − WACC × beginning invested capital. */
export const eva = (nopat: number, waccRate: number, beginCapital: number) => nopat - waccRate * beginCapital;

/** Sustainable growth = ROE × (1 − payout). State which equity base produced ROE. */
export const sustainableGrowth = (roe: number, payoutRatio: number) => roe * (1 - payoutRatio);
