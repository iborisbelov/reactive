import { getJob } from '@/lib/db.mjs';
import { getOwner } from '@/lib/web/owner.mjs';
import { getUserByOwner } from '@/lib/web/auth.mjs';
import { stripe, PRICES, appUrl } from '@/lib/web/stripe.mjs';

// POST { jobId, plan: 'oneOff' | 'pro' | 'proYearly' } -> { url } of a Stripe Checkout session.
export async function POST(req) {
  const owner = await getOwner({ create: true });
  const { jobId, plan } = await req.json();
  const job = jobId ? getJob(jobId) : null;
  if (plan === 'oneOff' && (!job || job.status !== 'ready')) return Response.json({ error: 'Project is not ready' }, { status: 400 });

  const back = job ? `${appUrl()}/job/${job.id}` : `${appUrl()}/#pricing`;
  const common = {
    client_reference_id: owner,
    metadata: { owner, jobId: job?.id || '' },
    success_url: `${appUrl()}/api/checkout/confirm?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: back,
    allow_promotion_codes: true,
    ...(getUserByOwner(owner) ? { customer_email: getUserByOwner(owner).email } : {}),
  };
  const sub = plan === 'pro' || plan === 'proYearly' ? PRICES[plan] : null;
  const session = sub
    ? await stripe().checkout.sessions.create({
        ...common, mode: 'subscription',
        line_items: [lineItem(plan === 'proYearly' ? process.env.STRIPE_PRICE_PRO_YEARLY : process.env.STRIPE_PRICE_PRO, { currency: 'usd', unit_amount: sub.amount, recurring: { interval: sub.interval }, product_data: { name: `reactive.to ${sub.label} — unlimited conversions` } })],
        subscription_data: { metadata: { owner } },
      })
    : await stripe().checkout.sessions.create({
        ...common, mode: 'payment',
        line_items: [lineItem(process.env.STRIPE_PRICE_ONE_OFF, { currency: 'usd', unit_amount: PRICES.oneOff.amount, product_data: { name: `React Native project: ${job.filename}` } })],
      });
  return Response.json({ url: session.url });
}

const lineItem = (priceId, priceData) => (priceId ? { quantity: 1, price: priceId } : { quantity: 1, price_data: priceData });
