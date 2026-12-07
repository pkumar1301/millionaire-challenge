// Chapter 1 tutorial fixture (design-spec §3): each beat reconciles, books always balance.
import { describe, it, expect } from 'vitest';
import { init, reduce, replay, beat, profit, assets, claims, C } from '../src/engine/engine.js';

let n = 0;
const act = (type: string, extra = {}) => ({ id: `${type}-${++n}`, type, ...extra });
function run(s: any, a: any) { const r = reduce(s, a); expect(r.err).toBeUndefined(); expect(assets(r.s)).toBe(claims(r.s)); return r.s; }

describe('Chapter 1 · Open for Business', () => {
  it('reconciles every beat to the fixture', () => {
    let s = init();
    s = run(s, act('confirmCapital'));
    expect([s.bal.cash, s.bal.equity]).toEqual([C(50_000), C(50_000)]);
    s = run(s, act('buyMaterials'));
    expect([s.bal.cash, s.bal.inv, profit(s)]).toEqual([C(44_000), C(6_000), 0]);
    s = run(s, act('manufacture'));
    expect(s.day).toBe(7);
    s = run(s, act('ship'));
    expect([s.bal.cash, s.bal.ar, s.bal.inv, profit(s)]).toEqual([C(44_000), C(13_000), 0, C(7_000)]);
    s = run(s, act('advance'));
    expect([s.day, s.bal.cash, s.bal.ar, profit(s)]).toEqual([14, C(42_000), C(13_000), C(5_000)]);
    expect(beat(s)).toBe('where');
    s = run(s, act('check', { key: 'where', correct: true }));
    s = run(s, act('advance'));
    expect([s.day, s.bal.cash, s.bal.ar, profit(s)]).toEqual([21, C(41_000), C(13_000), C(4_000)]);
    s = run(s, act('advance'));
    expect([s.day, s.bal.cash, s.bal.ar, profit(s)]).toEqual([37, C(54_000), 0, C(4_000)]);
    s = run(s, act('check', { key: 'late', correct: false }));
    s = run(s, act('check', { key: 'late', correct: true }));
    expect((s.checks as any).late).toMatchObject({ tries: 2, passed: true, first: false });
    expect(beat(s)).toBe('g1');
  });

  it('ignores a repeated commit with the same action id', () => {
    const a = act('confirmCapital');
    const s1 = run(init(), a);
    const r = reduce(s1, a);
    expect(r.dup).toBe(true); expect(r.s.bal.cash).toBe(C(50_000));
  });

  it('rejects out-of-order actions without changing state', () => {
    const s0 = init();
    const r = reduce(s0, act('ship'));
    expect(r.err).toBeTruthy(); expect(r.s).toBe(s0);
    expect(reduce(s0, act('advance')).err).toBeTruthy();
  });

  it('previews are side-effect free', () => {
    const s = run(init(), act('confirmCapital'));
    const snapshot = JSON.stringify(s);
    reduce(s, act('buyMaterials'));
    expect(JSON.stringify(s)).toBe(snapshot);
  });

  it('replays a saved log and refuses one that does not replay', () => {
    const log = ['confirmCapital', 'buyMaterials', 'manufacture', 'ship'].map(t => act(t));
    expect(replay(log).s.bal.ar).toBe(C(13_000));
    expect(replay([act('ship')]).error).toBeTruthy();
  });
});
