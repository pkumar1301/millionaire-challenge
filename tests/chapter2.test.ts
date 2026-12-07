// Chapter 2, the learning ladder content, scoring, and the server API on a memory store.
import { describe, it, expect } from 'vitest';
import * as E from '../src/engine/engine.js';
import { EXERCISES, itemsOf, itemOk, gradeIndependent, parseNum, sourcesUses } from '../src/engine/content.js';
import { createApi, memoryStore } from '../src/server/core.js';

let n = 0;
const act = (type: string, extra = {}) => ({ id: `${type}-${++n}`, type, ...extra });
const solved = (id: string) => { const ex: any = EXERCISES[id]; const v = ex.variants[0]; return Object.fromEntries(itemsOf(ex, v.id).map((st: any) => [st.id, st.answer])); };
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

describe('learning content', () => {
  it('guided worksheets reproduce the §11 and chapter fixtures', () => {
    const g1 = Object.fromEntries(itemsOf(EXERCISES['g1-first-cycle'], 'base').map((x: any) => [x.id, x.answer]));
    expect([g1.dio, g1.dso, g1.dpo, g1.ccc, g1.tot]).toEqual([7, 30, 0, 37, 13]);
    const g2 = Object.fromEntries(itemsOf(EXERCISES['g2-liquidity'], 'base').map((x: any) => [x.id, x.answer]));
    expect([g2.c1, g2.c2, g2.c3, g2.peak, g2.gap]).toEqual([-2, -8, 14, 13, 3]);
    const pf = Object.fromEntries(itemsOf(EXERCISES['g2-proforma'], 'base').map((x: any) => [x.id, x.answer]));
    expect([pf.ta, pf.eq1, pf.src, pf.plug, pf.roe, pf.sgr]).toEqual([222.6, 101.4, 129, 93.6, 87.8, 87.8]);
  });
  it('every Northfield variant balances and has distinct evidence', () => {
    const ex: any = EXERCISES['i1-northfield'];
    const sums = (y: any) => [y.cash + y.ar + y.inv + y.ppe, y.ap + y.notes + y.ltd + y.eq];
    const tops = ex.variants.map((v: any) => {
      for (const y of [v.d.y0, v.d.y1]) { const [a, c] = sums(y); expect(a).toBe(c); }
      const su = sourcesUses(v.d.y0, v.d.y1);
      const tu = su.su.filter((x: any) => x.type === 'use').reduce((a: number, x: any) => a + x.size, 0);
      const ts = su.su.filter((x: any) => x.type === 'source').reduce((a: number, x: any) => a + x.size, 0);
      expect(tu).toBe(ts);
      return su.uses.join() + '|' + su.sources.join();
    });
    expect(new Set(tops).size).toBe(3);
    const v1 = Object.fromEntries(itemsOf(ex, 'v1').map((x: any) => [x.id, x.answer]));
    expect(v1.dso).toBeCloseTo(20.02, 2); expect(v1.dio).toBeCloseTo(47.61, 2); expect(v1.dpo).toBeCloseTo(33.18, 2); expect(v1.ccc).toBeCloseTo(34.44, 2);
    const v3 = Object.fromEntries(itemsOf(ex, 'v3').map((x: any) => [x.id, x.answer]));
    expect(v3.dpo).toBeCloseTo(54.82, 2); expect(v3.uses).toEqual(['notes', 'ppe']);
  });
  it('grades independently with follow-through on the cash cycle', () => {
    const ex: any = EXERCISES['i1-northfield'];
    const ans = { dso: 20, dio: 50, dpo: 33.2, ccc: 36.8, uses: ['ppe', 'cash'], sources: ['eq', 'ap'], claim: 0, reason: 0 };
    const g = gradeIndependent(ex, 'v1', ans);
    const row = (id: string) => g.rows.find((r: any) => r.id === id);
    expect(row('dio').ok).toBe(false);
    expect(row('ccc')).toMatchObject({ ok: true, via: 'follow-through' });
    expect(row('uses').pts).toBe(5);
    expect(g.score).toBe(80);
  });
  it('parses what players type', () => {
    expect(parseNum('1,234.5', '$000', 1)).toBe(1234.5);
    expect(parseNum('87.8%', '%', 87.8)).toBe(87.8);
    expect(parseNum('0.878', '%', 87.8)).toBeCloseTo(87.8, 6);
    expect(parseNum('−8', '$000', -8)).toBe(-8);
    expect(Number.isNaN(parseNum('abc', 'days', 1))).toBe(true);
    expect(itemOk({ kind: 'num', unit: 'days', answer: 20.02 }, 20)).toBe(true);
    expect(itemOk({ kind: 'num', unit: 'days', answer: 20.02 }, 21)).toBe(false);
  });
});

