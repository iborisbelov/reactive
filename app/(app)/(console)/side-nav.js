'use client';
import { usePathname } from 'next/navigation';

const LINKS = [['/dashboard', 'Projects'], ['/dashboard#new', 'New conversion'], ['/billing', 'Billing'], ['/settings', 'Settings']];

export default function SideNav() {
  const path = usePathname();
  return (
    <nav className="side-nav">
      {LINKS.map(([href, label]) => {
        const on = href === path || (href === '/dashboard' && path.startsWith('/job/'));
        return <a key={href} href={href} className={on ? 'on' : ''}>{label}</a>;
      })}
      <a href="https://reactive.to/guides/publish" className="side-ext">Publish to stores ↗</a>
    </nav>
  );
}
