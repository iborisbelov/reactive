'use client';
import { useState } from 'react';
import PlanButton from '@/app/plan-button';

// Pro card with a monthly / yearly switch.
export default function ProPlan() {
  const [yearly, setYearly] = useState(false);
  return (
    <div className="plan featured">
      <div className="plan-top">
        <div className="plan-name">Pro</div>
        <div className="period-switch" role="radiogroup" aria-label="Billing period">
          <button type="button" role="radio" aria-checked={!yearly} className={!yearly ? 'on' : ''} onClick={() => setYearly(false)}>Monthly</button>
          <button type="button" role="radio" aria-checked={yearly} className={yearly ? 'on' : ''} onClick={() => setYearly(true)}>Yearly −31%</button>
        </div>
      </div>
      <div className="plan-price">{yearly ? '$297' : '$36'}<small> {yearly ? '/year' : '/month'}</small></div>
      <div className="muted small">{yearly ? 'That is $24.75 a month, billed yearly' : 'Billed monthly, cancel anytime'}</div>
      <ul><li>Unlimited conversions and downloads</li><li>Every project unlocked</li><li>Account on every device</li><li>Manage or cancel in one click</li></ul>
      <PlanButton plan={yearly ? 'proYearly' : 'pro'} className="btn btn-primary btn-block">{yearly ? 'Start Pro yearly' : 'Start Pro'}</PlanButton>
    </div>
  );
}
