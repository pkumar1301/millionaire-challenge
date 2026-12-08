// Shared playthrough used by the chapter tests.
import { expect } from 'vitest';
import * as E from '../src/engine/engine.js';
import { EXERCISES, itemsOf } from '../src/engine/content.js';

let n = 0;
export const act = (type: string, extra = {}) => ({ id: `${type}-${++n}`, type, ...extra });
export const solved = (id: string) => { const ex: any = EXERCISES[id]; const v = ex.variants[0]; return Object.fromEntries(itemsOf(ex, v.id).map((st: any) => [st.id, st.answer])); };
export function playThroughCh2(opt = 'deposit') {
  const log: any[] = [];
  let s: any = E.init();
  const go = (type: string, extra = {}) => { const a = act(type, extra); const r = E.reduce(s, a); if (r.err) throw new Error(`${type}: ${r.err}`); s = r.s; log.push(a); expect(E.assets(s)).toBe(E.claims(s)); };
  for (const t of ['confirmCapital', 'buyMaterials', 'manufacture', 'ship', 'advance']) go(t);
  go('check', { key: 'where', correct: true }); go('advance'); go('advance'); go('check', { key: 'late', correct: true });
  go('exGuided', { ex: 'g1-first-cycle', variant: 'base', answers: solved('g1-first-cycle'), steps: {} });
  go('startCh2');
  go('exGuided', { ex: 'g2-liquidity', variant: 'base', answers: solved('g2-liquidity'), steps: {} });
  go('exGuided', { ex: 'g2-proforma', variant: 'base', answers: solved('g2-proforma'), steps: {} });
  go('exSubmit', { ex: 'i1-northfield', variant: 'v1', answers: solved('i1-northfield'), mode: 'independent' });
  go('chooseOrder', { opt });
  go('fastForward');
  go('check', { key: 'c2why', correct: true });
  return { s, log };
}

