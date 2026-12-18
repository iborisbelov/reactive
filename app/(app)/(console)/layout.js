import { Inter, Source_Serif_4 } from 'next/font/google';
import { getOwner } from '@/lib/web/owner.mjs';
import { getUserByOwner, listJobs } from '@/lib/web/auth.mjs';
import { ensureGrants, balance } from '@/lib/credits.mjs';
import { hasActiveSubscription } from '@/lib/db.mjs';
import { siteUrl } from '@/lib/web/urls.mjs';
import Wordmark from '@/app/wordmark';
import SideNav from './side-nav';

const inter = Inter({ subsets: ['latin'], variable: '--font-ui' });
const serif = Source_Serif_4({ subsets: ['latin'], variable: '--font-serif' });

// App shell in the "Assistant" style: warm paper, a quiet sidebar with recent projects like a chat
// history, serif headings. Anonymous visitors (a project uploaded from the site) get a slim top bar.
export default async function ConsoleLayout({ children }) {
  const owner = await getOwner();
  const user = getUserByOwner(owner);
  const fonts = `${inter.variable} ${serif.variable}`;
  if (!user) {
    return (
      <div className={`console anon ${fonts}`}>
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
    <div className={`console ${fonts}`}>
      <aside className="sidebar">
        <a href="/dashboard" className="side-logo"><Wordmark small /></a>
        <SideNav recent={recent} />
        <div className="side-bottom">
          <div className="side-avatar" aria-hidden="true">{name.trim()[0].toUpperCase()}</div>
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
