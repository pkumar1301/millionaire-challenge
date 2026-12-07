// Starter shell wired to the domain reducer. The full Milestone-1 experience lives in
// public/prototype/index.html (served at /prototype/) and is ported here once final art lands.
import { useMemo, useState } from 'react';
import { beat, forecastCash, initialState, nextEvent, reduce, type Action, type Beat, type GameState } from '../domain/game.ts';
import { isBalanced, profit, totalAssets } from '../domain/ledger.ts';
import { fmt } from '../domain/money.ts';
import { CH1 } from '../scenario/chapter1.ts';

type Loc = 'office' | 'stockroom' | 'production' | 'dispatch';
const LOCATIONS: Array<[Loc, string]> = [['office', 'Office'], ['stockroom', 'Stockroom'], ['production', 'Production bench'], ['dispatch', 'Dispatch bay']];
const ACTION_AT: Partial<Record<Beat, [Loc, Action['type'], string]>> = {
  keys: ['office', 'confirmCapital', 'Confirm both founder deposits'],
  stock: ['stockroom', 'buyMaterials', 'Buy 200 kits for $6,000'],
  make: ['production', 'manufacture', 'Assemble 200 crates'],
  ship: ['dispatch', 'ship', 'Ship and invoice $13,000'],
};

let seq = 0;

export function App() {
  const [state, setState] = useState<GameState>(initialState);
  const [message, setMessage] = useState('Welcome to Relay Crate. Start in the office.');
  const b = beat(state);
  const ev = nextEvent(state);
  const forecast = useMemo(() => forecastCash(state), [state]);

  function dispatch(type: Action['type'], extra: object = {}) {
    const r = reduce(state, { id: `${type}-${++seq}`, type, ...extra } as Action);
    if (r.error) return setMessage(r.error);
    setState(r.state);
    setMessage(r.stopped ? `Could not cover ${r.stopped.label}.` : 'Done.');
  }

  function visit(loc: Loc) {
    if (b === 'where') return dispatch('submitCheck', { check: CH1.checks.where.id, correct: loc === 'office' });
    const step = ACTION_AT[b];
    if (step && step[0] === loc) return dispatch(step[1]);
    setMessage(step ? `Next step is at the ${step[0]}.` : 'Nothing to do here right now.');
  }

  return (
    <main className="shell">
      <header className="top">
        <h1>Millionaire Challenge</h1>
        <span>Day {state.day}</span>
        <span>Cash {fmt(state.bal.cash)}</span>
        <span>Next {ev ? `${ev.label} · day ${ev.day}` : 'none'}</span>
      </header>
      <section className="panel" aria-live="polite">
        <p><b>Step:</b> {b}. {message}</p>
        <div className="row">
          {LOCATIONS.map(([id, label]) => (
            <button key={id} onClick={() => visit(id)} className={ACTION_AT[b]?.[0] === id ? 'hl' : ''}>{label}</button>
          ))}
          {['payroll', 'rent', 'collect'].includes(b) && ev && <button className="go" onClick={() => dispatch('advance')}>Advance to day {ev.day}</button>}
          {b === 'late' && <button className="go" onClick={() => dispatch('submitCheck', { check: CH1.checks.late.id, correct: true })}>Answer: only cash timing changes</button>}
        </div>
      </section>
      <section className="panel">
        <h2>Balance sheet</h2>
        <p>Cash {fmt(state.bal.cash)} · Receivables {fmt(state.bal.ar)} · Inventory {fmt(state.bal.inv)}</p>
        <p>Contributed {fmt(state.bal.equity)} · Retained profit {fmt(profit(state.bal))}</p>
        <p>Assets {fmt(totalAssets(state.bal))} {isBalanced(state.bal) ? '= claims ✓' : '≠ claims ✗'}</p>
        <p>Cash on day 56 (forecast, signed items): {fmt(forecast[forecast.length - 1][1])}</p>
      </section>
      <p className="note">Starter shell. Play the full opening at <a href="./prototype/">/prototype/</a>.</p>
    </main>
  );
}
