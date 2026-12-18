// Minimal persistence on Node's built-in SQLite. Swap for Postgres in production.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(process.cwd(), 'data'));
fs.mkdirSync(DATA_DIR, { recursive: true });

const g = globalThis;
export const db = g.__reactiveDb ||= (() => {
  const d = new DatabaseSync(path.join(DATA_DIR, 'reactive.sqlite'));
  d.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      owner TEXT NOT NULL,
      filename TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued',   -- queued | processing | ready | failed
      error TEXT,
      report TEXT,
      paid INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,                     -- stripe subscription id
      owner TEXT NOT NULL,
      customer TEXT,
      status TEXT NOT NULL,
      current_period_end INTEGER
    );
    CREATE TABLE IF NOT EXISTS stripe_events (id TEXT PRIMARY KEY);

  `);
  return d;
})();

// Columns added after launch: ignore "duplicate column" on later loads.
export function addColumn(table, ddl) { try { db.exec(`ALTER TABLE ${table} ADD COLUMN ${ddl}`); } catch {} }
// Accounts (added later): run on every load so a long-running dev server / worker picks them up.
db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      email TEXT PRIMARY KEY,                  -- lower-cased
      owner TEXT NOT NULL UNIQUE,              -- the owner id (rid cookie) everything is bound to
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS login_tokens (
      hash TEXT PRIMARY KEY,                   -- sha256 of the emailed token
      email TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );
`);

export const jobDir = id => path.join(DATA_DIR, 'jobs', id);

export function getJob(id) { return db.prepare('SELECT * FROM jobs WHERE id = ?').get(id); }

export function setJob(id, fields) {
  const keys = Object.keys(fields);
  db.prepare(`UPDATE jobs SET ${keys.map(k => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`)
    .run(...keys.map(k => fields[k]), Date.now(), id);
}

export function hasActiveSubscription(owner) {
  const row = db.prepare(`SELECT 1 FROM subscriptions WHERE owner = ? AND status IN ('active','trialing') AND (current_period_end IS NULL OR current_period_end > ?)`)
    .get(owner, Math.floor(Date.now() / 1000));
  return !!row;
}

export function canDownload(job, owner) {
  return job && job.status === 'ready' && (job.paid === 1 || (job.owner === owner && hasActiveSubscription(owner)));
}

addColumn('users', 'name TEXT');
addColumn('users', 'product_emails INTEGER NOT NULL DEFAULT 1');
addColumn('users', 'google INTEGER NOT NULL DEFAULT 0');      // has signed in with Google
addColumn('users', 'email_link INTEGER NOT NULL DEFAULT 0');
addColumn('users', 'picture TEXT');                            // Google profile photo URL  // has signed in with an email link
