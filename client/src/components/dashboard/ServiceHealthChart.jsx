import { Link } from 'react-router-dom';
import { SERVICE_STATUSES } from '../../utils/constants.js';
import { Panel } from '../ui/Page.jsx';
import { StatusBadge } from '../ui/StatusBadge.jsx';

const COLORS = { Operational: 'bg-good', Degraded: 'bg-warning', Down: 'bg-critical' };

export function ServiceHealthChart({ total, byStatus }) {
  const summary = SERVICE_STATUSES.map((status) => `${byStatus[status]} ${status}`).join(', ');
  return (
    <Panel title="Service health">
      <div className="p-4">
        {total === 0 ? (
          <p className="py-6 text-center text-sm text-muted">
            <Link to="/services" className="font-medium text-accent hover:underline">
              Add a service
            </Link>{' '}
            to see its health here.
          </p>
        ) : (
          <>
            <div role="img" aria-label={summary} className="flex h-7 gap-0.5">
              {SERVICE_STATUSES.filter((status) => byStatus[status] > 0).map((status) => (
                <div
                  key={status}
                  title={`${status}: ${byStatus[status]} of ${total}`}
                  className={`rounded ${COLORS[status]}`}
                  style={{ flexGrow: byStatus[status] }}
                />
              ))}
            </div>
            <dl className="mt-4 space-y-2 text-sm">
              {SERVICE_STATUSES.map((status) => (
                <div key={status} className="flex items-center justify-between">
                  <dt>
                    <StatusBadge value={status} />
                  </dt>
                  <dd className="font-medium tabular-nums">{byStatus[status]}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </div>
    </Panel>
  );
}
