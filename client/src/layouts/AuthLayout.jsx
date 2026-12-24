import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Logo } from '../components/Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function AuthLayout() {
  const { status, user } = useAuth();
  const location = useLocation();
  if (status !== 'signedOut') {
    const { from = '/', userId } = location.state ?? {};
    const samePerson = !userId || userId === user?.id;
    return <Navigate to={samePerson ? from : '/'} replace />;
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-sidebar p-10 text-white lg:flex">
        <Logo />
        <p className="max-w-md text-2xl leading-snug font-medium text-balance">
          See what is running, what is broken and what just changed, in one place.
        </p>
        <p className="text-sm text-slate-400">Live monitoring, incidents and deployments</p>
      </aside>
      <main className="flex items-center justify-center bg-white p-6">
        <div className="w-full max-w-sm">
          <Logo className="mb-10 lg:hidden" />
          <Outlet />
        </div>
      </main>
    </div>
  );
}
