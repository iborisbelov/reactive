'use client';
import { useEffect, useRef, useState } from 'react';

// "⋯" next to the project title: rename, download, phone preview, delete.
export default function ProjectMenu({ id, name, unlocked, onRename }) {
  const ref = useRef(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const close = e => { const d = ref.current; if (d?.open && (e.type === 'keydown' ? e.key === 'Escape' : !d.contains(e.target))) d.open = false; };
    document.addEventListener('click', close); document.addEventListener('keydown', close);
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', close); };
  }, []);
  const shut = () => { if (ref.current) ref.current.open = false; };

  async function rename() {
    shut();
    const next = window.prompt('Project name', name);
    if (next == null || !next.trim() || next.trim() === name) return;
    const res = await fetch(`/api/jobs/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: next }) });
    const data = await res.json();
    if (!res.ok) return setError(data.error || 'Could not rename');
    onRename(data.name);
  }
  async function remove() {
    shut();
    if (!window.confirm(`Delete “${name}”? Its files, preview and AI edit history are removed for good.`)) return;
    const res = await fetch(`/api/jobs/${id}`, { method: 'DELETE' });
    if (res.ok) return window.location.assign('/dashboard');
    setError((await res.json()).error || 'Could not delete');
  }
  const phone = () => { shut(); document.getElementById('phone')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); };

  return (
    <div className="project-menu-wrap">
      <details className="project-menu" ref={ref}>
        <summary aria-label="Project actions" title="Project actions">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.9" /><circle cx="12" cy="12" r="1.9" /><circle cx="19" cy="12" r="1.9" /></svg>
        </summary>
        <div className="project-menu-pop" role="menu">
          <button type="button" role="menuitem" onClick={rename}>Rename</button>
          {unlocked && <a role="menuitem" href={`/api/jobs/${id}/download`}>Download .zip</a>}
          <button type="button" role="menuitem" onClick={phone}>Open on phone</button>
          <a role="menuitem" href="/dashboard#new">Convert another project</a>
          <button type="button" role="menuitem" className="danger" onClick={remove}>Delete project</button>
        </div>
      </details>
      {error && <div className="error">{error}</div>}
    </div>
  );
}
