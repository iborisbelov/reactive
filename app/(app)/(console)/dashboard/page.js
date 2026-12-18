import { redirect } from 'next/navigation';
import { getOwner } from '@/lib/web/owner.mjs';
import { getUserByOwner, listJobs } from '@/lib/web/auth.mjs';
import { hasActiveSubscription } from '@/lib/db.mjs';
import { balance } from '@/lib/credits.mjs';
import Uploader from '@/app/uploader';
import { ProjectRow } from '../settings/account-client';

export const metadata = { title: 'Projects · Reactive' };
const fmtDate = s => new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

export default async function Dashboard({ searchParams }) {
  const owner = await getOwner();
  const user = getUserByOwner(owner);
  if (!user) redirect('/login');
  const { welcome } = await searchParams;
  const jobs = listJobs(owner);
  const pro = hasActiveSubscription(owner);
  const ready = jobs.filter(j => j.status === 'ready').length;
  return (
    <div className="page">
      {welcome && <div className="toast">Signed in as {user.email}.</div>}
      <div className="page-head">
        <div><div className="eyebrow">Dashboard</div><h1 className="page-title">Hi{user.name ? `, ${user.name.split(' ')[0]}` : ''}.</h1></div>
        <a href="#new" className="btn btn-primary">New conversion</a>
      </div>
      <div className="stat-row dash-stats">
        <div className="stat"><b>{jobs.length}</b><span>Projects</span></div>
        <div className="stat"><b>{ready}</b><span>Converted</span></div>
        <div className="stat"><b>{balance(owner)}</b><span>AI credits</span></div>
        <div className="stat"><b>{pro ? 'Pro' : 'Free'}</b><span>Plan</span></div>
      </div>
      <section className="dash-grid">
        <div className="card">
          <div className="card-head"><b>Your projects</b><span className="label">{jobs.length} total</span></div>
          <div className="card-body">
            {jobs.length ? <ul className="projects">{jobs.map(j => <ProjectRow key={j.id} job={{ ...j, date: fmtDate(j.created_at), unlocked: pro || !!j.paid }} />)}</ul>
              : <p className="muted">No projects yet. Upload your first React app on the right.</p>}
          </div>
        </div>
        <div id="new"><Uploader /></div>
      </section>
    </div>
  );
}
