// Chapter 1 tutorial fixture (spec §3): each beat reconciles, books always balance.
import { describe, it, expect } from 'vitest';
import { initialState, reduce, replay, beat, forecastCash, type Action, type GameState } from '../src/domain/game.ts';
import { isBalanced, profit } from '../src/domain/ledger.ts';
import { CH1, CH1_EXPECTED as X } from '../src/scenario/chapter1.ts';

let n = 0;
const act = (type: Action['type'], extra = {}): Action => ({ id: `${type}-${++n}`, type, ...extra } as Action);
function run(s: GameState, a: Action) { const r = reduce(s, a); expect(r.error).toBeUndefined(); expect(isBalanced(r.state.bal)).toBe(true); return r.state; }

describe('Chapter 1 · Open for Business', () => {
  it('reconciles every beat to the fixture', () => {
    let s = initialState();
    s = run(s, act('confirmCapital'));
    expect(s.bal.cash).toBe(X.afterCapital.cash); expect(s.bal.equity).toBe(X.afterCapital.equity);
    s = run(s, act('buyMaterials'));
    expect(s.bal.cash).toBe(X.afterKits.cash); expect(s.bal.inv).toBe(X.afterKits.inv); expect(profit(s.bal)).toBe(0);
    s = run(s, act('manufacture'));
    expect(s.day).toBe(CH1.shipDay);
    s = run(s, act('ship'));
    expect([s.bal.cash, s.bal.ar, s.bal.inv, profit(s.bal)]).toEqual([X.afterShip.cash, X.afterShip.ar, 0, X.afterShip.profit]);
    s = run(s, act('advance'));
    expect(s.day).toBe(14); expect([s.bal.cash, profit(s.bal)]).toEqual([X.afterPayroll.cash, X.afterPayroll.profit]);
    expect(beat(s)).toBe('where');
    s = run(s, act('submitCheck', { check: CH1.checks.where.id, correct: true }));
    s = run(s, act('advance'));
    expect(s.day).toBe(21); expect([s.bal.cash, s.bal.ar, profit(s.bal)]).toEqual([X.afterRent.cash, X.afterRent.ar, X.afterRent.profit]);
    s = run(s, act('advance'));
    expect(s.day).toBe(37); expect([s.bal.cash, s.bal.ar, profit(s.bal)]).toEqual([X.afterCollect.cash, 0, X.afterCollect.profit]);
    s = run(s, act('submitCheck', { check: CH1.checks.late.id, correct: false }));
    s = run(s, act('submitCheck', { check: CH1.checks.late.id, correct: true }));
    expect(beat(s)).toBe('done');
    expect(s.checks[CH1.checks.late.id]).toEqual({ tries: 2, passed: true, firstTry: false });
  });

  it('ignores a repeated commit with the same action id', () => {
    const a = act('confirmCapital');
    const s1 = run(initialState(), a);
    const r = reduce(s1, a);
    expect(r.duplicate).toBe(true); expect(r.state.bal.cash).toBe(X.afterCapital.cash);
  });

  it('rejects out-of-order actions without changing state', () => {
    const s0 = initialState();
    const r = reduce(s0, act('ship'));
    expect(r.error).toBeTruthy(); expect(r.state).toBe(s0);
  });

  it('previews are side-effect free', () => {
    const s = run(initialState(), act('confirmCapital'));
    const snapshot = JSON.stringify(s);
    reduce(s, act('buyMaterials'));
    forecastCash(s);
    expect(JSON.stringify(s)).toBe(snapshot);
  });

  it('replays a saved log to the same state', () => {
    const log = [act('confirmCapital'), act('buyMaterials'), act('manufacture'), act('ship')];
    const s = replay(log)!;
    expect(s.bal.ar).toBe(X.afterShip.ar);
    expect(replay([act('ship')])).toBeNull();
  });

  it('transfer check: paying on day 47 leaves $41,000 on day 40', () => {
    let s = initialState();
    for (const t of ['confirmCapital', 'buyMaterials', 'manufacture', 'ship'] as const) s = run(s, act(t));
    s.schedule.find(e => e.invoiceId)!.day = CH1.checks.late.transfer.collectDay;
    const f = forecastCash(s, 56);
    expect(f.find(([d]) => d === 40)![1]).toBe(CH1.checks.late.transfer.answer);
  });
});
