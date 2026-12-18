import fs from 'node:fs';
import { db, jobDir } from '@/lib/db.mjs';
import { getOwner, clearOwner } from '@/lib/web/owner.mjs';
import { getUserByOwner, deleteAccountData } from '@/lib/web/auth.mjs';
import { stripe } from '@/lib/web/stripe.mjs';

// POST { confirm: "<account email>" } → cancels any live subscription, then deletes the account and projects.
export async function POST(req) {
  const owner = await getOwner();
  const user = getUserByOwner(owner);
  if (!user) return Response.json({ error: 'Sign in first' }, { status: 401 });
  const { confirm } = await req.json().catch(() => ({}));
  if (String(confirm || '').trim().toLowerCase() !== user.email) return Response.json({ error: 'Type your email to confirm' }, { status: 400 });
  const live = db.prepare(`SELECT id FROM subscriptions WHERE owner = ? AND status IN ('active','trialing','past_due')`).all(owner);
  try { for (const s of live) await stripe().subscriptions.cancel(s.id); }
  catch (e) { console.error('[account] cancel:', e.message); return Response.json({ error: 'Could not cancel your subscription, try again or contact support' }, { status: 502 }); }
  for (const id of deleteAccountData(owner)) fs.rmSync(jobDir(id), { recursive: true, force: true });
  await clearOwner();
  return Response.json({ ok: true });
}
