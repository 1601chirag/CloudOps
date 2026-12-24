import { History, LayoutDashboard, LogOut, Menu, Rocket, Server, TriangleAlert, X } from 'lucide-react';
import { Suspense, useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Logo } from '../components/Logo.jsx';
import { ErrorState, LoadingState } from '../components/ui/states.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const NAVIGATION = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/services', label: 'Services', icon: Server },
  { to: '/incidents', label: 'Incidents', icon: TriangleAlert },
  { to: '/deployments', label: 'Deployments', icon: Rocket },
  { to: '/activity', label: 'Activity', icon: History },
];

function Sidebar({ open, onNavigate }) {
  const { user, logOut } = useAuth();
  return (
    <aside
      id="sidebar"
      className={`fixed inset-x-0 top-14 bottom-0 z-30 flex-col bg-sidebar text-slate-300 lg:inset-x-auto lg:top-0 lg:left-0 lg:flex lg:w-60 ${open ? 'flex' : 'hidden'}`}
    >
      <Logo className="hidden h-16 px-5 text-white lg:flex" />
      <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto p-3">
        {NAVIGATION.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors ${
                isActive ? 'bg-white/10 text-white' : 'hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="flex items-center gap-2 border-t border-white/10 p-4">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-white">{user.name}</p>
          <p className="truncate text-xs text-slate-400">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={logOut}
          aria-label="Sign out"
          title="Sign out"
          className="inline-flex size-9 items-center justify-center rounded-md hover:bg-white/10 hover:text-white"
        >
          <LogOut className="size-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}

export function AppLayout() {
  const { status, lastUserId, retry } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  if (status === 'loading') return <LoadingState label="Restoring your session" />;
  if (status === 'unreachable') {
    return <ErrorState message="Cannot reach the server. Your session is still saved." onRetry={retry} />;
  }
  if (status === 'signedOut') {
    const from = location.pathname + location.search;
    return <Navigate to="/login" replace state={{ from, userId: lastUserId }} />;
  }

  const MenuIcon = menuOpen ? X : Menu;
  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-sidebar px-4 text-white lg:hidden">
        <Logo />
        <button
          type="button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="sidebar"
          onClick={() => setMenuOpen((open) => !open)}
          className="inline-flex size-10 items-center justify-center rounded-md hover:bg-white/10"
        >
          <MenuIcon className="size-5" aria-hidden="true" />
        </button>
      </header>
      <Sidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} />
      <main className="lg:pl-60">
        <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          <Suspense fallback={<LoadingState />}>
            <Outlet />
          </Suspense>
        </div>
      </main>
    </>
  );
}
