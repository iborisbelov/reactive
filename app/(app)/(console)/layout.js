import { getOwner } from '@/lib/web/owner.mjs';
import { getUserByOwner } from '@/lib/web/auth.mjs';
import { ensureGrants, balance } from '@/lib/credits.mjs';
import { hasActiveSubscription } from '@/lib/db.mjs';
import { siteUrl } from '@/lib/web/urls.mjs';
import Wordmark from '@/app/wordmark';
import SideNav from './side-nav';

// App shell: sidebar with navigation, credits and the account; anonymous visitors (a project uploaded
// from the site) get a slim top bar with a sign-in link instead.
export default async function ConsoleLayout({ children }) {
  const owner = await getOwner();
  const user = getUserByOwner(owner);
  if (!user) {
    return (
      <div className="console anon">
        <header className="console-top"><a href={siteUrl()}><Wordmark small /></a><a className="btn btn-primary btn-sm" href="/login">Sign in</a></header>
        <main className="console-main">{children}</main>
      </div>
    );
  }
  ensureGrants(owner, { signedIn: true });
  const pro = hasActiveSubscription(owner);
  return (
    <div className="console">
      <aside className="sidebar">
        <a href="/dashboard" className="side-logo"><Wordmark small /></a>
        <SideNav />
        <div className="side-bottom">
          <div className="side-credits"><span className="label">AI credits</span><b>{balance(owner)}</b></div>
          <div className="side-plan"><span className={`badge ${pro ? 'ok' : ''}`}><span className="badge-dot" />{pro ? 'Pro' : 'Free'}</span>{!pro && <a href="/billing">Upgrade</a>}</div>
          <div className="side-user" title={user.email}>{user.name || user.email}</div>
          <form action="/api/auth/logout" method="post"><button className="text-btn" type="submit">Sign out</button></form>
        </div>
      </aside>
      <main className="console-main">{children}</main>
    </div>
  );
}
