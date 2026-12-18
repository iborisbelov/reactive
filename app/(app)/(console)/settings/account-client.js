'use client';
import { useState } from 'react';

export function LoginForm() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState({ status: 'idle' });
  async function submit(e) {
    e.preventDefault();
    setState({ status: 'sending' });
    const res = await fetch('/api/auth/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
    const data = await res.json().catch(() => ({}));
    setState(res.ok ? { status: 'sent', devLink: data.devLink } : { status: 'error', error: data.error || 'Something went wrong' });
  }
  if (state.status === 'sent') {
    return (
      <div>
        <div className="eyebrow" style={{ marginBottom: 8 }}>Check your inbox</div>
        <p className="account-line">We sent a sign-in link to <b>{email}</b>. It works once and expires in 15 minutes.</p>
        {state.devLink && <p className="dev-link"><span className="label">Dev mode, no email provider:</span> <a href={state.devLink}>Open the sign-in link ↗</a></p>}
        <button className="btn-link" type="button" onClick={() => setState({ status: 'idle' })}>Use another email</button>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="login-form">
      <label className="label" htmlFor="email">Email</label>
      <input id="email" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" />
      <button className="btn btn-primary btn-block" type="submit" disabled={state.status === 'sending'}>{state.status === 'sending' ? 'Sending…' : 'Email me a sign-in link'}</button>
      {state.status === 'error' && <div className="error">{state.error}</div>}
    </form>
  );
}

export function ManageButton({ label = 'Manage subscription', secondary = false }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function go() {
    setBusy(true); setError('');
    const res = await fetch('/api/billing/portal', { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.url) window.location.href = data.url;
    else { setError(data.error || 'Billing portal is unavailable right now'); setBusy(false); }
  }
  return (
    <>
      <button className={`btn ${secondary ? 'btn-secondary' : 'btn-primary'}`} onClick={go} disabled={busy}>{busy ? 'Opening…' : label}</button>
      {error && <div className="error">{error}</div>}
    </>
  );
}

const json = (url, method, body) => fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }).then(async r => ({ ok: r.ok, data: await r.json().catch(() => ({})) }));

export function NameForm({ initial }) {
  const [name, setName] = useState(initial);
  const [state, setState] = useState('');
  async function save(e) {
    e.preventDefault();
    setState('saving');
    const r = await json('/api/account', 'PATCH', { name });
    setState(r.ok ? 'saved' : 'error');
  }
  return (
    <form className="inline-form" onSubmit={save}>
      <label className="label" htmlFor="name">Name</label>
      <div className="inline-row">
        <input id="name" value={name} maxLength={80} onChange={e => { setName(e.target.value); setState(''); }} placeholder="Your name" />
        <button className="btn btn-secondary" type="submit" disabled={state === 'saving'}>{state === 'saved' ? 'Saved' : 'Save'}</button>
      </div>
      {state === 'error' && <div className="error">Could not save, try again.</div>}
    </form>
  );
}

export function EmailsToggle({ initial }) {
  const [on, setOn] = useState(initial);
  async function toggle() {
    const next = !on;
    setOn(next);
    const r = await json('/api/account', 'PATCH', { productEmails: next });
    if (!r.ok) setOn(!next);
  }
  return (
    <label className="switch-row">
      <span>Product updates and tips (at most once a month)</span>
      <button type="button" role="switch" aria-checked={on} className={`switch${on ? ' on' : ''}`} onClick={toggle}><i /></button>
    </label>
  );
}

export function ProjectRow({ job }) {
  const [gone, setGone] = useState(false);
  const [error, setError] = useState('');
  if (gone) return null;
  async function remove() {
    if (!window.confirm(`Delete ${job.filename}? Its files and preview are removed for good.`)) return;
    const r = await json(`/api/jobs/${job.id}`, 'DELETE');
    if (r.ok) setGone(true); else setError(r.data.error || 'Could not delete');
  }
  return (
    <li>
      <a href={`/job/${job.id}`} className="project-name">{job.filename.replace(/\.zip$/i, '')}</a>
      <span className="label">{job.date}</span>
      <span className="label">{job.status === 'ready' ? (job.unlocked ? 'Unlocked' : 'Preview') : job.status}</span>
      <button type="button" className="text-btn" onClick={remove}>Delete</button>
      {error && <span className="error">{error}</span>}
    </li>
  );
}

export function SignOutAll() {
  const [done, setDone] = useState(false);
  async function go() {
    if (!window.confirm('Sign out on every other device? This browser stays signed in.')) return;
    const r = await json('/api/account/signout-all', 'POST');
    setDone(r.ok);
  }
  return <button type="button" className="btn btn-secondary" onClick={go} disabled={done}>{done ? 'Other devices signed out' : 'Sign out everywhere else'}</button>;
}

export function DeleteAccount({ email, hasSubscription }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState('');
  const [state, setState] = useState({});
  async function del(e) {
    e.preventDefault();
    setState({ busy: true });
    const r = await json('/api/account/delete', 'POST', { confirm });
    if (r.ok) window.location.href = '/login';
    else setState({ error: r.data.error || 'Could not delete the account' });
  }
  if (!open) return <button type="button" className="text-btn danger" onClick={() => setOpen(true)}>Delete account…</button>;
  return (
    <form className="danger-box" onSubmit={del}>
      <b>Delete account</b>
      <p>This removes your account and all projects. {hasSubscription ? 'Your Pro subscription is cancelled immediately, without a refund for the rest of the period. ' : ''}It can't be undone.</p>
      <label className="label" htmlFor="confirm-del">Type {email} to confirm</label>
      <input id="confirm-del" value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="off" />
      <div className="btn-row">
        <button className="btn btn-primary danger-btn" type="submit" disabled={state.busy || confirm.trim().toLowerCase() !== email}>Delete account</button>
        <button className="btn btn-secondary" type="button" onClick={() => setOpen(false)}>Cancel</button>
      </div>
      {state.error && <div className="error">{state.error}</div>}
    </form>
  );
}

const STATUS = { ready: 'Ready', queued: 'Queued', processing: 'Converting', failed: 'Failed' };
export function ProjectCard({ job }) {
  const [gone, setGone] = useState(false);
  const [error, setError] = useState('');
  if (gone) return null;
  async function remove() {
    if (!window.confirm(`Delete ${job.filename}? Its files and preview are removed for good.`)) return;
    const r = await json(`/api/jobs/${job.id}`, 'DELETE');
    if (r.ok) setGone(true); else setError(r.data.error || 'Could not delete');
  }
  const state = job.status === 'ready' ? (job.unlocked ? 'Unlocked' : 'Preview') : (STATUS[job.status] || job.status);
  return (
    <li className="project-card">
      <a href={`/job/${job.id}`} className="project-card-link">
        <span className="project-card-name">{job.filename.replace(/\.zip$/i, '')}</span>
        <span className="project-card-meta"><span className={`dot ${job.status}`} aria-hidden="true" />{state} · {job.date}</span>
      </a>
      <button type="button" className="project-card-del" onClick={remove} aria-label={`Delete ${job.filename}`}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
      </button>
      {error && <span className="error">{error}</span>}
    </li>
  );
}