describe('Chapter 2 · The Order That Is Too Big', () => {
  it('previews each option without touching the live company', () => {
    const { log } = playThroughCh2();
    const before = E.stateBeforeOrder(log)!;
    const snap = JSON.stringify(before);
    const p = Object.fromEntries(Object.keys(E.ORDER_OPTIONS).map(o => [o, E.previewOrder(before, o)]));
    expect(JSON.stringify(before)).toBe(snap);
    expect([p.full.contribution, p.deposit.contribution, p.staged.contribution, p.decline.contribution]).toEqual([E.C(30000), E.C(29000), E.C(28500), 0]);
    expect([p.full.low, p.deposit.low, p.staged.low]).toEqual([E.C(7000), E.C(19200), E.C(8500)]);
    expect([p.full.lateLow, p.deposit.lateLow, p.staged.lateLow]).toEqual([E.C(5000), E.C(17200), E.C(5500)]);
    const best = E.C(30000);
    expect(E.orderScore(p.deposit, best).total).toBeCloseTo(98.3, 1);
    expect(E.orderScore(p.full, best).total).toBe(50);
    expect(E.orderScore(p.decline, best).total).toBe(50);
  });
  it('runs the deposit path to completion with balanced books', () => {
    const { s, log } = playThroughCh2('deposit');
    expect(E.beat(s)).toBe('done2');
    expect(s.bal.ar).toBe(0); expect(s.bal.ap).toBe(0); expect(s.bal.dep).toBe(0);
    const sc = E.score(log);
    expect(sc.chaptersDone).toBe(2); expect(sc.outcomes[2]).toBeCloseTo(98.3, 1);
    expect((sc.readiness.map as any).S1).toMatchObject({ guided: true, independent: true });
    expect((sc.readiness.map as any).S2.guided).toBe(true);
  });
  it('guided submissions must be correct unless the step was revealed', () => {
    let s: any = E.replay(playThroughCh2().log.slice(0, 10)).s;
    const bad = E.reduce(s, act('exGuided', { ex: 'g1-first-cycle', variant: 'base', answers: { dso: 29 }, steps: {} }));
    expect(bad.err).toBeTruthy();
  });
});

describe('accounts and leaderboard API', () => {
  const setup = () => {
    const api = createApi({ store: memoryStore(), secret: 's'.repeat(40) });
    let cookie = '';
    const call = async (route: string, method: string, path: string, body?: any, header = true) => {
      const h: any = { 'content-type': 'application/json' }; if (header) h['x-mc'] = '1'; if (cookie) h.cookie = cookie;
      const r = await api(route, new Request('https://t' + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined }));
      const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
      return { status: r.status, body: await r.json(), setCookie: sc };
    };
    return { call, clear: () => { cookie = ''; } };
  };
  it('signs up, rejects duplicates and bad input, and logs in case-insensitively', async () => {
    const { call, clear } = setup();
    expect((await call('auth', 'POST', '/api/auth?op=signup', { username: 'ab', password: 'longenough' })).status).toBe(400);
    expect((await call('auth', 'POST', '/api/auth?op=signup', { username: 'alex', password: 'short' })).status).toBe(400);
    const ok = await call('auth', 'POST', '/api/auth?op=signup', { username: 'Alex', password: 'longenough', display: 'Alex <script>' });
    expect(ok.status).toBe(201); expect(ok.body.user.display).not.toContain('<');
    expect(ok.setCookie).toContain('HttpOnly'); expect(ok.setCookie).toContain('Secure');
    expect((await call('auth', 'POST', '/api/auth?op=signup', { username: 'alex', password: 'longenough' })).status).toBe(409);
    clear();
    expect((await call('auth', 'POST', '/api/auth?op=login', { username: 'alex', password: 'wrongpass' })).status).toBe(401);
    expect((await call('auth', 'POST', '/api/auth?op=login', { username: 'ALEX', password: 'longenough' })).status).toBe(200);
    expect((await call('auth', 'GET', '/api/auth?op=me')).body.user.username).toBe('alex');
    expect((await call('auth', 'POST', '/api/auth?op=login', { username: 'alex', password: 'longenough' }, false)).status).toBe(403);
  });
  it('locks an account after repeated failures', async () => {
    const { call, clear } = setup();
    await call('auth', 'POST', '/api/auth?op=signup', { username: 'sam', password: 'longenough' }); clear();
    for (let i = 0; i < 8; i++) await call('auth', 'POST', '/api/auth?op=login', { username: 'sam', password: 'nope-nope' });
    expect((await call('auth', 'POST', '/api/auth?op=login', { username: 'sam', password: 'longenough' })).status).toBe(429);
  });
  it('scores saves by replay, rejects tampering, and ranks the leaderboard', async () => {
    const a = setup(), b = setup();
    // separate users share one store only if they share an api; use one api and two cookies instead
    const api = createApi({ store: memoryStore(), secret: 'k'.repeat(40) });
    const mk = () => { let cookie = ''; return async (route: string, method: string, path: string, body?: any) => {
      const h: any = { 'content-type': 'application/json', 'x-mc': '1' }; if (cookie) h.cookie = cookie;
      const r = await api(route, new Request('https://t' + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined }));
      const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0]; return { status: r.status, body: await r.json() }; }; };
    void a; void b;
    const u1 = mk(), u2 = mk();
    await u1('auth', 'POST', '/api/auth?op=signup', { username: 'first', password: 'longenough' });
    await u2('auth', 'POST', '/api/auth?op=signup', { username: 'second', password: 'longenough' });
    expect((await u1('progress', 'PUT', '/api/progress', { runId: 'r', actions: [{ id: 'x', type: 'ship' }] })).status).toBe(422);
    const full = playThroughCh2('deposit').log, part = full.slice(0, 5);
    const p1 = await u1('progress', 'PUT', '/api/progress', { runId: 'r1', actions: full });
    expect(p1.status).toBe(200); expect(p1.body.score.chaptersDone).toBe(2);
    await u2('progress', 'PUT', '/api/progress', { runId: 'r2', actions: part });
    const lb = await u2('leaderboard', 'GET', '/api/leaderboard');
    expect(lb.body.rows.map((r: any) => r.username)).toEqual(['first', 'second']);
    expect(lb.body.me.rank).toBe(2);
    expect((await u1('progress', 'GET', '/api/progress')).body.save.actions.length).toBe(full.length);
  });
});
