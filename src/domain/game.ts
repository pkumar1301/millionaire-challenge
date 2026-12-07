// Pure game reducer. reduce(state, action) never mutates its input.
// Previews call reduce on the current state and discard the result.
import { emptyBalances, post, type Balances, type Txn } from './ledger.ts';
import type { Cents } from './money.ts';
import { CH1 } from '../scenario/chapter1.ts';

export interface ScheduledEvent {
  id: string; day: number; dir: 'in' | 'out'; amount: Cents; label: string;
  account?: 'payroll' | 'rent'; invoiceId?: string; status: 'due' | 'done';
}
export interface Invoice { id: string; customer: string; amount: Cents; issued: number; due: number; status: 'open' | 'paid' }
export interface Holder { name: string; shares: number }
export interface CheckRecord { tries: number; passed: boolean; firstTry: boolean | null }

export interface GameState {
  schema: 1;
  day: number;
  chapter: number;
  bal: Balances;
  journal: Txn[];
  kits: number;
  crates: number;
  invoices: Invoice[];
  schedule: ScheduledEvent[];
  holders: Holder[];
  unpaid: string[];
  applied: string[];
  flags: { capital: boolean; bought: boolean; built: boolean; shipped: boolean; collected: boolean };
  checks: Record<string, CheckRecord>;
}

export type Action =
  | { id: string; type: 'confirmCapital' }
  | { id: string; type: 'buyMaterials' }
  | { id: string; type: 'manufacture' }
  | { id: string; type: 'ship' }
  | { id: string; type: 'advance' }
  | { id: string; type: 'submitCheck'; check: string; correct: boolean };

export type Result = { state: GameState; error?: string; duplicate?: boolean; stopped?: ScheduledEvent };

export function initialState(): GameState {
  return {
    schema: 1, day: 0, chapter: 1, bal: emptyBalances(), journal: [], kits: 0, crates: 0,
    invoices: [], holders: [], unpaid: [], applied: [],
    schedule: [
      { id: 'ev-payroll-14', day: CH1.payroll.day, dir: 'out', amount: CH1.payroll.amount, label: 'Payroll', account: 'payroll', status: 'due' },
      { id: 'ev-rent-21', day: CH1.rent.day, dir: 'out', amount: CH1.rent.amount, label: 'Workshop rent', account: 'rent', status: 'due' },
    ],
    flags: { capital: false, bought: false, built: false, shipped: false, collected: false },
    checks: {},
  };
}

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

export const nextEvent = (s: GameState) =>
  s.schedule.filter(e => e.status === 'due').sort((a, b) => a.day - b.day)[0];

/** Advance day by day: inflows settle before outflows on the same day. Stops at an unpaid obligation. */
export function settleTo(s: GameState, to: number): ScheduledEvent | undefined {
  for (let d = s.day + 1; d <= to; d++) {
    const today = s.schedule
      .filter(e => e.day === d && e.status === 'due')
      .sort((a, b) => (a.dir === 'in' ? 0 : 1) - (b.dir === 'in' ? 0 : 1));
    for (const e of today) {
      if (e.dir === 'in') {
        post(s.bal, s.journal, { id: 'tx-' + e.id, day: d, memo: e.label, lines: [{ a: 'cash', dr: e.amount }, { a: 'ar', cr: e.amount }] });
        const inv = s.invoices.find(i => i.id === e.invoiceId);
        if (inv) { inv.status = 'paid'; s.flags.collected = true; }
      } else {
        if (s.bal.cash < e.amount) { s.unpaid.push(e.id); s.day = d; return e; }
        post(s.bal, s.journal, { id: 'tx-' + e.id, day: d, memo: e.label, lines: [{ a: e.account!, dr: e.amount }, { a: 'cash', cr: e.amount }] });
      }
      e.status = 'done';
    }
    s.day = d;
  }
  return undefined;
}

