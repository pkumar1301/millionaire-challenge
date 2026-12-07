// Canonical calculation fixtures: design-spec §6, §11 acceptance fixtures and the Board Vote keys.
import { describe, it, expect } from 'vitest';
import * as F from '../src/domain/finance.ts';

describe('design-spec §6 fixtures', () => {
  it('funding need: $13,000 peak, $1,000 short of the floor at the end', () => {
    const r = F.fundingNeed(20_000, [-28_000, 12_000], 5_000);
    expect(r.peakNeed).toBe(13_000); expect(r.endShortfall).toBe(1_000);
  });
  it('dilution: $120k at $480k pre-money on 100k shares', () => {
    const d = F.dilution(480_000, 120_000, 100_000);
    expect(d.price).toBeCloseTo(4.8, 10); expect(d.newShares).toBe(25_000);
    expect(d.investorPct).toBeCloseTo(0.2, 10); expect(d.holderPctAfter(50_000)).toBeCloseTo(0.4, 10);
  });
  it('NPV vs IRR: B adds more value despite the lower IRR', () => {
    const A = [-20_000, 28_000], B = [-80_000, 102_000];
    expect(F.irr(A)!).toBeCloseTo(0.40, 6); expect(F.irr(B)!).toBeCloseTo(0.275, 6);
    expect(F.npv(0.10, A)).toBeCloseTo(5_454.55, 1); expect(F.npv(0.10, B)).toBeCloseTo(12_727.27, 1);
  });
  it('CAPM and WACC: 11.5% equity cost, 9.85% WACC', () => {
    const rE = F.capm(0.04, 1.25, 0.06);
    expect(rE).toBeCloseTo(0.115, 10); expect(F.wacc(0.7, rE, 0.3, 0.08, 0.25)).toBeCloseTo(0.0985, 10);
  });
  it('APV tax shields on amortizing debt: PV ≈ $2,709.19', () => {
    const r = F.taxShields([100_000, 50_000], 0.08, 0.25, 0.08);
    expect(r.shields).toEqual([2_000, 1_000]); expect(r.pv).toBeCloseTo(2_709.19, 2);
  });
  it('terminal value: $3,531,429 at year 5, $2,192,739 today; rejects r ≤ g', () => {
    const tv = F.terminalValue(240_000 * 1.03, 0.10, 0.03);
    expect(tv).toBeCloseTo(3_531_428.57, 1); expect(tv / 1.1 ** 5).toBeCloseTo(2_192_739, 0);
    expect(() => F.terminalValue(100, 0.03, 0.03)).toThrow();
  });
  it('founder wealth: $2.75M equity, 40% stake = $1.10M', () => {
    const eq = F.equityBridge(3_000_000, 250_000, 0, 500_000);
    expect(eq).toBe(2_750_000); expect(eq * 0.4).toBeCloseTo(1_100_000, 6);
  });
  it('IRR ambiguity and payback', () => {
    expect(F.signChanges([-100, 230, -132])).toBe(2);
    expect(F.payback([-100, 30, 30, 30, 30])).toBeCloseTo(3.333, 3);
  });
});

describe('course beta convention (design-spec §11)', () => {
  it('unlevers with D/V weights and relevers with D/E, including a debt beta', () => {
    expect(F.assetBeta(1.2, 0.25)).toBeCloseTo(0.9, 10);
    expect(F.leveredBeta(0.9, 0.25)).toBeCloseTo(1.2, 10);
    expect(F.assetBeta(1.5, 0.2, 0.2)).toBeCloseTo(0.2 * 0.2 + 0.8 * 1.5, 10);
    const bA = F.assetBeta(1.5, 0.2, 0.2);
    expect(F.leveredBeta(bA, 0.4, 0.2)).toBeCloseTo(bA + (bA - 0.2) * (0.4 / 0.6), 10);
    expect(F.marketDV(50, 15, 10)).toBeCloseTo(0.25, 10);
  });
});

