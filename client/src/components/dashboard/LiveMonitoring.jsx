import { Link } from 'react-router-dom';
import { formatRelative } from '../../utils/format.js';
import { CheckHistory } from '../monitoring/CheckHistory.jsx';
import { CheckResult } from '../monitoring/CheckResult.jsx';
import { MonitoringSummary } from '../monitoring/MonitoringSummary.jsx';
import { Panel } from '../ui/Page.jsx';

export function LiveMonitoring({ monitoring: { monitored, lastDay, services } }) {
  if (monitored === 0) {
    return (
      <Panel title="Live monitoring">
        <p className="px-4 py-8 text-center text-sm text-muted">
          Give a <Link to="/services" className="font-medium text-accent hover:underline">service</Link> a
          web address and the server will check it on a schedule.
        </p>
      </Panel>
    );
  }
  return (
    <Panel
      title="Live monitoring"
      action={
        <span className="text-sm text-muted">
          {services.length < monitored ? `${services.length} of ${monitored}` : monitored} monitored
        </span>
      }
    >
      <MonitoringSummary lastDay={lastDay} />
      <ul className="divide-y divide-line">
        {services.map(({ id, name, monitorUrl, lastCheck, history }) => (
          <li key={id} className="grid items-center gap-x-6 gap-y-2 px-4 py-3 text-sm md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_13rem]">
            <div className="min-w-0">
              <Link to={`/services/${id}`} className="font-medium text-accent hover:underline">
                {name}
              </Link>
              <p className="truncate text-xs text-muted">{monitorUrl}</p>
            </div>
            <div className="min-w-0">
              <CheckResult check={lastCheck} />
              {lastCheck && (
                <p className="text-xs text-muted tabular-nums">
                  {lastCheck.responseMs} ms, {formatRelative(lastCheck.checkedAt)}
                </p>
              )}
            </div>
            <CheckHistory checks={history} />
          </li>
        ))}
      </ul>
    </Panel>
  );
}
