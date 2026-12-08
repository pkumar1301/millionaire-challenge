// Production wiring: private Vercel Blob as the store, SESSION_SECRET from the environment.
import { get, put, list, del } from '@vercel/blob';
import { createApi } from './core.js';

const blobStore = {
  async get(key) {
    const r = await get(key, { access: 'private', useCache: false });
    if (!r) return null;
    return await new Response(r.stream).text();
  },
  async put(key, value, { overwrite }) {
    try {
      await put(key, value, { access: 'private', allowOverwrite: overwrite, addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60 });
    } catch (e) {
      if (!overwrite && /exist/i.test(String(e?.message))) throw Object.assign(new Error('exists'), { code: 'exists' });
      throw e;
    }
  },
  async list(prefix) {
    const keys = []; let cursor;
    do { const r = await list({ prefix, cursor, limit: 1000 }); keys.push(...r.blobs.map(b => b.pathname)); cursor = r.hasMore ? r.cursor : undefined; } while (cursor);
    return keys;
  },
  // Deletes are free on Vercel Blob. Missing keys are ignored.
  async del(keys) { if (keys.length) await del(keys); },
};

let api = null;
export function handler(route) {
  return async request => {
    if (!api) {
      if (!process.env.SESSION_SECRET) return Response.json({ error: 'Accounts are not configured on this deployment.' }, { status: 503 });
      api = createApi({ store: blobStore, secret: process.env.SESSION_SECRET, admins: String(process.env.ADMIN_USERS || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean) });
    }
    return api(route, request);
  };
}
