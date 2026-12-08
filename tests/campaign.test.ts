// Chapters 3–10, the later learning ladder, and the Board Vote practice final.
import { describe, it, expect } from 'vitest';
import * as E from '../src/engine/engine.js';
import { EXERCISES, itemsOf, gradeIndependent, exercisesFor, CLUSTERS } from '../src/engine/content.js';
import { decisionBoard, DECISIONS, CHECKS, quarter } from '../src/engine/chapters.js';
import { FORMS, boardKey, boardItems, gradeBoard, nextForm } from '../src/engine/board.js';
import { createApi, memoryStore } from '../src/server/core.js';
import { playThroughCh2 } from './helpers.ts';

let n = 0;
const D_: any = DECISIONS, C_: any = CHECKS, bk = (f: any, r?: number): any => boardKey(f, r);
const full = (f: string) => Object.fromEntries((boardItems((FORMS as any)[f]) as any[]).map(i => [i.id, i.kind === 'classify' ? i.items.map((x: any) => x[1]) : i.answer]));
const key = (ex: any, vid?: string) => Object.fromEntries(itemsOf(ex, vid ?? ex.variants[0].id).map((st: any) => [st.id, st.kind === 'classify' ? st.items.map((x: any) => x[1]) : st.answer]));
const ans = (id: string, vid?: string) => { const ex: any = (EXERCISES as any)[id]; return key(ex, vid); };

/** Plays Chapters 3–10 with the given picks (falling back to the best feasible option). */
export function campaign(c2: string, picks: string[]) {
  const { s: s0, log } = playThroughCh2(c2) as any;
  let s: any = s0;
  const go = (type: string, extra = {}) => {
    const a = { id: `${type}-c${++n}`, type, ...extra }, r = E.reduce(s, a);
    if (r.err) throw new Error(`${type} ${JSON.stringify(extra)}: ${r.err}`);
    s = r.s; log.push(a);
    expect(E.assets(s)).toBe(E.claims(s));
    return r;
  };
  const chosen: string[] = [];
  for (let ch = 3; ch <= 10; ch++) {
    go('startChapter', { n: ch });
    for (const ex of exercisesFor(ch) as any[]) {
      if (ex.stage === 'guided') go('exGuided', { ex: ex.id, variant: ex.variants[0].id, answers: key(ex), steps: {} });
      else go('exSubmit', { ex: ex.id, variant: ex.variants[0].id, answers: key(ex), mode: 'independent' });
    }
    expect(E.beat(s)).toBe(`c${ch}:decide`);
    const board = decisionBoard(s, ch) as any[];
    let pick = picks[ch - 3];
    if (!board.find(p => p.opt === pick)?.feasible) pick = board.filter(p => p.feasible).sort((a, b) => b.total - a.total)[0].opt;
    go('decide', { opt: pick });
    expect(s.unpaid).toEqual([]);
    go('check', { key: 'c' + ch, correct: true });
    expect(E.beat(s)).toBe('done' + ch);
    chosen.push(pick);
  }
  return { s, log, chosen };
}

