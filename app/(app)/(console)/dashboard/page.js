import { redirect } from 'next/navigation';
import { getOwner } from '@/lib/web/owner.mjs';
import { getUserByOwner, listJobs } from '@/lib/web/auth.mjs';
import { hasActiveSubscription } from '@/lib/db.mjs';
import Composer from '@/app/composer';
import { ProjectCard } from '../settings/account-client';

export const metadata = { title: 'Projects' };
const fmtDate = s => new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export default async function Dashboard({ searchParams }) {
  const owner = await getOwner();
  const user = getUserByOwner(owner);
  if (!user) redirect('/login');
  const { welcome } = await searchParams;
  const jobs = listJobs(owner);
  const pro = hasActiveSubscription(owner);
  const first = user.name ? user.name.split(' ')[0] : '';
  const title = `What are we converting ${jobs.length ? 'next' : 'today'}${first ? `, ${first}` : ''}?`;
  return (
    <div className="app-home">
      {welcome && <div className="toast">Signed in as {user.email}.</div>}
      <h1 className="home-title" style={{ '--len': title.length }}>{title}</h1>
      <Composer />
      <div className="home-chips">
        <a href="https://reactive.to/guides/publish">Publish to App Store &amp; Google Play</a>
        <a href="/billing">{pro ? 'Manage Pro' : 'Pro · unlimited downloads'}</a>
        <a href="/settings">Account settings</a>
      </div>
      <section className="home-projects" aria-labelledby="projects-h">
        <h2 id="projects-h" className="home-section">Your projects{jobs.length ? ` · ${jobs.length}` : ''}</h2>
        {jobs.length ? (
          <ul className="project-cards">
            {jobs.map(j => <ProjectCard key={j.id} job={{ ...j, date: fmtDate(j.created_at), unlocked: pro || !!j.paid }} />)}
          </ul>
        ) : <p className="muted">No projects yet. Your conversions will show up here.</p>}
      </section>
    </div>
  );
}
