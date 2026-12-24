import { Link } from 'react-router-dom';

export function StatTile({ label, value, to }) {
  return (
    <Link to={to} className="bg-white px-4 py-4 transition-colors hover:bg-slate-50">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight">{value.toLocaleString()}</p>
    </Link>
  );
}