describe('later learning content (design-spec §11)', () => {
  it('reproduces the §11 acceptance fixtures', () => {
    const p = ans('g5-dcf'), w = ans('g5-wacc');
    expect(w.ba).toBeCloseTo(0.9, 10); expect(w.be).toBeCloseTo(1.2, 10); expect(w.re).toBeCloseTo(11.2, 6); expect(w.w).toBeCloseTo(9.525, 6);
    expect([p.f0, p.f1, p.f2]).toEqual([-40, 14, 16.5]); expect(p.tv).toBeCloseTo(223.65, 2); expect(p.npv).toBeCloseTo(172.98, 2);
    const h = ans('t9-hub', 'v1');
    expect([h.f0, h.f1, h.f2, h.tv]).toEqual([-102, 21, 17.5, 108]); expect(h.ba).toBeCloseTo(1.2, 10); expect(h.be).toBeCloseTo(2, 10); expect(h.re).toBeCloseTo(14, 8); expect(h.w).toBeCloseTo(10.5, 8); expect(h.npv).toBeCloseTo(19.79, 2);
    const t = ans('t10-buyer', 'v1');
    expect(t.tv).toBeCloseTo(510, 6); expect(t.ev).toBeCloseTo(488.29, 2); expect(t.eq).toBeCloseTo(428.29, 2); expect(t.ps).toBeCloseTo(4.28, 2);
    expect(t.syn).toBeCloseTo(4.55, 2); expect(t.max).toBeCloseTo(492.84, 2); expect(t.gain).toBeCloseTo(42.84, 2);
    const l = ans('i3-funding', 'v1'), l2 = ans('t6-plug', 'v1');
    expect([l.trough, l.peak, l.gap, l.speak, l.sgap]).toEqual([-3, 11, 2, 19, 10]);
    expect([l2.a, l2.s, l2.plug, l2.plug2]).toEqual([120, 103, 17, 10]);
  });
  it('reproduces the §6 canonical fixtures inside the worksheets', () => {
    const g4 = ans('g4-capacity'), g8 = ans('g8-apv'), g3 = ans('g3-backer');
    expect(g4.npva).toBeCloseTo(5454.55, 2); expect(g4.irra).toBeCloseTo(40, 6); expect(g4.npvb).toBeCloseTo(12727.27, 2); expect(g4.irrb).toBeCloseTo(27.5, 6);
    expect([g8.s1, g8.s2]).toEqual([2000, 1000]); expect(g8.pv).toBeCloseTo(2709.19, 2);
    expect([g3.inv, g3.you]).toEqual([20, 40]);
  });
  it('every exercise variant is self-consistent and scores 100 with its own key', () => {
    for (const ex of Object.values(EXERCISES) as any[]) for (const v of ex.variants) {
      const items = itemsOf(ex, v.id);
      for (const it of items as any[]) if (it.kind === 'num') expect(Number.isFinite(it.answer)).toBe(true);
      if (ex.stage !== 'guided') {
        expect(items.reduce((a: number, i: any) => a + i.pts, 0)).toBe(100);
        expect(gradeIndependent(ex, v.id, key(ex, v.id)).score).toBe(100);
      }
    }
  });
  it('independent and transfer variants change a meaningful input', () => {
    for (const ex of Object.values(EXERCISES) as any[]) {
      if (ex.stage === 'guided') continue;
      expect(ex.variants.length).toBeGreaterThanOrEqual(2);
      const keys = ex.variants.map((v: any) => JSON.stringify(key(ex, v.id)));
      expect(new Set(keys).size).toBe(ex.variants.length);
    }
  });
  it('gives follow-through credit on a later step that applies an earlier wrong value', () => {
    const ex: any = EXERCISES['i8-comps'], k: any = key(ex, 'v1');
    const wrong = { ...k, b1: 1.0 };
    wrong.avg = (wrong.b1 + k.b2) / 2; wrong.be = wrong.avg * (1 + 0.35 / 0.65); wrong.re = 4.2 + wrong.be * 5.5; wrong.w = 0.65 * wrong.re + 0.35 * 7 * 0.75;
    const g = gradeIndependent(ex, 'v1', wrong), row = (id: string) => g.rows.find((r: any) => r.id === id);
    expect(row('b1').ok).toBe(false);
    for (const id of ['avg', 'be', 're', 'w']) expect(row(id)).toMatchObject({ ok: true, via: 'follow-through' });
    expect(g.score).toBe(90);
  });
  it('places every cluster in all three stages, with transfer at least one chapter after guided', () => {
    for (const [id] of CLUSTERS) {
      const xs = (Object.values(EXERCISES) as any[]).filter(x => x.cluster === id);
      for (const st of ['guided', 'independent', 'transfer']) expect(xs.some(x => x.stage === st)).toBe(true);
      const g = Math.min(...xs.filter(x => x.stage === 'guided').map(x => x.chapter)), t = Math.max(...xs.filter(x => x.stage === 'transfer').map(x => x.chapter));
      expect(t).toBeGreaterThan(g);
    }
  });
  it('transfer projects refuse a guided retry', () => {
    const { s } = campaign('deposit', ['equity', 'combo', 'pilot', 'mix', 'retain', 'walk', 'pilot', 'sell']);
    const r = E.reduce(s, { id: 'tr-1', type: 'exSubmit', ex: 't6-service', variant: 'v2', answers: {}, mode: 'guided' });
    expect(r.err).toBeTruthy();
  });
});

