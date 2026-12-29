'use client';
import { useState } from 'react';

const STATUS = { ready: 'Ready', queued: 'Queued', processing: 'Converting', failed: 'Failed' };

export default function ProjectCard({ job }) {
  const [gone, setGone] = useState(false);
  const [error, setError] = useState('');
  if (gone) return null;
  async function remove() {
    if (!window.confirm(`Delete ${job.filename}? Its files and preview are removed for good.`)) return;
    const res = await fetch(`/api/jobs/${job.id}`, { method: 'DELETE' });
    if (res.ok) setGone(true); else setError((await res.json().catch(() => ({}))).error || 'Could not delete');
  }
  return (
    <li className="project-card">
      <a href={`/job/${job.id}`} className="project-card-link">
        <span className="project-card-name">{job.filename.replace(/\.zip$/i, '')}</span>
        <span className="project-card-meta"><span className={`dot ${job.status}`} aria-hidden="true" />{STATUS[job.status] || job.status} · {job.date}</span>
      </a>
      <button type="button" className="project-card-del" onClick={remove} aria-label={`Delete ${job.filename}`}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
      </button>
      {error && <span className="error">{error}</span>}
    </li>
  );
}
