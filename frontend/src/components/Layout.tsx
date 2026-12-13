import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { btnSecondary } from './ui';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-semibold ${isActive ? 'bg-ink text-white' : 'text-ink hover:bg-line/60'}`;

export function Layout() {
  const { user, isAdmin, logout } = useAuth();
  return (
    <>
      <header className="border-b border-line bg-ticket">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <NavLink to="/" className="font-display text-2xl font-extrabold tracking-tight">BoxOffice</NavLink>
          <nav aria-label="Main" className="flex flex-1 flex-wrap gap-1">
            <NavLink to="/" end className={linkClass}>Events</NavLink>
            <NavLink to="/bookings" className={linkClass}>My bookings</NavLink>
            {isAdmin && <NavLink to="/admin" className={linkClass}>Manage events</NavLink>}
          </nav>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted">{user?.name}</span>
            <button type="button" className={btnSecondary} onClick={logout}>Log out</button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </>
  );
}
