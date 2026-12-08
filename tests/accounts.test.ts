// Password recovery, admin tools, and rationed storage writes.
import { describe, it, expect } from 'vitest';
import { createApi, memoryStore } from '../src/server/core.js';
import { playThroughCh2 } from './helpers.ts';

function setup(admins: string[] = []) {
  const base: any = memoryStore(), counts = { put: 0, list: 0, get: 0 };
  const store = { ...base, put: (k: string, v: string, o: any) => { counts.put++; return base.put(k, v, o); }, list: (p: string) => { counts.list++; return base.list(p); }, get: (k: string) => { counts.get++; return base.get(k); } };
  let t = 1e12; const api = createApi({ store, secret: 's'.repeat(40), admins, now: () => t });
  const jar: Record<string, string> = {};
  const call = async (who: string, route: string, method: string, path: string, body?: any) => {
    const h: any = { 'content-type': 'application/json', 'x-mc': '1' }; if (jar[who]) h.cookie = jar[who];
    const r = await api(route, new Request('https://t' + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined }));
    const sc = r.headers.get('set-cookie'); if (sc) jar[who] = sc.split(';')[0];
    return { status: r.status, body: await r.json() as any };
  };
  return { call, store: base, counts, tick: (ms: number) => { t += ms; } };
}

describe('password recovery', () => {
  it('issues a recovery code at signup that resets the password once', async () => {
    const { call } = setup();
    const up = await call('a', 'auth', 'POST', '/api/auth?op=signup', { username: 'alex', password: 'firstpassword' });
    expect(up.status).toBe(201); expect(up.body.recoveryCode).toMatch(/^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/);
    const code = up.body.recoveryCode;
    expect((await call('x', 'auth', 'POST', '/api/auth?op=reset', { username: 'alex', code: 'AAAA-BBBB-CCCC-DDDD', newPassword: 'secondpassword' })).status).toBe(401);
    const ok = await call('x', 'auth', 'POST', '/api/auth?op=reset', { username: 'Alex', code: code.toLowerCase().replace(/-/g, ' '), newPassword: 'secondpassword' });
    expect(ok.status).toBe(200); expect(ok.body.recoveryCode).not.toBe(code);
    expect((await call('x', 'auth', 'POST', '/api/auth?op=reset', { username: 'alex', code, newPassword: 'thirdpassword' })).status).toBe(401);
    expect((await call('y', 'auth', 'POST', '/api/auth?op=login', { username: 'alex', password: 'secondpassword' })).status).toBe(200);
    expect((await call('a', 'auth', 'GET', '/api/auth?op=me')).body.user).toBeNull();
  });
  it('locks after repeated wrong recovery codes', async () => {
    const { call } = setup();
    await call('a', 'auth', 'POST', '/api/auth?op=signup', { username: 'bea', password: 'firstpassword' });
    for (let i = 0; i < 8; i++) await call('x', 'auth', 'POST', '/api/auth?op=reset', { username: 'bea', code: 'WRONG', newPassword: 'whatever123' });
    expect((await call('x', 'auth', 'POST', '/api/auth?op=reset', { username: 'bea', code: 'WRONG', newPassword: 'whatever123' })).status).toBe(429);
  });
  it('changes the password and creates a new code only with the current password', async () => {
    const { call } = setup();
    await call('a', 'auth', 'POST', '/api/auth?op=signup', { username: 'cal', password: 'firstpassword' });
    expect((await call('a', 'auth', 'POST', '/api/auth?op=password', { password: 'nope', newPassword: 'secondpassword' })).status).toBe(401);
    expect((await call('a', 'auth', 'POST', '/api/auth?op=password', { password: 'firstpassword', newPassword: 'secondpassword' })).status).toBe(200);
    expect((await call('a', 'auth', 'GET', '/api/auth?op=me')).body.user.username).toBe('cal');
    expect((await call('a', 'auth', 'POST', '/api/auth?op=recovery', { password: 'firstpassword' })).status).toBe(401);
    const rc = await call('a', 'auth', 'POST', '/api/auth?op=recovery', { password: 'secondpassword' });
    expect(rc.status).toBe(200); expect(rc.body.user.hasRecovery).toBe(true);
  });
});

describe('admin tools', () => {
  it('lets only listed admins list, reset and delete players', async () => {
    const { call, store } = setup(['pkumar1301']);
    const boss = await call('boss', 'auth', 'POST', '/api/auth?op=signup', { username: 'pkumar1301', password: 'adminpassword' });
    expect(boss.body.user.admin).toBe(true);
    await call('p', 'auth', 'POST', '/api/auth?op=signup', { username: 'dana', password: 'danapassword' });
    await call('p', 'progress', 'PUT', '/api/progress', { runId: 'r', actions: playThroughCh2('deposit').log });
    expect((await call('p', 'auth', 'POST', '/api/auth?op=adminList', {})).status).toBe(403);
    const list = await call('boss', 'auth', 'POST', '/api/auth?op=adminList', {});
    expect(list.body.users.map((u: any) => u.username).sort()).toEqual(['dana', 'pkumar1301']);
    expect((await call('boss', 'auth', 'POST', '/api/auth?op=adminReset', { username: 'dana', newPassword: 'temporary123' })).status).toBe(200);
    expect((await call('p', 'auth', 'GET', '/api/auth?op=me')).body.user).toBeNull();
    expect((await call('q', 'auth', 'POST', '/api/auth?op=login', { username: 'dana', password: 'temporary123' })).status).toBe(200);
    expect((await call('boss', 'auth', 'POST', '/api/auth?op=adminDelete', { username: 'dana' })).status).toBe(200);
    expect(await store.get('users/dana.json')).toBeNull(); expect(await store.get('saves/dana.json')).toBeNull();
    expect((await call('boss', 'leaderboard', 'GET', '/api/leaderboard')).body.players).toBe(0);
  });
});

describe('rationed storage writes', () => {
  it('rewrites the leaderboard only when standing moves, and reads it without listing', async () => {
    const { call, counts, tick } = setup();
    await call('a', 'auth', 'POST', '/api/auth?op=signup', { username: 'eli', password: 'elipassword' });
    const log = playThroughCh2('deposit').log;
    counts.put = 0;
    await call('a', 'progress', 'PUT', '/api/progress', { runId: 'r', actions: log.slice(0, 6) });
    expect(counts.put).toBe(2);                     // save + first leaderboard row
    await call('a', 'progress', 'PUT', '/api/progress', { runId: 'r', actions: log.slice(0, 8) });
    expect(counts.put).toBe(3);                     // save only: standing unchanged
    await call('a', 'progress', 'PUT', '/api/progress', { runId: 'r', actions: log });
    expect(counts.put).toBe(5);                     // chapter finished: save + leaderboard
    counts.list = 0; tick(120000);
    const lb = await call('b', 'leaderboard', 'GET', '/api/leaderboard');
    expect(lb.body.players).toBe(1); expect(counts.list).toBe(0);
  });
  it('folds score files from older builds into the single leaderboard file, then removes them', async () => {
    const { call, store } = setup();
    await store.put('scores/old.json', JSON.stringify({ u: 'old', display: 'Old', total: 50, readiness: 2, updated: 1 }), { overwrite: true });
    const lb = await call('b', 'leaderboard', 'GET', '/api/leaderboard');
    expect(lb.body.rows[0].display).toBe('Old');
    expect(await store.get('scores/old.json')).toBeNull(); expect(await store.get('board.json')).toBeTruthy();
  });
});
