import Stripe from 'stripe';

export const PRICES = {
  oneOff: { label: 'Single project', amount: 2900, display: '$29' },                       // one-time, per project
  pro: { label: 'Pro', amount: 3600, display: '$36', per: '/month', interval: 'month' },  // subscription, unlimited downloads
  proYearly: { label: 'Pro yearly', amount: 29700, display: '$297', per: '/year', interval: 'year', monthly: '$24.75' },
};

let client;
export function stripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error('STRIPE_SECRET_KEY is not set');
  return (client ||= new Stripe(process.env.STRIPE_SECRET_KEY));
}

export { appUrl, siteUrl } from './urls.mjs';

export function periodEnd(sub) {
  return sub.current_period_end ?? sub.items?.data?.[0]?.current_period_end ?? null;
}
