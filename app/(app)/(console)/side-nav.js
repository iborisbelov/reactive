'use client';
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
        <a key={href} href={href} className={href === path ? 'on' : ''}><Icon d={d} />{label}</a>
      ))}
      <a href="https://reactive.to/guides/publish" className="side-ext"><Icon d={I.store} />Publish to stores</a>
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
