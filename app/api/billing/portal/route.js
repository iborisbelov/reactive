import { getOwner } from '@/lib/web/owner.mjs';
import { getUserByOwner, getSubscription } from '@/lib/web/auth.mjs';
import { stripe, appUrl } from '@/lib/web/stripe.mjs';

// POST → { url } of the Stripe Customer Portal (cancel, change card, invoices).
export async function POST() {
  const owner = await getOwner();
  if (!getUserByOwner(owner)) return Response.json({ error: 'Sign in first' }, { status: 401 });
  const sub = getSubscription(owner);
  if (!sub?.customer) return Response.json({ error: 'No subscription on this account' }, { status: 404 });
  try {
    const session = await stripe().billingPortal.sessions.create({ customer: sub.customer, return_url: `${appUrl()}/account` });
    return Response.json({ url: session.url });
  } catch (e) {
    console.error('[billing] portal:', e.message);
    return Response.json({ error: 'Billing portal is unavailable right now' }, { status: 503 });
  }
}