describe('Chapters 3–10 campaign', () => {
  const paths: [string, string[]][] = [
    ['deposit', ['equity', 'combo', 'full', 'mix', 'factory', 'counter', 'pilot', 'sell']],
    ['deposit', ['line', 'automate', 'full', 'draw', 'factory', 'counter', 'pilot', 'sell']],
    ['decline', ['small', 'none', 'keep', 'ride', 'dividend', 'walk', 'focus', 'hold']],
    ['full', ['line', 'shift', 'pilot', 'supplier', 'buyback', 'accept', 'full', 'hold']],
    ['staged', ['equity', 'automate', 'full', 'bridge', 'retain', 'partner', 'pilot', 'sell']],
  ];
  it('every path stays balanced and solvent to the end, and founder wealth differs by path', () => {
    const wealth = paths.map(([c2, p]) => { const { s } = campaign(c2, p); expect(E.beat(s)).toBe('done10'); return s.co.exit.you; });
    expect(Math.max(...wealth) - Math.min(...wealth)).toBeGreaterThan(500000);
    expect(wealth.some(w => w >= 1e6)).toBe(true); expect(wealth.some(w => w < 1e6)).toBe(true);
  });
  it('Chapter 3 options follow the §6 dilution fixture and publish a 50/30/20 score', () => {
    const { s, log } = playThroughCh2('deposit') as any;
    let t: any = s; const r = E.reduce(t, { id: 'st3', type: 'startChapter', n: 3 }); t = r.s; void log;
    const b: any[] = decisionBoard(t, 3);
    const eq = b.find(p => p.opt === 'equity'), line = b.find(p => p.opt === 'line');
    expect(eq.rows.find((x: any) => x[0] === 'Your ownership after')[1]).toBe('40% (investor 20%)');
    expect(line.robust).toBe(false); expect(eq.robust).toBe(true);
    for (const p of b) expect(p.total).toBeCloseTo(p.objective + p.feasibility + p.robustness, 6);
  });
  it('previews never mutate the state', () => {
    const { s } = campaign('deposit', ['line', 'automate', 'full', 'draw', 'factory', 'counter', 'pilot', 'sell']);
    const before = JSON.stringify(s);
    for (let ch = 3; ch <= 10; ch++) for (const o of Object.keys(D_[ch].options)) D_[ch].preview(s, o);
    expect(JSON.stringify(s)).toBe(before);
  });
  it('blocks an infeasible option and decisions out of turn', () => {
    const { s } = playThroughCh2('decline') as any;
    let t: any = E.reduce(s, { id: 'd3', type: 'startChapter', n: 3 }).s;
    expect(E.reduce(t, { id: 'd3x', type: 'decide', opt: 'line' }).err).toBeTruthy();
    for (const ex of exercisesFor(3) as any[]) t = E.reduce(t, ex.stage === 'guided' ? { id: 'g' + ex.id, type: 'exGuided', ex: ex.id, variant: 'base', answers: key(ex), steps: {} } : { id: 'i' + ex.id, type: 'exSubmit', ex: ex.id, variant: 'v1', answers: key(ex), mode: 'independent' }).s;
    expect(decisionBoard(t, 3).find((p: any) => p.opt === 'small').feasible).toBe(false);
    expect(E.reduce(t, { id: 'd3y', type: 'decide', opt: 'small' }).err).toBeTruthy();
    expect(E.reduce(t, { id: 'd3z', type: 'decide', opt: 'equity' }).err).toBeUndefined();
  });
  it('the Chapter 4 automation case matches the published NPV arithmetic', () => {
    const D: any = D_[4];
    expect(D.calc('automate', 360)).toBeCloseTo(-110000 + 257206.67 * 2.486852, 0);
    expect(D.calc('shift', 200)).toBeCloseTo(-12000 + 1000 * 2.486852, 2);
    expect(D.calc('automate', 200)).toBeLessThan(-15000);
  });
  it('the Chapter 8 acquisition reuses the standalone and APV fixtures', () => {
    const D: any = D_[8];
    expect(D.vals(350000, 1, 0.02)).toBeCloseTo(377777.78 + 48046.66 - 28000 - 350000 + 2709.19, 0);
  });
  it('concept checks exist for every chapter, with a fresh numeric retry', () => {
    for (let ch = 3; ch <= 10; ch++) { expect(C_[ch].options[C_[ch].answer]).toBeTruthy(); expect(Number.isFinite(C_[ch].fresh.answer)).toBe(true); }
  });
  it('a quarter of trading posts balanced entries', () => {
    const { s } = campaign('staged', ['equity', 'automate', 'full', 'bridge', 'retain', 'partner', 'pilot', 'sell']);
    expect(s.co.quarters.length).toBe(7);
    const q = quarter(s.co); expect(q.ebitda).toBeGreaterThan(0);
  });
});

