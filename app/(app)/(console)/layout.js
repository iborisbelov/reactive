import { getOwner } from '@/lib/web/owner.mjs';
import { getUserByOwner, listJobs } from '@/lib/web/auth.mjs';
import { ensureGrants, balance, CREDITS } from '@/lib/credits.mjs';
import { hasActiveSubscription } from '@/lib/db.mjs';
import { siteUrl } from '@/lib/web/urls.mjs';
import Wordmark from '@/app/wordmark';
import { cookies } from 'next/headers';
import SideNav, { TabBar, SideToggle } from './side-nav';


// App shell in the "Assistant" layout: a quiet sidebar with recent projects like a chat history; the
// look is the site's own. Anonymous visitors (a project uploaded from the site) get a slim top bar.
export default async function ConsoleLayout({ children }) {
  const owner = await getOwner();
  const user = getUserByOwner(owner);
  if (!user) {
    return (
      <div className={'console anon'}>
        <header className="console-top"><a href={siteUrl()}><Wordmark small /></a><a className="btn btn-primary btn-sm" href="/login">Sign in</a></header>
        <main className="console-main">{children}</main>
      </div>
    );
  }
  ensureGrants(owner, { signedIn: true });
  const mini = (await cookies()).get('side')?.value === 'mini';
  const pro = hasActiveSubscription(owner);
  const recent = listJobs(owner).slice(0, 12).map(j => ({ id: j.id, name: j.filename.replace(/\.zip$/i, ''), status: j.status }));
  const name = user.name || user.email;
  const credits = balance(owner);
  const meter = Math.max(0, Math.min(100, Math.round(credits / (pro ? CREDITS.proMonthly : CREDITS.welcome) * 100)));
  return (
    <div className={mini ? 'console mini' : 'console'}>
      <aside className="sidebar">
        <div className="side-top"><a href="/dashboard" className="side-logo" aria-label="Reactive"><Wordmark small /></a><SideToggle /></div>
        <SideNav recent={recent} />
        <div className="side-credits-card">
          <div className="scc-row"><span className="label">AI credits</span><span>{credits}{pro ? '' : ` / ${CREDITS.welcome}`}</span></div>
          <div className="scc-bar" aria-hidden="true"><span style={{ width: `${meter}%` }} /></div>
          {pro ? <a className="btn btn-outline btn-sm btn-block" href="/billing">Pro · manage plan</a>
            : <a className="btn btn-primary btn-sm btn-block" href="/billing">Upgrade to Pro</a>}
        </div>
        <details className="side-account">
          <summary aria-label={`Account menu for ${user.email}`}>
            {user.picture
              ? <img className="side-avatar side-photo" src={user.picture} alt="" referrerPolicy="no-referrer" width="32" height="32" />
              : <span className="side-avatar" aria-hidden="true">{name.trim()[0].toUpperCase()}</span>}
            <span className="side-who">
              <span className="side-user">{user.name || user.email.split('@')[0]}</span>
              <span className="side-email">{user.email}</span>
            </span>
            <svg className="side-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M7 15l5-5 5 5" /></svg>
          </summary>
          <div className="side-menu-pop">
            <div className="side-menu-head">{user.email}<span>{pro ? 'Pro' : 'Free'} · {credits} credits</span></div>
            <a href="/settings">Settings</a>
            <a href="/billing">{pro ? 'Billing' : 'Upgrade to Pro'}</a>
            <a href="mailto:support@reactive.to">Support</a>
            <form action="/api/auth/logout" method="post"><button type="submit">Sign out</button></form>
          </div>
        </details>
      </aside>
      <main className="console-main">{children}</main>
      <TabBar />
    </div>
  );
}
