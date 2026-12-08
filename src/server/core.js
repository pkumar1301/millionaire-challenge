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

export function createApi({ store, secret, now = () => Date.now() }) {
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters');
  const readJson = async key => { const t = await store.get(key); return t == null ? null : JSON.parse(t); };
  const userKey = u => `users/${u}.json`, saveKey = u => `saves/${u}.json`, scoreKey = u => `scores/${u}.json`;
  let boardCache = null;

  async function session(req) {
    const p = verify(cookieOf(req), secret);
    if (!p || p.exp < now()) return null;
    const user = await readJson(userKey(p.u));
    if (!user || user.sv !== p.sv) return null;
    return user;
  }
  const issue = user => setCookie(sign({ u: user.u, sv: user.sv, exp: now() + SESSION_DAYS * 864e5 }, secret), SESSION_DAYS * 86400);
  const pub = user => ({ username: user.u, display: user.display });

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
      try { await store.put(userKey(username), JSON.stringify(user), { overwrite: false }); }
      catch (e) { if (e.code === 'exists') return json(409, { error: 'That username is taken.' }); throw e; }
      return json(201, { user: pub(user) }, { 'set-cookie': issue(user) });
    }
    if (op === 'login') {
      const user = validUsername(username) ? await readJson(userKey(username)) : null;
      const fail = () => json(401, { error: 'Username or password is incorrect.' });
      if (!user) { await hashPassword(password); return fail(); }
      if (user.lockUntil > now()) return json(429, { error: `Too many attempts. Try again in ${Math.ceil((user.lockUntil - now()) / 60000)} minutes.` });
      if (!(await checkPassword(password, user))) {
        user.fails = (user.fails || 0) + 1;
        if (user.fails >= LOCK_AFTER) { user.lockUntil = now() + LOCK_MINUTES * 60000; user.fails = 0; }
        await store.put(userKey(username), JSON.stringify(user), { overwrite: true });
        return fail();
      }
      if (user.fails || user.lockUntil) { user.fails = 0; user.lockUntil = 0; await store.put(userKey(username), JSON.stringify(user), { overwrite: true }); }
      return json(200, { user: pub(user) }, { 'set-cookie': issue(user) });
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
    await store.put(scoreKey(user.u), JSON.stringify(entry), { overwrite: true });
    boardCache = null;
    return json(200, { ok: true, score: entry });
  }

  async function leaderboard(req) {
    if (req.method !== 'GET') return json(405, { error: 'Method not allowed.' });
    const user = await session(req);
    if (!boardCache || boardCache.at < now() - 15000) {
      const keys = (await store.list('scores/')).slice(0, 2000);
      const rows = (await Promise.all(keys.map(k => readJson(k).catch(() => null)))).filter(Boolean);
      rows.sort((a, b) => b.total - a.total || b.readiness - a.readiness || a.updated - b.updated);
      boardCache = { at: now(), rows };
    }
    const rows = boardCache.rows.map((r, i) => ({ rank: i + 1, display: r.display, username: r.u, total: r.total, learning: r.learning,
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
  };
}