export function reduce(s0: GameState, act: Action): Result {
  if (s0.applied.includes(act.id)) return { state: s0, duplicate: true };
  const s = clone(s0);
  const fail = (error: string): Result => ({ state: s0, error });
  let stopped: ScheduledEvent | undefined;

  switch (act.type) {
    case 'confirmCapital': {
      if (s.flags.capital) return fail('Capital is already deposited.');
      post(s.bal, s.journal, { id: 'tx-cap-you', day: s.day, memo: 'Founder deposit: you', lines: [{ a: 'cash', dr: CH1.founderDeposit }, { a: 'equity', cr: CH1.founderDeposit }] });
      post(s.bal, s.journal, { id: 'tx-cap-cofounder', day: s.day, memo: `Founder deposit: ${CH1.coFounder}`, lines: [{ a: 'cash', dr: CH1.founderDeposit }, { a: 'equity', cr: CH1.founderDeposit }] });
      s.holders = [{ name: 'You', shares: CH1.sharesEach }, { name: `${CH1.coFounder} (co-founder)`, shares: CH1.sharesEach }];
      s.flags.capital = true;
      break;
    }
    case 'buyMaterials': {
      const cost = CH1.kits * CH1.kitCost;
      if (!s.flags.capital) return fail('Deposit the founder capital first.');
      if (s.flags.bought) return fail('Kits are already on the shelves.');
      if (s.bal.cash < cost) return fail('Not enough cash.');
      post(s.bal, s.journal, { id: 'tx-kits', day: s.day, memo: `${CH1.kits} crate kits, paid in cash`, lines: [{ a: 'inv', dr: cost }, { a: 'cash', cr: cost }] });
      s.kits = CH1.kits; s.flags.bought = true;
      break;
    }
    case 'manufacture': {
      if (!s.kits) return fail('No kits to assemble.');
      s.crates = s.kits; s.kits = 0; s.flags.built = true;
      stopped = settleTo(s, CH1.shipDay);
      break;
    }
    case 'ship': {
      if (!s.crates) return fail('No finished crates to ship.');
      const rev = s.crates * CH1.price, cost = s.bal.inv, due = s.day + CH1.terms;
      post(s.bal, s.journal, { id: 'tx-ship', day: s.day, memo: `Shipped ${s.crates} crates to ${CH1.customer}, invoice ${CH1.invoiceId}`, lines: [{ a: 'ar', dr: rev }, { a: 'revenue', cr: rev }] });
      post(s.bal, s.journal, { id: 'tx-cogs', day: s.day, memo: 'Cost of crates shipped', lines: [{ a: 'cogs', dr: cost }, { a: 'inv', cr: cost }] });
      s.invoices.push({ id: CH1.invoiceId, customer: CH1.customer, amount: rev, issued: s.day, due, status: 'open' });
      s.schedule.push({ id: 'ev-collect-inv001', day: due, dir: 'in', amount: rev, label: `${CH1.customer} pays ${CH1.invoiceId}`, invoiceId: CH1.invoiceId, status: 'due' });
      s.crates = 0; s.flags.shipped = true;
      break;
    }
    case 'advance': {
      if (!s.flags.shipped) return fail('Ship the order before moving the calendar.');
      const ev = nextEvent(s);
      if (!ev) return fail('Nothing scheduled.');
      stopped = settleTo(s, ev.day);
      break;
    }
    case 'submitCheck': {
      const c = (s.checks[act.check] ??= { tries: 0, passed: false, firstTry: null });
      if (c.passed) return fail('Already answered.');
      c.tries++;
      if (c.firstTry === null) c.firstTry = act.correct;
      if (act.correct) c.passed = true;
      break;
    }
  }
  s.applied.push(act.id);
  return { state: s, stopped };
}

/** Replays a saved action log. Returns null if any action is rejected. */
export function replay(actions: Action[]): GameState | null {
  let s = initialState();
  for (const a of actions) { const r = reduce(s, a); if (r.error) return null; s = r.state; }
  return s;
}

export type Beat = 'keys' | 'stock' | 'make' | 'ship' | 'payroll' | 'where' | 'rent' | 'collect' | 'late' | 'done';

export function beat(s: GameState): Beat {
  const f = s.flags, chk = (id: string) => s.checks[id]?.passed;
  if (!f.capital) return 'keys';
  if (!f.bought) return 'stock';
  if (!f.built) return 'make';
  if (!f.shipped) return 'ship';
  if (s.day < CH1.payroll.day) return 'payroll';
  if (!chk(CH1.checks.where.id)) return 'where';
  if (s.day < CH1.rent.day) return 'rent';
  if (!f.collected) return 'collect';
  if (!chk(CH1.checks.late.id)) return 'late';
  return 'done';
}

/** Side-effect-free cash forecast through `horizon` using committed schedule only. */
export function forecastCash(s: GameState, horizon = 56): Array<[number, Cents]> {
  const f = clone(s), out: Array<[number, Cents]> = [[s.day, s.bal.cash]];
  for (let d = s.day + 1; d <= horizon; d++) { if (!f.unpaid.length) settleTo(f, d); out.push([d, f.bal.cash]); }
  return out;
}