describe('§11 acceptance fixtures', () => {
  it('stage 1 guided pilot', () => {
    const f1 = F.fcf({ ebit: 16, tax: 0.25, dep: 8, capex: 4, dNwc: 2 }), f2 = F.fcf({ ebit: 18, tax: 0.25, dep: 8, capex: 4, dNwc: 1 });
    expect([f1, f2]).toEqual([14, 16.5]);
    const bE = F.leveredBeta(F.assetBeta(1.2, 0.25), 0.25), rE = F.capm(0.04, bE, 0.06), w = F.wacc(0.75, rE, 0.25, 0.06, 0.25);
    expect(rE).toBeCloseTo(0.112, 10); expect(w).toBeCloseTo(0.09525, 10);
    const tv = F.terminalValue(f2 * 1.02, w, 0.02);
    expect(tv).toBeCloseTo(223.65, 2);
    expect(F.npv(w, [-40, f1, f2 + tv])).toBeCloseTo(172.98, 2);
  });
  it('stage 2 independent memo', () => {
    const f1 = F.fcf({ ebit: 20, tax: 0.25, dep: 10, capex: 6, dNwc: 3, credit: 5 }), f2 = F.fcf({ ebit: 26, tax: 0.25, dep: 10, capex: 8, dNwc: 4 });
    expect([f1, f2]).toEqual([21, 17.5]);
    const bA = F.assetBeta(1.5, 0.2), bE = F.leveredBeta(bA, 0.4), rE = F.capm(0.04, bE, 0.05), w = F.wacc(0.6, rE, 0.4, 0.07, 0.25);
    expect(bA).toBeCloseTo(1.2, 10); expect(bE).toBeCloseTo(2.0, 10); expect(rE).toBeCloseTo(0.14, 10); expect(w).toBeCloseTo(0.105, 10);
    expect(F.npv(w, [-102, f1, f2 + 3 * (26 + 10)])).toBeCloseTo(19.79, 2);
  });
  it('stage 3 board transfer', () => {
    const tv = F.terminalValue(45 * 1.02, 0.11, 0.02); expect(tv).toBeCloseTo(510, 6);
    const ev = F.npv(0.11, [0, 42, 45 + tv]); expect(ev).toBeCloseTo(488.29, 2);
    const eq = F.equityBridge(ev, 20, 0, 80); expect(eq).toBeCloseTo(428.29, 2);
    expect(eq * 1000 / 100_000).toBeCloseTo(4.28, 2);
    const syn = F.annuityPV(8, 0.11, 3) - 15; expect(syn).toBeCloseTo(4.55, 2);
    expect(ev + syn).toBeCloseTo(492.84, 2); expect(ev + syn - 450).toBeCloseTo(42.84, 2);
  });
  it('three liquidity decisions', () => {
    const g = F.fundingNeed(16, [-18, -6, 22], 5); expect([g.trough, g.peakNeed, g.peakNeed - 10]).toEqual([-8, 13, 3]);
    const a = F.fundingNeed(22, [-16, 8 - 17, 0, 18], 8); expect([a.trough, a.peakNeed, a.peakNeed - 9]).toEqual([-3, 11, 2]);
    const b = F.fundingNeed(22, [-16, -17, 8, 18], 8); expect([b.trough, b.peakNeed, b.peakNeed - 9]).toEqual([-11, 19, 10]);
    expect(F.fundingPlug([10, 34, 24, 52], [26, 14, 63])).toBe(17);
    expect(F.fundingPlug([10, 34, 17, 52], [26, 14, 63])).toBe(10);
  });
});

