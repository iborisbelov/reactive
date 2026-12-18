import { stripe, appUrl } from '@/lib/web/stripe.mjs';
import { fulfillSession } from '@/lib/web/fulfill.mjs';
import { getOwner, setOwner } from '@/lib/web/owner.mjs';

// Stripe success redirect. Fulfils right away so the user doesn't wait for the webhook.
export async function GET(req) {
  const id = new URL(req.url).searchParams.get('session_id');
  if (!id) return Response.redirect(appUrl(), 303);
  const session = await stripe().checkout.sessions.retrieve(id);
  const { jobId, owner } = await fulfillSession(session);
  // The paying email may belong to an existing account: switch this browser to it.
  if (owner && owner !== (await getOwner()) && session.metadata?.owner === (await getOwner())) await setOwner(owner);
  return Response.redirect(jobId ? `${appUrl()}/job/${jobId}?paid=1` : `${appUrl()}/billing?subscribed=1`, 303);
}
