// Minimal persistence on Node's built-in SQLite. Swap for Postgres in production.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(process.cwd(), 'data'));
fs.mkdirSync(DATA_DIR, { recursive: true });

const g = globalThis;
export const db = g.__reactiveDb ||= (() => {
  const d = new DatabaseSync(path.join(DATA_DIR, 'reactive.sqlite'));
  d.exec('PRAGMA busy_timeout = 5000');
  // Several processes can open a new database at once (next build does), and switching it to WAL may then fail
  // right away instead of waiting for busy_timeout.
  for (let tries = 0; ; tries++) {
    try { d.exec('PRAGMA journal_mode = WAL'); break; }
    catch (e) {
      if ((e.errcode & 0xff) !== 5 /* SQLITE_BUSY */ || tries >= 100) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    }
  }
  d.exec(`
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      owner TEXT NOT NULL,
      filename TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued',   -- queued | processing | ready | failed
      error TEXT,
      report TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);
  return d;
})();

export const jobDir = id => path.join(DATA_DIR, 'jobs', id);

export function getJob(id) { return db.prepare('SELECT * FROM jobs WHERE id = ?').get(id); }

export function setJob(id, fields) {
  const keys = Object.keys(fields);
  db.prepare(`UPDATE jobs SET ${keys.map(k => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`)
    .run(...keys.map(k => fields[k]), Date.now(), id);
}

// Projects belong to the browser that made them (the `rid` cookie). A shared link shows the preview only.
export const isMine = (job, owner) => !!job && !!owner && job.owner === owner;

export function listJobs(owner) {
  return owner ? db.prepare('SELECT id, filename, status, created_at FROM jobs WHERE owner = ? ORDER BY created_at DESC LIMIT 200').all(owner) : [];
}
