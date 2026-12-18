import { redirect } from 'next/navigation';
import { getOwner } from '@/lib/web/owner.mjs';
import { getUserByOwner, getSubscription } from '@/lib/web/auth.mjs';
import { hasActiveSubscription } from '@/lib/db.mjs';
import { balance, CREDITS } from '@/lib/credits.mjs';
import PlanButton from '@/app/plan-button';
import { ManageButton } from '../settings/account-client';

export const metadata = { title: 'Billing · Reactive' };
const fmtDate = s => new Date(s * 1000).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

export default async function Billing({ searchParams }) {
  const owner = await getOwner();
  if (!getUserByOwner(owner)) redirect('/login');
  const { subscribed } = await searchParams;
  const sub = getSubscription(owner);
  const pro = hasActiveSubscription(owner);
  return (
    <div className="page">
      {subscribed && <div className="toast">Welcome to Pro. Every project is unlocked and your AI credits are added.</div>}
      <div className="page-head"><div><div className="eyebrow">Billing</div><h1 className="page-title">Plan & credits</h1></div></div>
      <div className="stat-row dash-stats billing-stats">
        <div className="stat"><b>{pro ? 'Pro' : 'Free'}</b><span>Plan</span></div>
        <div className="stat"><b>{balance(owner)}</b><span>AI credits left</span></div>
        <div className="stat"><b>{pro && sub?.current_period_end ? fmtDate(sub.current_period_end) : '—'}</b><span>{sub?.status === 'active' ? 'Renews' : 'Period ends'}</span></div>
      </div>
      <section className="settings">
        <div className="settings-head"><h2>{pro ? 'You are on Pro' : 'Upgrade to Pro'}</h2></div>
        {pro ? (
          <>
            <p className="account-line">Unlimited conversions and downloads, {CREDITS.proMonthly} AI credits every month ({CREDITS.proYearly} at once on yearly). Change card, switch monthly ↔ yearly, download invoices or cancel in the billing portal.</p>
            <ManageButton />
          </>
        ) : (
          <>
            <p className="account-line">Pro unlocks every project you convert and adds {CREDITS.proMonthly} AI edit credits each month. Or unlock a single project for $29 on its page.</p>
            <div className="btn-row">
              <PlanButton plan="pro" className="btn btn-primary">Pro · $36/month</PlanButton>
              <PlanButton plan="proYearly" className="btn btn-outline">$297/year · save 31%</PlanButton>
            </div>
            {sub?.customer && <div style={{ marginTop: 16 }}><ManageButton label="Invoices & billing history" secondary /></div>}
          </>
        )}
      </section>
      <section className="settings">
        <div className="settings-head"><h2>How AI credits work</h2></div>
        <ul className="methods">
          <li><span>A typical change (colors, text, layout, one component)</span><span className="label">1 credit</span></li>
          <li><span>A big change (new screen, several files)</span><span className="label">2–4 credits</span></li>
          <li><span>Undo an edit</span><span className="label">Free</span></li>
          <li><span>Signing up</span><span className="label">+{CREDITS.welcome} free</span></li>
        </ul>
      </section>
    </div>
  );
}
