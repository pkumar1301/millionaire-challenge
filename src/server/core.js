// Accounts, cloud saves and the leaderboard. Storage is injected so tests run on memory
// and production runs on private Vercel Blob. Scores are never trusted from the browser:
// the server replays the saved action log through the shared engine and scores that.
import { scrypt as scryptCb, randomBytes, createHmac, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { score, replay } from '../engine/engine.js';

const scrypt = promisify(scryptCb);
const COOKIE = 'mc_session';
const SESSION_DAYS = 30;
const MAX_ACTIONS = 3000;
const MAX_BODY = 512 * 1024;
const LOCK_AFTER = 8, LOCK_MINUTES = 10;

const json = (status, body, headers = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
});
const b64u = buf => Buffer.from(buf).toString('base64url');
const cleanName = s => String(s ?? '').normalize('NFKC').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 30);
export const validUsername = u => /^[a-z0-9][a-z0-9_.-]{2,19}$/.test(u);

async function hashPassword(pw, salt = randomBytes(16)) {
  const key = await scrypt(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return { salt: b64u(salt), hash: b64u(key) };
}
async function checkPassword(pw, rec) {
  const key = await scrypt(pw, Buffer.from(rec.salt, 'base64url'), 64, { N: 16384, r: 8, p: 1 });
  const want = Buffer.from(rec.hash, 'base64url');
  return want.length === key.length && timingSafeEqual(want, key);
}
function sign(payload, secret) {
  const body = b64u(JSON.stringify(payload));
  return body + '.' + b64u(createHmac('sha256', secret).update(body).digest());
}
function verify(token, secret) {
  if (!token || !token.includes('.')) return null;
  const [body, mac] = token.split('.');
  const want = b64u(createHmac('sha256', secret).update(body).digest());
  if (mac.length !== want.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(want))) return null;
  try { return JSON.parse(Buffer.from(body, 'base64url').toString()); } catch { return null; }
}
function cookieOf(req) {
  const c = req.headers.get('cookie') || '';
  const m = c.split(/;\s*/).find(x => x.startsWith(COOKIE + '='));
  return m ? decodeURIComponent(m.slice(COOKIE.length + 1)) : null;
}
const setCookie = (token, maxAge) => `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

/** Recovery code: 16 characters from an unambiguous alphabet, shown in groups of four. */
function newRecoveryCode() {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', b = randomBytes(16);
  const raw = [...b].map(x => A[x % A.length]).join('');
  return raw.match(/.{4}/g).join('-');
}
const normCode = c => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

export function createApi({ store, secret, now = () => Date.now(), admins = /** @type {string[]} */ ([]) }) {
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters');
  const readJson = async key => { const t = await store.get(key); return t == null ? null : JSON.parse(t); };
  const userKey = u => `users/${u}.json`, saveKey = u => `saves/${u}.json`, scoreKey = u => `scores/${u}.json`, BOARD = 'board.json';
  const isAdmin = u => !!u && admins.includes(u.u);
  let boardCache = null;
  const putUser = user => store.put(userKey(user.u), JSON.stringify(user), { overwrite: true });

  /** The leaderboard is one file, so reading it costs one simple operation instead of a list.
   *  On first use it is built from any per-player score files left by older builds, which are then removed. */
  async function readBoard() {
    if (boardCache && boardCache.at > now() - 60000) return boardCache.rows;
    let rows = await readJson(BOARD);
    if (!rows) {
      const keys = (await store.list('scores/')).slice(0, 2000);
      rows = (await Promise.all(keys.map(k => readJson(k).catch(() => null)))).filter(Boolean);
      if (keys.length) { await store.put(BOARD, JSON.stringify(rows), { overwrite: true }); if (store.del) await store.del(keys); }
    }
    boardCache = { at: now(), rows };
    return rows;
  }
  async function writeBoard(mutate) {
    boardCache = null;
    const rows = await readBoard(); boardCache = null;
    const next = mutate(rows.slice());
    await store.put(BOARD, JSON.stringify(next), { overwrite: true });
    boardCache = { at: now(), rows: next };
  }

  async function session(req) {
    const p = verify(cookieOf(req), secret);
    if (!p || p.exp < now()) return null;
    const user = await readJson(userKey(p.u));
    if (!user || user.sv !== p.sv) return null;
    return user;
  }
  const issue = user => setCookie(sign({ u: user.u, sv: user.sv, exp: now() + SESSION_DAYS * 864e5 }, secret), SESSION_DAYS * 86400);
  const pub = user => ({ username: user.u, display: user.display, admin: isAdmin(user), hasRecovery: !!user.rc });
  const setRecovery = async user => { const code = newRecoveryCode(); user.rc = await hashPassword(normCode(code)); return code; };
  const failLogin = async user => { user.fails = (user.fails || 0) + 1; if (user.fails >= LOCK_AFTER) { user.lockUntil = now() + LOCK_MINUTES * 60000; user.fails = 0; } await putUser(user); };
  const goodPassword = pw => pw.length >= 8 && pw.length <= 128;

  async function body(req) {
    if (req.headers.get('x-mc') !== '1') throw Object.assign(new Error('Missing request header.'), { status: 403 });
    const text = await req.text();
    if (text.length > MAX_BODY) throw Object.assign(new Error('Request too large.'), { status: 413 });
    try { return JSON.parse(text || '{}'); } catch { throw Object.assign(new Error('Invalid JSON.'), { status: 400 }); }
  }

  async function auth(req) {
    const op = new URL(req.url).searchParams.get('op');
    if (req.method === 'GET' && op === 'me') { const u = await session(req); return json(200, { user: u ? pub(u) : null }); }
    if (req.method !== 'POST') return json(405, { error: 'Method not allowed.' });
    const b = await body(req);
    if (op === 'logout') return json(200, { ok: true }, { 'set-cookie': setCookie('', 0) });
    const username = String(b.username ?? '').trim().toLowerCase(), password = String(b.password ?? '');
    if (op === 'signup') {
      if (!validUsername(username)) return json(400, { error: 'Usernames are 3 to 20 characters: letters, numbers, dot, dash or underscore, starting with a letter or number.' });
      if (password.length < 8 || password.length > 128) return json(400, { error: 'Passwords need at least 8 characters.' });
      if (await store.get(userKey(username))) return json(409, { error: 'That username is taken.' });
      const display = cleanName(b.display) || username;
      const user = { u: username, display, ...(await hashPassword(password)), sv: 1, created: now(), fails: 0, lockUntil: 0 };
      const recoveryCode = await setRecovery(user);
      try { await store.put(userKey(username), JSON.stringify(user), { overwrite: false }); }
      catch (e) { if (e.code === 'exists') return json(409, { error: 'That username is taken.' }); throw e; }
      return json(201, { user: pub(user), recoveryCode }, { 'set-cookie': issue(user) });
    }
    if (op === 'login') {
      const user = validUsername(username) ? await readJson(userKey(username)) : null;
      const fail = () => json(401, { error: 'Username or password is incorrect.' });
      if (!user) { await hashPassword(password); return fail(); }
      if (user.lockUntil > now()) return json(429, { error: `Too many attempts. Try again in ${Math.ceil((user.lockUntil - now()) / 60000)} minutes.` });
      if (!(await checkPassword(password, user))) { await failLogin(user); return fail(); }
      if (user.fails || user.lockUntil) { user.fails = 0; user.lockUntil = 0; await putUser(user); }
      return json(200, { user: pub(user) }, { 'set-cookie': issue(user) });
    }
    if (op === 'reset') {
      // Forgotten password: username + recovery code + new password. Shares the login lockout.
      const user = validUsername(username) ? await readJson(userKey(username)) : null;
      const fail = () => json(401, { error: 'That username and recovery code do not match.' });
      if (!goodPassword(String(b.newPassword ?? ''))) return json(400, { error: 'Passwords need at least 8 characters.' });
      if (!user) { await hashPassword('x'); return fail(); }
      if (user.lockUntil > now()) return json(429, { error: `Too many attempts. Try again in ${Math.ceil((user.lockUntil - now()) / 60000)} minutes.` });
      if (!user.rc || !(await checkPassword(normCode(b.code), user.rc))) { await failLogin(user); return fail(); }
      Object.assign(user, await hashPassword(String(b.newPassword)), { sv: (user.sv || 1) + 1, fails: 0, lockUntil: 0 });
      const recoveryCode = await setRecovery(user);
      await putUser(user);
      return json(200, { user: pub(user), recoveryCode }, { 'set-cookie': issue(user) });
    }
    // Everything below needs a signed-in user.
    const me = await session(req);
    if (!me) return json(401, { error: 'Sign in first.' });
    if (op === 'password') {
      if (!(await checkPassword(String(b.password ?? ''), me))) return json(401, { error: 'Your current password is incorrect.' });
      if (!goodPassword(String(b.newPassword ?? ''))) return json(400, { error: 'Passwords need at least 8 characters.' });
      Object.assign(me, await hashPassword(String(b.newPassword)), { sv: (me.sv || 1) + 1 });
      await putUser(me);
      return json(200, { user: pub(me) }, { 'set-cookie': issue(me) });
    }
    if (op === 'recovery') {
      if (!(await checkPassword(String(b.password ?? ''), me))) return json(401, { error: 'Your current password is incorrect.' });
      const recoveryCode = await setRecovery(me); await putUser(me);
      return json(200, { user: pub(me), recoveryCode });
    }
    if (String(op).startsWith('admin')) {
      if (!isAdmin(me)) return json(403, { error: 'Admins only.' });
      if (op === 'adminList') {
        const keys = await store.list('users/'), rows = await readBoard();
        const users = (await Promise.all(keys.map(k => readJson(k).catch(() => null)))).filter(Boolean).map(u => {
          const r = rows.find(x => x.u === u.u); return { username: u.u, display: u.display, created: u.created, chapter: r?.chapter ?? null, total: r?.total ?? null, updated: r?.updated ?? null };
        });
        return json(200, { users });
      }
      const target = validUsername(username) ? await readJson(userKey(username)) : null;
      if (!target) return json(404, { error: 'No such player.' });
      if (op === 'adminReset') {
        if (!goodPassword(String(b.newPassword ?? ''))) return json(400, { error: 'Passwords need at least 8 characters.' });
        Object.assign(target, await hashPassword(String(b.newPassword)), { sv: (target.sv || 1) + 1, fails: 0, lockUntil: 0 });
        await putUser(target);
        return json(200, { ok: true });
      }
      if (op === 'adminDelete') {
        if (target.u === me.u) return json(400, { error: 'You cannot delete your own account here.' });
        await store.del([userKey(target.u), saveKey(target.u), scoreKey(target.u)]);
        await writeBoard(rows => rows.filter(r => r.u !== target.u));
        return json(200, { ok: true });
      }
    }
    return json(404, { error: 'Unknown operation.' });
  }

  async function progress(req) {
    const user = await session(req);
    if (!user) return json(401, { error: 'Sign in to save progress to your account.' });
    if (req.method === 'GET') return json(200, { save: await readJson(saveKey(user.u)) });
    if (req.method !== 'PUT') return json(405, { error: 'Method not allowed.' });
    const b = await body(req);
    if (!Array.isArray(b.actions) || b.actions.length > MAX_ACTIONS) return json(400, { error: 'Invalid save.' });
    const r = replay(b.actions);
    if (r.error) return json(422, { error: `This save does not replay: ${r.error}` });
    const sc = score(b.actions);
    const saved = { runId: String(b.runId ?? '').slice(0, 40), actions: b.actions, updated: now() };
    await store.put(saveKey(user.u), JSON.stringify(saved), { overwrite: true });
    const entry = { u: user.u, display: user.display, total: sc.total, learning: sc.learning, outcomes: sc.outcomes,
      chapter: sc.chapter, chaptersDone: sc.chaptersDone, readiness: sc.readiness.done, readinessTotal: sc.readiness.total, wealth: sc.wealth, final: sc.final, updated: now() };
    // Rewrite the shared leaderboard only when a player's standing moves: a new row, a finished chapter,
    // a new final or wealth figure, or a sync the browser marks as a milestone. Each write is one Blob operation.
    const rows = await readBoard(), old = rows.find(r => r.u === user.u);
    if (!old || old.chaptersDone !== entry.chaptersDone || old.final !== entry.final || old.wealth !== entry.wealth || (b.milestone && old.total !== entry.total)) {
      await writeBoard(rs => [...rs.filter(r => r.u !== user.u), entry]);
    }
    return json(200, { ok: true, score: entry });
  }

  async function leaderboard(req) {
    if (req.method !== 'GET') return json(405, { error: 'Method not allowed.' });
    const user = await session(req);
    const sorted = (await readBoard()).slice().sort((a, b) => b.total - a.total || b.readiness - a.readiness || a.updated - b.updated);
    const rows = sorted.map((r, i) => ({ rank: i + 1, display: r.display, username: r.u, total: r.total, learning: r.learning,
      chapter: r.chapter, chaptersDone: r.chaptersDone, readiness: r.readiness, readinessTotal: r.readinessTotal, wealth: r.wealth ?? null, final: r.final ?? null, updated: r.updated }));
    const me = user ? rows.find(r => r.username === user.u) ?? null : null;
    return json(200, { rows: rows.slice(0, 100), me, players: rows.length });
  }

  const routes = { auth, progress, leaderboard };
  return async function handle(route, req) {
    try { return await routes[route](req); }
    catch (e) { return json(e.status || 500, { error: e.status ? e.message : 'Something went wrong. Please try again.' }); }
  };
}

/** In-memory store with the same contract as the Blob store (tests, local preview). */
export function memoryStore() {
  const m = new Map();
  return {
    async get(k) { return m.has(k) ? m.get(k) : null; },
    async put(k, v, { overwrite }) { if (!overwrite && m.has(k)) throw Object.assign(new Error('exists'), { code: 'exists' }); m.set(k, v); },
    async list(prefix) { return [...m.keys()].filter(k => k.startsWith(prefix)); },
    async del(keys) { for (const k of keys) m.delete(k); },
  };
}
