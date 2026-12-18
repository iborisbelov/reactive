import { db, setJob, getJob } from '@/lib/db.mjs';
import { stripe, periodEnd } from '@/lib/web/stripe.mjs';
import { linkEmailToOwner } from '@/lib/web/auth.mjs';

// Idempotent: called from both the success redirect and the webhook.
export async function fulfillSession(session) {
  // The checkout email becomes (or joins) an account, so the purchase is recoverable on any device.
  const owner = linkEmailToOwner(session.customer_details?.email, session.metadata?.owner || session.client_reference_id);
  if (session.mode === 'payment' && session.payment_status === 'paid') {
    const job = getJob(session.metadata?.jobId);
    if (job) setJob(job.id, { paid: 1 });
    return { jobId: job?.id, owner };
  }
  if (session.mode === 'subscription' && session.subscription) {
    const sub = typeof session.subscription === 'string' ? await stripe().subscriptions.retrieve(session.subscription) : session.subscription;
    upsertSubscription(sub, owner);
    return { jobId: session.metadata?.jobId || null, owner };
  }
  return {};
}

export function upsertSubscription(sub, owner) {
  owner ||= sub.metadata?.owner;
  if (!owner) return;
  db.prepare(`INSERT INTO subscriptions (id, owner, customer, status, current_period_end) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET status = excluded.status, current_period_end = excluded.current_period_end`)
    .run(sub.id, owner, typeof sub.customer === 'string' ? sub.customer : sub.customer?.id, sub.status, periodEnd(sub));
}
