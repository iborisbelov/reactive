'use client';
import { useState } from 'react';

// Starts a Stripe Checkout session and redirects to it.
export default function PlanButton({ plan, jobId, className, children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function go() {
    setBusy(true); setError('');
    try {
      const res = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ plan, jobId }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error || 'Checkout is unavailable right now');
      window.location.href = data.url;
    } catch (e) { setError(e.message); setBusy(false); }
  }
  return (
    <>
      <button className={className} onClick={go} disabled={busy}>{busy ? 'Redirecting…' : children}</button>
      {error && <div className="error">{error}</div>}
    </>
  );
}
