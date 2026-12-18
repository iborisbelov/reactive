// AI credits: an append-only ledger per owner. Grants are idempotent (unique per owner + reason + ref).
import { db } from '@/lib/db.mjs';

db.exec(`
  CREATE TABLE IF NOT EXISTS credit_ledger (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner TEXT NOT NULL,
    delta INTEGER NOT NULL,
    reason TEXT NOT NULL,        -- welcome | pro | edit | adjust
    ref TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS credit_grant_once ON credit_ledger(owner, reason, ref) WHERE delta > 0;
  CREATE INDEX IF NOT EXISTS credit_owner ON credit_ledger(owner);
`);

export const CREDITS = { welcome: 3, proMonthly: 150, proYearly: 1800 };

function grant(owner, amount, reason, ref) {
  db.prepare('INSERT OR IGNORE INTO credit_ledger (owner, delta, reason, ref, created_at) VALUES (?, ?, ?, ?, ?)').run(owner, amount, reason, ref, Date.now());
}

// Signed-in accounts get a few credits to try the editor; Pro gets a fresh bundle every billing period.
export function ensureGrants(owner, { signedIn }) {
  if (!owner) return;
  if (signedIn) grant(owner, CREDITS.welcome, 'welcome', 'welcome');
  const now = Math.floor(Date.now() / 1000);
  const sub = db.prepare(`SELECT id, current_period_end FROM subscriptions WHERE owner = ? AND status IN ('active','trialing') AND (current_period_end IS NULL OR current_period_end > ?) ORDER BY current_period_end DESC LIMIT 1`).get(owner, now);
  if (sub) {
    const yearly = sub.current_period_end && sub.current_period_end - now > 40 * 86400;
    grant(owner, yearly ? CREDITS.proYearly : CREDITS.proMonthly, 'pro', `${sub.id}:${sub.current_period_end ?? 'open'}`);
  }
}

export function balance(owner) {
  return owner ? db.prepare('SELECT COALESCE(SUM(delta), 0) AS b FROM credit_ledger WHERE owner = ?').get(owner).b : 0;
}

// Takes up to `amount` credits (never below zero). Returns what was charged.
export function spend(owner, amount, ref) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const charge = Math.min(amount, balance(owner));
    if (charge > 0) db.prepare('INSERT INTO credit_ledger (owner, delta, reason, ref, created_at) VALUES (?, ?, ?, ?, ?)').run(owner, -charge, 'edit', ref, Date.now());
    db.exec('COMMIT');
    return charge;
  } catch (e) { db.exec('ROLLBACK'); throw e; }
}
