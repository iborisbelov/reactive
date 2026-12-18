import { db } from '@/lib/db.mjs';
import { stripe } from '@/lib/web/stripe.mjs';
import { fulfillSession, upsertSubscription } from '@/lib/web/fulfill.mjs';

export async function POST(req) {
  const body = await req.text();
  let event;
  try {
    event = stripe().webhooks.constructEvent(body, req.headers.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET);
  } catch (e) {
    return new Response(`Webhook signature error: ${e.message}`, { status: 400 });
  }
  if (db.prepare('INSERT OR IGNORE INTO stripe_events (id) VALUES (?)').run(event.id).changes === 0) return Response.json({ duplicate: true });

  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
      await fulfillSession(event.data.object);
      break;
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
      upsertSubscription(event.data.object);
      break;
  }
  return Response.json({ received: true });
}
