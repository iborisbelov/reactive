'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const I = {
  plus: <path d="M12 5v14M5 12h14" />,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  card: <><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  store: <path d="M7 17L17 7M8 7h9v9" />,
};
const Icon = ({ d }) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
const LINKS = [['/dashboard#new', 'New conversion', I.plus], ['/dashboard', 'Projects', I.grid], ['/billing', 'Billing', I.card], ['/settings', 'Settings', I.user]];

export default function SideNav({ recent = [] }) {
  const path = usePathname();
  return (
    <nav className="side-nav" aria-label="Main">
      {LINKS.map(([href, label, d]) => (
        <a key={href} href={href} className={href === path ? 'on' : ''} title={label}><Icon d={d} /><span className="side-label">{label}</span></a>
      ))}
      <a href="https://reactive.to/guides/publish" className="side-ext" title="Publish to stores"><Icon d={I.store} /><span className="side-label">Publish to stores</span></a>
      {recent.length > 0 && <div className="side-recent">
        <span className="side-section">Recent</span>
        {recent.map(r => (
          <a key={r.id} href={`/job/${r.id}`} className={path === `/job/${r.id}` ? 'on' : ''} title={r.name}>
            <span className="side-recent-name">{r.name}</span>
            {r.status !== 'ready' && <span className={`side-dot ${r.status === 'failed' ? 'err' : ''}`} aria-label={r.status} />}
          </a>
        ))}
      </div>}
    </nav>
  );
}

// Phones: bottom tab bar, New conversion as the raised violet button in the middle.
const TABS = [['/dashboard', 'Projects', I.grid], ['/billing', 'Billing', I.card], null, ['/settings', 'Settings', I.user], ['https://reactive.to/guides/publish', 'Publish', I.store]];
export function TabBar() {
  const path = usePathname();
  useEffect(() => { // close the account menu on an outside click or Escape
    const close = e => document.querySelectorAll('details.side-account[open]').forEach(d => { if (e.type === 'keydown' ? e.key === 'Escape' : !d.contains(e.target)) d.open = false; });
    document.addEventListener('click', close); document.addEventListener('keydown', close);
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', close); };
  }, []);
  return (
    <nav className="tabbar" aria-label="Main">
      {TABS.map((t, i) => t ? (
        <a key={t[0]} href={t[0]} className={t[0] === path || (t[0] === '/dashboard' && path.startsWith('/job/')) ? 'on' : ''}><Icon d={t[2]} /><span>{t[1]}</span></a>
      ) : (
        <a key="new" href="/dashboard#new" className="tab-new" aria-label="New conversion"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></a>
      ))}
    </nav>
  );
}

// Collapses the desktop sidebar to an icon rail; remembered in a cookie so the server renders it the same way.
export function SideToggle({ mini }) {
  const toggle = () => {
    const root = document.querySelector('.console');
    const next = !root.classList.contains('mini');
    root.classList.toggle('mini', next);
    document.cookie = `side=${next ? 'mini' : 'full'}; path=/; max-age=31536000; samesite=lax`;
  };
  return (
    <button type="button" className="side-toggle" onClick={toggle} aria-label="Collapse or expand the sidebar" title="Collapse sidebar">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="4" width="18" height="16" /><path d="M9 4v16" /></svg>
    </button>
  );
}
