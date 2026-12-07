// Save slots in IndexedDB (spec §8). The save is the action log; state is rebuilt by replay.
// Every function degrades gracefully when IndexedDB is unavailable (private mode, sandboxed frames).
import { replay, type Action } from '../domain/game.ts';

export interface SaveFile {
  schema: 1;
  runId: string;
  slot: string;
  savedAt: string;          // ISO timestamp, stamped at save
  actions: Action[];
  checkpoints: Record<string, number>; // chapter id -> action index at chapter start
  settings: { reducedMotion: boolean; audio: boolean };
}

const DB = 'millionaire-challenge', STORE = 'saves';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'slot' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Validates a save by replaying it. Rejects unknown schemas and logs the engine refuses. */
export function validate(raw: unknown): SaveFile | null {
  const s = raw as SaveFile;
  if (!s || s.schema !== 1 || !Array.isArray(s.actions)) return null;
  return replay(s.actions) ? s : null;
}

export async function writeSave(save: SaveFile): Promise<boolean> {
  try {
    const db = await open();
    await new Promise<void>((res, rej) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put({ ...save, savedAt: new Date().toISOString() });
      tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
    });
    return true;
  } catch { return false; }
}

export async function readSave(slot: string): Promise<SaveFile | null> {
  try {
    const db = await open();
    const raw = await new Promise<unknown>((res, rej) => {
      const req = db.transaction(STORE).objectStore(STORE).get(slot);
      req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error);
    });
    return validate(raw);
  } catch { return null; }
}

export const exportSave = (s: SaveFile) => JSON.stringify(s);

/** Import never replaces the active slot unless the file validates. */
export function importSave(text: string): SaveFile | null {
  try { return validate(JSON.parse(text)); } catch { return null; }
}
