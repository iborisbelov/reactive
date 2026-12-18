import { getOwner } from '@/lib/web/owner.mjs';
import { getUserByOwner } from '@/lib/web/auth.mjs';
import { hasActiveSubscription } from '@/lib/db.mjs';
import { googleConfigured } from '@/lib/web/google.mjs';
import { NameForm, EmailsToggle, SignOutAll, DeleteAccount } from './account-client';
import { redirect } from 'next/navigation';

export const metadata = { title: 'Settings · Reactive' };

const fmtDate = s => new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });


export default async function Settings() {
  const owner = await getOwner();
  const user = getUserByOwner(owner);
  if (!user) redirect('/login');
  const active = hasActiveSubscription(owner);
  return (
    <div className="page">
      <div className="page-head"><div><div className="eyebrow">Settings</div><h1 className="page-title">Account settings</h1></div></div>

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
          <li><span>Google</span>{user.google ? <span className="label">Connected</span> : googleConfigured() ? <a className="btn-link" href="/api/auth/google">Connect</a> : <span className="label">Not available</span>}</li>
        </ul>
      </section>

      <section className="settings" id="notifications">
        <div className="settings-head"><h2>Notifications</h2></div>
        <p className="account-line">Sign-in links and receipts are always sent.</p>
        <EmailsToggle initial={!!user.product_emails} />
      </section>

      <section className="settings" id="security">
        <div className="settings-head"><h2>Security</h2></div>
        <div className="btn-row">
          <form action="/api/auth/logout" method="post"><button className="btn btn-outline" type="submit">Sign out</button></form>
          <SignOutAll />
        </div>
      </section>

      <section className="settings" id="data">
        <div className="settings-head"><h2>Data & privacy</h2></div>
        <p className="account-line">Download everything we store about your account, or delete it.</p>
        <div className="btn-row"><a className="btn btn-outline" href="/api/account/export">Download my data</a></div>
        <DeleteAccount email={user.email} hasSubscription={active} />
      </section>
    </div>
  );
}
