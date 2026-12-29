import { getOwner } from '@/lib/web/owner.mjs';
import { listJobs } from '@/lib/db.mjs';
import { siteUrl } from '@/lib/web/urls.mjs';
import Wordmark from '@/app/wordmark';
import GitHubStar from '@/app/github-star';
import { cookies } from 'next/headers';
import SideNav, { TabBar, SideToggle } from './side-nav';

// App shell in the "Assistant" layout: a quiet sidebar with recent projects like a chat history; the
// look is the site's own. Browsers without projects (a shared link, a first visit) get a slim top bar.
export default async function ConsoleLayout({ children }) {
  const jobs = listJobs(await getOwner());
  const site = siteUrl();
  if (!jobs.length) {
    return (
      <div className="console anon">
        <header className="console-top"><a href={site} aria-label="reactive.to home"><Wordmark small /></a><GitHubStar /></header>
        <main className="console-main">{children}</main>
      </div>
    );
  }
  const mini = (await cookies()).get('side')?.value === 'mini';
  const recent = jobs.slice(0, 12).map(j => ({ id: j.id, name: j.filename.replace(/\.zip$/i, ''), status: j.status }));
  return (
    <div className={mini ? 'console mini' : 'console'}>
      <aside className="sidebar">
        <div className="side-top"><a href={site} className="side-logo" aria-label="reactive.to home"><Wordmark small /></a><SideToggle /></div>
        <SideNav recent={recent} site={site} />
        <div className="side-open">
          <p>Free and open source. Stars help others find it.</p>
          <GitHubStar />
        </div>
      </aside>
      <main className="console-main">{children}</main>
      <TabBar site={site} />
    </div>
  );
}
