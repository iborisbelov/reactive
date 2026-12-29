import { getOwner } from '@/lib/web/owner.mjs';
import { listJobs } from '@/lib/db.mjs';
import { siteUrl } from '@/lib/web/urls.mjs';
import { REPO_URL } from '@/lib/web/seo.mjs';
import Composer from '@/app/composer';
import ProjectCard from './project-card';

export const metadata = { title: 'Projects' };
const fmtDate = s => new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export default async function Dashboard() {
  const jobs = listJobs(await getOwner());
  const title = `What are we converting ${jobs.length ? 'next' : 'today'}?`;
  return (
    <div className="app-home">
      <h1 className="home-title" style={{ '--len': title.length }}>{title}</h1>
      <Composer />
      <div className="home-chips">
        <a href={`${siteUrl()}/guides/publish`}>Publish to App Store &amp; Google Play</a>
        <a href={`${REPO_URL}/issues`}>Report a bad conversion</a>
      </div>
      <section className="home-projects" aria-labelledby="projects-h">
        <h2 id="projects-h" className="home-section">Your projects{jobs.length ? ` · ${jobs.length}` : ''}</h2>
        {jobs.length ? (
          <ul className="project-cards">
            {jobs.map(j => <ProjectCard key={j.id} job={{ ...j, date: fmtDate(j.created_at) }} />)}
          </ul>
        ) : <p className="muted">No projects yet. Your conversions will show up here.</p>}
        <p className="muted small">Projects are tied to this browser’s cookie. Download the ones you want to keep before clearing it.</p>
      </section>
    </div>
  );
}
