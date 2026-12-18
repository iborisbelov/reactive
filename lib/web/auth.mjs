// Passwordless sign-in. An account is an email bound to an owner id (the `rid` cookie that uploads,
// purchases and subscriptions already hang off). Signing in on another device switches that browser's
// cookie to the account's owner id and moves anything made there anonymously into the account.
import crypto from 'node:crypto';
import { db } from '@/lib/db.mjs';

const TOKEN_TTL_MS = 15 * 60 * 1000;
const sha256 = s => crypto.createHash('sha256').update(s).digest('hex');
export const normalizeEmail = e => String(e || '').trim().toLowerCase();
export const isEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 254;

export function createLoginToken(email) {
  const token = crypto.randomBytes(32).toString('base64url');
  db.prepare('DELETE FROM login_tokens WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO login_tokens (hash, email, expires_at) VALUES (?, ?, ?)').run(sha256(token), email, Date.now() + TOKEN_TTL_MS);
  return token;
}

// Single use: the token is deleted whether or not it is still valid.
export function consumeLoginToken(token) {
  if (!token) return null;
  const row = db.prepare('DELETE FROM login_tokens WHERE hash = ? RETURNING email, expires_at').get(sha256(token));
  return row && row.expires_at > Date.now() ? row.email : null;
}

export const getUserByOwner = owner => (owner ? db.prepare('SELECT * FROM users WHERE owner = ?').get(owner) : null);
const getUserByEmail = email => db.prepare('SELECT * FROM users WHERE email = ?').get(email);

// Moves jobs and subscriptions made under `from` into `to`.
function mergeOwner(from, to) {
  if (!from || from === to) return;
  db.prepare('UPDATE jobs SET owner = ? WHERE owner = ?').run(to, from);
  db.prepare('UPDATE subscriptions SET owner = ? WHERE owner = ?').run(to, from);
}

// Returns the owner id this browser should use after signing in as `email` via `method` ('email' | 'google').
export function signIn(email, currentOwner, method = 'email') {
  let owner;
  const user = getUserByEmail(email);
  if (user) { mergeOwner(currentOwner, user.owner); owner = user.owner; }
  else {
    owner = currentOwner && !getUserByOwner(currentOwner) ? currentOwner : crypto.randomUUID();
    db.prepare('INSERT INTO users (email, owner, created_at) VALUES (?, ?, ?)').run(email, owner, Date.now());
  }
  db.prepare(`UPDATE users SET ${method === 'google' ? 'google' : 'email_link'} = 1 WHERE owner = ?`).run(owner);
  return owner;
}

export function setUserName(owner, name, { onlyIfEmpty = false } = {}) {
  name = String(name || '').trim().slice(0, 80) || null;
  db.prepare(`UPDATE users SET name = ? WHERE owner = ?${onlyIfEmpty ? ' AND name IS NULL' : ''}`).run(name, owner);
}

export function setUserPicture(owner, url) {
  db.prepare('UPDATE users SET picture = ? WHERE owner = ?').run(url || null, owner);
}

export function setProductEmails(owner, on) {
  db.prepare('UPDATE users SET product_emails = ? WHERE owner = ?').run(on ? 1 : 0, owner);
}

export function listJobs(owner) {
  return db.prepare('SELECT id, filename, status, paid, created_at FROM jobs WHERE owner = ? ORDER BY created_at DESC LIMIT 200').all(owner);
}

// "Sign out everywhere": the owner id doubles as the session secret, so moving the account to a new id
// invalidates every other browser's cookie. Returns the new id for this browser.
export function rotateOwner(owner) {
  const next = crypto.randomUUID();
  db.exec('BEGIN');
  try {
    db.prepare('UPDATE users SET owner = ? WHERE owner = ?').run(next, owner);
    mergeOwner(owner, next);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  return next;
}

export function exportData(owner) {
  const user = getUserByOwner(owner);
  return {
    exported_at: new Date().toISOString(),
    account: user && { email: user.email, name: user.name, created_at: new Date(user.created_at).toISOString(), product_emails: !!user.product_emails, sign_in_methods: { email_link: !!user.email_link, google: !!user.google } },
    projects: listJobs(owner).map(j => ({ ...j, created_at: new Date(j.created_at).toISOString(), paid: !!j.paid })),
    subscriptions: db.prepare('SELECT id, status, current_period_end FROM subscriptions WHERE owner = ?').all(owner),
  };
}

// Removes the account row and every project; subscriptions must be cancelled by the caller first.
export function deleteAccountData(owner) {
  const ids = db.prepare('SELECT id FROM jobs WHERE owner = ?').all(owner).map(r => r.id);
  db.prepare('DELETE FROM jobs WHERE owner = ?').run(owner);
  db.prepare('DELETE FROM subscriptions WHERE owner = ?').run(owner);
  db.prepare('DELETE FROM users WHERE owner = ?').run(owner);
  return ids;
}

// After a Stripe checkout: make sure the paying email has an account, so Pro survives a lost cookie.
// Returns the owner id the purchase should belong to.
export function linkEmailToOwner(email, owner) {
  email = normalizeEmail(email);
  if (!isEmail(email) || !owner) return owner;
  const user = getUserByEmail(email);
  if (user) { mergeOwner(owner, user.owner); return user.owner; }
  if (getUserByOwner(owner)) return owner; // this browser is already signed in with another email
  db.prepare('INSERT INTO users (email, owner, created_at) VALUES (?, ?, ?)').run(email, owner, Date.now());
  return owner;
}

export function getSubscription(owner) {
  return owner ? db.prepare('SELECT * FROM subscriptions WHERE owner = ? ORDER BY COALESCE(current_period_end, 0) DESC LIMIT 1').get(owner) : null;
}