describe('Board Vote worked keys (board-vote.md)', () => {
  const form = (o: any) => {
    const plug = F.fundingPlug(o.assets, o.sources);
    const dso = F.daysOf(o.ar, o.sales), dio = F.daysOf(o.inv, o.cogs), dpo = F.daysOf(o.ap, o.cogs);
    const nopat = o.ebit * 0.75, ic = o.nfa + o.nwc;
    const bA = o.peers.map(([b, dv]: number[]) => F.assetBeta(b, dv)), avg = bA.reduce((a: number, b: number) => a + b, 0) / bA.length;
    const bE = F.leveredBeta(avg, o.dv), rE = F.capm(o.rf, bE, o.erp), w = F.wacc(1 - o.dv, rE, o.dv, o.rd, 0.25);
    return { plug, dso, dio, dpo, ccc: F.cashConversionCycle(dio, dso, dpo), nopat, ic, eva: F.eva(nopat, o.coc, ic), bA, bE, rE, w };
  };
  it('Form A', () => {
    const k = form({ assets: [12, 42, 55, 81], sources: [31, 49, 84], ar: 40, inv: 48, ap: 30, sales: 365, cogs: 292, ebit: 24, nfa: 77, nwc: 58, coc: 0.12,
      peers: [[1.2, F.marketDV(50, 15, 10)], [1.5, 0.4]], dv: 0.3, rf: 0.04, erp: 0.06, rd: 0.07 });
    expect(k.plug).toBe(26); expect(30 - k.plug).toBe(4); expect(45 - k.plug - 12).toBe(7);
    expect([k.dso, k.dio, k.dpo, k.ccc]).toEqual([40, 60, 37.5, 62.5]);
    expect([k.nopat, k.ic]).toEqual([18, 135]); expect(k.eva).toBeCloseTo(1.8, 10);
    expect(k.bA[0]).toBeCloseTo(0.9, 10); expect(k.bA[1]).toBeCloseTo(0.9, 10); expect(k.bE).toBeCloseTo(1.285714, 6);
    expect(k.rE).toBeCloseTo(0.11714286, 8); expect(k.w).toBeCloseTo(0.09775, 10);
    const f = [-150, F.fcf({ ebit: 28, tax: .25, dep: 15, capex: 12, dNwc: 4, credit: 6 }), F.fcf({ ebit: 36, tax: .25, dep: 15, capex: 13, dNwc: 3 }), F.fcf({ ebit: 40, tax: .25, dep: 15, capex: 14, dNwc: 2 })];
    expect(f).toEqual([-150, 26, 26, 29]);
    const tv = F.terminalValue(29 * 1.02, k.w, 0.02); expect(tv).toBeCloseTo(380.45, 2); expect(tv / (1 + k.w) ** 3).toBeCloseTo(287.60, 2);
    expect(F.npv(k.w, f) + tv / (1 + k.w) ** 3).toBeCloseTo(204.78, 2);
    expect(F.npv(k.w, f) + 29 / k.w / (1 + k.w) ** 3).toBeCloseTo(141.45, 2);
    expect(F.npv(0.1, f) + F.terminalValue(29 * 1.02, 0.1, 0.02) / 1.1 ** 3).toBeCloseTo(194.71, 2);
    expect(F.npv(0.1, f) + 290 / 1.1 ** 3).toBeCloseTo(134.79, 2);
  });
  it('Form B', () => {
    const k = form({ assets: [16, 31, 44, 99], sources: [36, 50, 88], ar: 30, inv: 40, ap: 34, sales: 365, cogs: 292, ebit: 16, nfa: 94, nwc: 36, coc: 0.11,
      peers: [[1.25, F.marketDV(30, 12, 10)], [1.6, 0.375]], dv: 0.4, rf: 0.04, erp: 0.05, rd: 0.08 });
    expect(k.plug).toBe(16); expect([k.dso, k.dio, k.dpo, k.ccc]).toEqual([30, 50, 42.5, 37.5]);
    expect(k.eva).toBeCloseTo(-2.3, 10); expect(k.bE).toBeCloseTo(1.666667, 6); expect(k.w).toBeCloseTo(0.098, 10);
    const f = [-165, 26.5, 29, 28];
    expect(F.fcf({ ebit: 30, tax: .25, dep: 13, capex: 10, dNwc: 3, credit: 4 })).toBe(26.5);
    expect(F.npv(k.w, f) + 147 / (1 + k.w) ** 3).toBeCloseTo(15.39, 2);
    expect(F.npv(k.w, f) + 122.5 / (1 + k.w) ** 3).toBeCloseTo(-3.12, 2);
    expect(-F.npv(k.w, f) * (1 + k.w) ** 3 / 49).toBeCloseTo(2.58, 2);
  });
  it('Form C', () => {
    const k = form({ assets: [14, 38, 50, 92], sources: [33, 45, 86], ar: 48, inv: 45, ap: 25, sales: 438, cogs: 365, ebit: 20, nfa: 88, nwc: 68, coc: 0.10,
      peers: [[1.4, 0.3], [1.05, F.marketDV(40, 20, 8)]], dv: 0.25, rf: 0.045, erp: 0.055, rd: 0.07 });
    expect(k.plug).toBe(30); expect(28 - k.plug).toBe(-2); expect(42 - k.plug - 9).toBe(3);
    expect([k.dso, k.dio, k.dpo, k.ccc]).toEqual([40, 45, 25, 60]);
    expect(k.eva).toBeCloseTo(-0.6, 10); expect(k.bE).toBeCloseTo(1.213333, 6); expect(k.w).toBeCloseTo(0.096925, 10);
    const f = [F.fcf({ ebit: 40, tax: .25, dep: 12, capex: 14, dNwc: 3 }), F.fcf({ ebit: 44, tax: .25, dep: 12, capex: 14, dNwc: 3 }), F.fcf({ ebit: 46, tax: .25, dep: 12, capex: 15, dNwc: 2 })];
    expect(f).toEqual([25, 28, 29.5]);
    const tv = F.terminalValue(29.5 * 1.02, k.w, 0.02); expect(tv).toBeCloseTo(391.16, 2);
    const ev = F.npv(k.w, [0, ...f]) + tv / (1 + k.w) ** 3; expect(ev).toBeCloseTo(364.78, 2);
    const eq = F.equityBridge(ev, 18, 0, 60); expect(eq * 1000 / 50_000).toBeCloseTo(6.46, 2);
    const syn = F.annuityPV(6, k.w, 3) - 10; expect(syn).toBeCloseTo(5.0, 2);
    expect((eq + syn) * 1000 / 50_000).toBeCloseTo(6.56, 2);
    const evd = F.npv(k.w, [0, ...f]) + 6 * 58 / (1 + k.w) ** 3; expect(F.equityBridge(evd, 18, 0, 60) * 1000 / 50_000).toBeCloseTo(5.80, 2);
  });
});
