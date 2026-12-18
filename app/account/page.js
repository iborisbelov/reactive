import { getOwner } from '@/lib/web/owner.mjs';
import { getUserByOwner, getSubscription, listJobs } from '@/lib/web/auth.mjs';
import { hasActiveSubscription } from '@/lib/db.mjs';
import { googleConfigured } from '@/lib/web/google.mjs';
import { LoginForm, ManageButton, NameForm, EmailsToggle, ProjectRow, SignOutAll, DeleteAccount } from './account-client';
import PlanButton from '../plan-button';

export const metadata = { title: 'Account · reactive.to' };

const fmtDate = s => new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
const ERRORS = {
  link: 'That link has expired or was already used. Request a new one.',
  google: 'Google sign-in did not complete. Try again or use an email link.',
  'google-off': 'Google sign-in is not configured on this server yet. Use an email link.',
};

function GoogleButton() {
  return (
    <a className="btn btn-secondary btn-block google-btn" href="/api/auth/google">
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
      Continue with Google
    </a>
  );
}

export default async function Account({ searchParams }) {
  const { error, welcome } = await searchParams;
  const owner = await getOwner();
  const user = getUserByOwner(owner);

  if (!user) {
    return (
      <main className="container account">
        <div className="account-grid">
          <div>
            <div className="eyebrow">Account</div>
            <h1 className="h2">Sign in to reactive.to.</h1>
            <p className="section-lead">No password. Your projects and Pro subscription follow you to any device.</p>
          </div>
          <div className="card card-body">
            {ERRORS[error] && <div className="error" style={{ marginTop: 0, marginBottom: 16 }}>{ERRORS[error]}</div>}
            {googleConfigured() && <><GoogleButton /><div className="or"><span>or</span></div></>}
            <LoginForm />
            <p className="fine">By continuing you agree to the <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>.</p>
          </div>
        </div>
      </main>
    );
  }

  const sub = getSubscription(owner);
  const active = hasActiveSubscription(owner);
  const jobs = listJobs(owner);
  return (
    <main className="container account">
      {welcome && <div className="toast">You're signed in as {user.email}.</div>}
      <div className="eyebrow">Account</div>
      <h1 className="h2">{user.name || user.email}</h1>

      <nav className="account-nav" aria-label="Account sections">
        <a href="#plan">Plan & billing</a><a href="#profile">Profile</a><a href="#projects">Projects</a><a href="#notifications">Notifications</a><a href="#security">Security</a><a href="#data">Data & privacy</a>
      </nav>

      <section className="settings" id="plan">
        <div className="settings-head"><h2>Plan & billing</h2><span className={`badge ${active ? 'ok' : ''}`}><span className="badge-dot" />{active ? 'Pro' : 'Free'}</span></div>
        {active ? (
          <>
            <p className="account-line">Unlimited conversions and downloads.{sub?.current_period_end ? ` ${sub.status === 'active' ? 'Renews' : 'Ends'} on ${fmtDate(sub.current_period_end * 1000)}.` : ''}</p>
            <p className="account-line">Change card, switch between monthly and yearly, download invoices or cancel in the billing portal.</p>
            <ManageButton />
          </>
        ) : (
          <>
            <p className="account-line">Preview is free. Unlock a single project for $9, or go Pro for unlimited downloads.</p>
            <div className="btn-row">
              <PlanButton plan="pro" className="btn btn-primary">Pro · $36/month</PlanButton>
              <PlanButton plan="proYearly" className="btn btn-secondary">$297/year · save 31%</PlanButton>
            </div>
            {sub?.customer && <div style={{ marginTop: 16 }}><ManageButton label="Invoices & billing history" secondary /></div>}
          </>
        )}
      </section>

      <section className="settings" id="profile">
        <div className="settings-head"><h2>Profile</h2></div>
        <div className="settings-grid">
          <div><div className="label">Email</div><p className="account-line">{user.email}</p></div>
          <div><div className="label">Member since</div><p className="account-line">{fmtDate(user.created_at)}</p></div>
        </div>
        <NameForm initial={user.name || ''} />
        <div className="label" style={{ marginTop: 24 }}>Sign-in methods</div>
        <ul className="methods">
          <li><span>Email link</span><span className="label">{user.email_link ? 'Used' : 'Available'}</span></li>
          <li><span>Google</span>{user.google ? <span className="label">Connected</span> : googleConfigured() ? <a className="btn-link" href="/api/auth/google">Connect</a> : <span className="label">Not configured</span>}</li>
        </ul>
      </section>

      <section className="settings" id="projects">
        <div className="settings-head"><h2>Projects</h2><span className="label">{jobs.length} total</span></div>
        {jobs.length ? (
          <ul className="projects">{jobs.map(j => <ProjectRow key={j.id} job={{ ...j, date: fmtDate(j.created_at), unlocked: active || !!j.paid }} />)}</ul>
        ) : <p className="account-line">No projects yet. <a className="btn-link" href="/#upload">Convert one</a></p>}
      </section>

      <section className="settings" id="notifications">
        <div className="settings-head"><h2>Notifications</h2></div>
        <p className="account-line">Sign-in links and receipts are always sent.</p>
        <EmailsToggle initial={!!user.product_emails} />
      </section>

      <section className="settings" id="security">
        <div className="settings-head"><h2>Security</h2></div>
        <div className="btn-row">
          <form action="/api/auth/logout" method="post"><button className="btn btn-secondary" type="submit">Sign out</button></form>
          <SignOutAll />
        </div>
      </section>

      <section className="settings" id="data">
        <div className="settings-head"><h2>Data & privacy</h2></div>
        <p className="account-line">Download everything we store about your account, or delete it. Read the <a className="btn-link" href="/privacy">Privacy Policy</a>.</p>
        <div className="btn-row"><a className="btn btn-secondary" href="/api/account/export">Download my data</a></div>
        <DeleteAccount email={user.email} hasSubscription={active} />
      </section>
    </main>
  );
}
