// Canonical calculation fixtures from docs/design-spec.md §6.
import { describe, it, expect } from 'vitest';
import * as F from '../src/domain/finance.ts';

describe('finance fixtures', () => {
  it('funding need: $13,000 peak, $1,000 short of the floor at the end', () => {
    const r = F.fundingNeed(20_000, [-28_000, 12_000], 5_000);
    expect(r.peakNeed).toBe(13_000);
    expect(r.endShortfall).toBe(1_000);
  });

  it('dilution: $120k at $480k pre-money on 100k shares', () => {
    const d = F.dilution(480_000, 120_000, 100_000);
    expect(d.price).toBeCloseTo(4.8, 10);
    expect(d.newShares).toBe(25_000);
    expect(d.investorPct).toBeCloseTo(0.2, 10);
    expect(d.holderPctAfter(50_000)).toBeCloseTo(0.4, 10);
  });

  it('NPV vs IRR: B adds more value despite the lower IRR', () => {
    const A = [-20_000, 28_000], B = [-80_000, 102_000];
    expect(F.irr(A)!).toBeCloseTo(0.40, 6);
    expect(F.irr(B)!).toBeCloseTo(0.275, 6);
    expect(F.npv(0.10, A)).toBeCloseTo(5_454.55, 1);
    expect(F.npv(0.10, B)).toBeCloseTo(12_727.27, 1);
    expect(F.npv(0.10, B)).toBeGreaterThan(F.npv(0.10, A));
  });

  it('CAPM and WACC: 11.5% equity cost, 9.85% WACC', () => {
    const rE = F.capm(0.04, 1.25, 0.06);
    expect(rE).toBeCloseTo(0.115, 10);
    expect(F.wacc(0.7, rE, 0.3, 0.08, 0.25)).toBeCloseTo(0.0985, 10);
  });

  it('APV tax shields on amortizing debt: PV ≈ $2,709.19', () => {
    const r = F.taxShields([100_000, 50_000], 0.08, 0.25, 0.08);
    expect(r.shields).toEqual([2_000, 1_000]);
    expect(r.pv).toBeCloseTo(2_709.19, 2);
  });

  it('terminal value: $3,531,429 at year 5, $2,192,739 today', () => {
    const tv = F.terminalValue(240_000 * 1.03, 0.10, 0.03);
    expect(tv).toBeCloseTo(3_531_428.57, 1);
    expect(tv / 1.1 ** 5).toBeCloseTo(2_192_739, 0);
    expect(() => F.terminalValue(100, 0.03, 0.03)).toThrow();
  });

  it('founder wealth: $2.75M equity, 40% stake = $1.10M', () => {
    const eq = F.equityBridge(3_000_000, 250_000, 0, 500_000);
    expect(eq).toBe(2_750_000);
    expect(eq * 0.4).toBeCloseTo(1_100_000, 6);
  });

  it('course-style unlevering (tax = 0) matches βA = E/V × βE', () => {
    // D/V = 25% → D/E = 1/3
    expect(F.unleverBeta(0.86, 1 / 3)).toBeCloseTo(0.75 * 0.86, 10);
    expect(F.releverBeta(1.0, 1 / 3)).toBeCloseTo(4 / 3, 10);
  });

  it('flags IRR ambiguity with multiple sign changes', () => {
    expect(F.signChanges([-100, 230, -132])).toBe(2);
    expect(F.signChanges([-100, 50, 60])).toBe(1);
  });

  it('cash conversion cycle and payback', () => {
    expect(F.cashConversionCycle(30, 45, 20)).toBe(55);
    expect(F.payback([-100, 30, 30, 30, 30])).toBeCloseTo(3.333, 3);
  });
});
