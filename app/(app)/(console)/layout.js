import { getOwner } from '@/lib/web/owner.mjs';
import { getUserByOwner, listJobs } from '@/lib/web/auth.mjs';
import { ensureGrants, balance } from '@/lib/credits.mjs';
import { hasActiveSubscription } from '@/lib/db.mjs';
import { siteUrl } from '@/lib/web/urls.mjs';
import Wordmark from '@/app/wordmark';
import SideNav from './side-nav';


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
  const pro = hasActiveSubscription(owner);
  const recent = listJobs(owner).slice(0, 12).map(j => ({ id: j.id, name: j.filename.replace(/\.zip$/i, ''), status: j.status }));
  const name = user.name || user.email;
  return (
    <div className={'console'}>
      <aside className="sidebar">
        <a href="/dashboard" className="side-logo"><Wordmark small /></a>
        <SideNav recent={recent} />
        <div className="side-bottom">
          {user.picture
            ? <img className="side-avatar side-photo" src={user.picture} alt="" referrerPolicy="no-referrer" width="32" height="32" />
            : <div className="side-avatar" aria-hidden="true">{name.trim()[0].toUpperCase()}</div>}
          <div className="side-who">
            <span className="side-user" title={user.email}>{name}</span>
            <span className="side-meta">{pro ? 'Pro' : 'Free'} · {balance(owner)} credits</span>
          </div>
          {!pro && <a className="side-upgrade" href="/billing">Upgrade</a>}
          <form action="/api/auth/logout" method="post" className="side-out"><button className="text-btn" type="submit">Sign out</button></form>
        </div>
      </aside>
      <main className="console-main">{children}</main>
    </div>
  );
}