describe('Board Vote (docs/board-vote.md)', () => {
  it('rotates forms A, B, C', () => { expect([0, 1, 2, 3].map(nextForm)).toEqual(['A', 'B', 'C', 'A']); });
  it('worked keys match the published table', () => {
    const a = bk(FORMS.A), b = bk(FORMS.B), c = bk(FORMS.C);
    expect([a.assets, a.sources, a.plug, a.stdHead, a.resShock]).toEqual([190, 164, 26, 4, 7]);
    expect(a.npv).toBeCloseTo(204.78, 2); expect(a.dnpv).toBeCloseTo(141.45, 2);
    expect(bk(FORMS.A, 0.10).npv).toBeCloseTo(194.71, 2); expect(bk(FORMS.A, 0.10).dnpv).toBeCloseTo(134.79, 2);
    expect(b.f).toEqual([26.5, 29, 28]); expect(b.npv).toBeCloseTo(15.39, 2); expect(b.dnpv).toBeCloseTo(-3.12, 2);
    expect(bk(FORMS.B, 0.10).npv).toBeCloseTo(14.54, 2); expect(bk(FORMS.B, 0.10).dnpv).toBeCloseTo(-3.87, 2);
    expect(c.stdHead).toBe(-2); expect(c.ev).toBeCloseTo(364.78, 2); expect(c.ps).toBeCloseTo(6.46, 2); expect(c.maxps).toBeCloseTo(6.56, 2); expect(c.dps).toBeCloseTo(5.80, 2);
    expect(bk(FORMS.C, 0.10).ev).toBeCloseTo(350.62, 2); expect(bk(FORMS.C, 0.10).ps).toBeCloseTo(6.17, 2); expect(bk(FORMS.C, 0.10).dps).toBeCloseTo(5.75, 2);
  });
  it('each form totals 100 points split 40/60, and a full-credit walkthrough scores 100', () => {
    for (const f of ['A', 'B', 'C']) {
      const items: any[] = boardItems((FORMS as any)[f]);
      expect(items.filter(i => i.part === 1).reduce((a, i) => a + i.pts, 0)).toBe(40);
      expect(items.filter(i => i.part === 2).reduce((a, i) => a + i.pts, 0)).toBe(60);
      const g = gradeBoard(f, full(f)); expect(g.score).toBe(100); expect(g.ready).toBe(true);
    }
  });
  it('the 10% fallback path earns full downstream credit', () => {
    for (const f of ['A', 'B', 'C']) {
      const fb: any = bk((FORMS as any)[f], 0.10), a: any = { ...full(f), rate: 1 };
      for (const id of ['tv', 'pvtv', 'npv', 'dnpv', 'ev', 'eq', 'ps', 'maxps', 'dps']) if (id in a && fb[id] != null) a[id] = fb[id];
      expect(gradeBoard(f, a).score).toBe(100);
    }
  });
  it('a wrong WACC is penalised once and carried through consistently', () => {
    const a: any = full('A'), w = 0.105, k: any = bk(FORMS.A, w);
    Object.assign(a, { w: 10.5, tv: k.tv, pvtv: k.pvtv, npv: k.npv, dnpv: k.dnpv });
    const g = gradeBoard('A', a);
    expect((g.rows.find((r: any) => r.id === "w") as any).ok).toBe(false);
    expect(g.rows.filter((r: any) => ['tv', 'pvtv', 'npv', 'dnpv'].includes(r.id)).every((r: any) => r.ok && r.via === 'follow-through')).toBe(true);
    expect(g.score).toBe(96);
  });
  it('never awards follow-through when growth is at or above the rate', () => {
    const a: any = full('A'); Object.assign(a, { w: 1.5, tv: 99999 });
    expect((gradeBoard("A", a).rows.find((r: any) => r.id === "tv") as any).ok).toBe(false);
  });
  it('opens after Chapter 10, records attempts and rotates the form', () => {
    const { s } = campaign('deposit', ['equity', 'combo', 'pilot', 'mix', 'retain', 'walk', 'pilot', 'sell']);
    expect(E.boardOpen(s)).toBe(true);
    let t: any = E.reduce(s, { id: 'bv1', type: 'bvSubmit', form: 'A', answers: full('A') }).s;
    expect(t.bv.best).toBe(100);
    expect(E.reduce(t, { id: 'bv2', type: 'bvSubmit', form: 'A', answers: {} }).err).toBeTruthy();
    t = E.reduce(t, { id: 'bv3', type: 'bvSubmit', form: 'B', answers: {} }).s;
    expect(t.bv.attempts.map((x: any) => x.form)).toEqual(['A', 'B']); expect(t.bv.best).toBe(100);
  });
  it('stays closed early in the campaign', () => {
    const { s } = playThroughCh2('deposit') as any;
    expect(E.boardOpen(s)).toBe(false);
    expect(E.reduce(s, { id: 'bv0', type: 'bvSubmit', form: 'A', answers: {} }).err).toBeTruthy();
  });
});

