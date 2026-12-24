import { CircleCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatRelative } from '../../utils/format.js';
import { Panel } from '../ui/Page.jsx';
import { StatusBadge } from '../ui/StatusBadge.jsx';
import { EmptyState } from '../ui/states.jsx';

export function ActiveIncidents({ incidents }) {
  return (
    <Panel
      title="Active incidents"
      action={
        <Link to="/incidents?status=Active" className="text-sm font-medium text-accent hover:underline">
          View all
        </Link>
      }
    >
      {incidents.length === 0 ? (
        <EmptyState icon={CircleCheck} title="No active incidents" />
      ) : (
        <ul className="divide-y divide-line">
          {incidents.map(({ id, title, severity, service, serviceName, createdAt }) => (
            <li key={id} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-medium break-words">{title}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {service ? (
                    <Link to={`/services/${service.id}`} className="hover:underline">
                      {serviceName}
                    </Link>
                  ) : (
                    serviceName
                  )}
                  , {formatRelative(createdAt)}
                </p>
              </div>
              <StatusBadge value={severity} />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
