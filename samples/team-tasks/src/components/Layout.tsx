import { NavLink, Outlet } from 'react-router-dom';
import { LayoutGrid, Users } from 'lucide-react';
import { cn } from '../lib/utils';

const links = [
  { to: '/', label: 'Board', icon: LayoutGrid },
  { to: '/team', label: 'Team', icon: Users },
];

export default function Layout() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
        <h1 className="text-xl font-bold text-slate-900">Team Tasks</h1>
        <nav className="flex gap-1">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end className={({ isActive }) => cn('flex items-center gap-2 rounded-lg px-3 py-2 text-sm', isActive ? 'bg-indigo-50 font-semibold text-indigo-700' : 'text-slate-500')}>
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="p-5">
        <Outlet />
      </main>
    </div>
  );
}