describe('server scoring for a full campaign', () => {
  it('replays the whole log, scores outcomes, learning, final and wealth', async () => {
    const { s, log } = campaign('deposit', ['line', 'automate', 'full', 'draw', 'factory', 'counter', 'pilot', 'sell']);
    log.push({ id: 'bv-final', type: 'bvSubmit', form: 'A', answers: full('A') });
    const sc: any = E.score(log);
    expect(sc.error).toBeUndefined(); expect(sc.chaptersDone).toBe(10); expect(sc.final).toBe(100);
    expect(sc.wealth).toBe(s.co.exit.you); expect(sc.readiness.done).toBeGreaterThanOrEqual(23);
    const api = createApi({ store: memoryStore(), secret: 'x'.repeat(40), now: () => 1e12 });
    const req = (path: string, method: string, body?: any, cookie = '') => new Request('https://t/api/' + path, { method, headers: { 'content-type': 'application/json', 'x-mc': '1', cookie }, body: body ? JSON.stringify(body) : undefined });
    const up = await api('auth', req('auth?op=signup', 'POST', { username: 'cfo10', password: 'longpassword', display: 'CFO Ten' }));
    const cookie = (up.headers.get('set-cookie') || '').split(';')[0];
    const put = await api('progress', req('progress', 'PUT', { runId: 'r', actions: log }, cookie));
    expect(put.status).toBe(200);
    const lb: any = await (await api('leaderboard', req('leaderboard', 'GET', undefined, cookie))).json();
    expect(lb.rows[0]).toMatchObject({ chaptersDone: 10, final: 100, wealth: s.co.exit.you });
  });
});
