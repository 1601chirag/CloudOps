import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useToast } from '../../context/ToastContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import { checkServiceNow, getServiceChecks } from '../../services/catalogService.js';
import { REFRESH_MS } from '../../utils/constants.js';
import { formatDateTime, formatTime } from '../../utils/format.js';
import { CHART_AXIS } from '../dashboard/ChartPanel.jsx';
import { CheckResult } from '../monitoring/CheckResult.jsx';
import { MonitoringSummary } from '../monitoring/MonitoringSummary.jsx';
import { Button } from '../ui/Button.jsx';
import { DataTable } from '../ui/DataTable.jsx';
import { LiveIndicator } from '../ui/LiveIndicator.jsx';
import { Panel } from '../ui/Page.jsx';
import { ErrorState, LoadingState } from '../ui/states.jsx';

const COLUMNS = [
  {
    header: 'Time',
    render: ({ checkedAt }) => (
      <time dateTime={checkedAt} title={formatDateTime(checkedAt)} className="whitespace-nowrap tabular-nums">
        {formatTime(checkedAt)}
      </time>
    ),
  },
  { header: 'Result', render: (check) => <CheckResult check={check} /> },
  {
    header: 'Response',
    render: ({ responseMs }) => <span className="whitespace-nowrap tabular-nums">{responseMs} ms</span>,
  },
];

function ResponseTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const check = payload[0].payload;
  return (
    <div className="rounded-md border border-line bg-white px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-medium">{formatDateTime(check.checkedAt)}</p>
      <p className="text-muted tabular-nums">{check.responseMs} ms</p>
    </div>
  );
}

function ResponseTimeChart({ checks }) {
  const points = checks.map((check) => ({
    ...check,
    healthyMs: check.healthy ? check.responseMs : null,
  }));
  return (
    <div className="px-2 py-3">
      <p className="px-2 pb-2 text-xs text-muted">
        Response time in milliseconds. Gaps are failed checks.
      </p>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 8, right: 16, left: -8 }}>
            <CartesianGrid vertical={false} stroke="var(--color-line)" />
            <XAxis dataKey="checkedAt" tickFormatter={formatTime} minTickGap={48} axisLine={{ stroke: 'var(--color-line)' }} {...CHART_AXIS} />
            <YAxis allowDecimals={false} axisLine={false} {...CHART_AXIS} />
            <Tooltip content={<ResponseTooltip />} cursor={{ stroke: 'var(--color-neutral)' }} />
            <Line
              dataKey="healthyMs"
              stroke="var(--color-chart-blue)"
              strokeWidth={2}
              dot={points.length < 20 ? { r: 3, fill: 'var(--color-chart-blue)' } : false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function MonitoringResults({ checks, lastDay }) {
  if (checks.length === 0) return <LoadingState label="The first check runs within a few seconds" />;
  return (
    <>
      <MonitoringSummary lastDay={lastDay} />
      <div className="grid lg:grid-cols-2">
        <ResponseTimeChart checks={checks} />
        <div className="h-72 overflow-y-auto border-t border-line lg:border-t-0 lg:border-l">
          <DataTable caption="Recent checks" columns={COLUMNS} items={checks.toReversed()} />
        </div>
      </div>
    </>
  );
}

export function ServiceMonitoring({ service, onChecked, onEdit }) {
  const notify = useToast();
  const [checking, setChecking] = useState(false);
  const { data, error, reload, updatedAt, stale } = useApi(getServiceChecks, service.id, {
    refreshMs: REFRESH_MS,
  });

  if (!service.monitorUrl) {
    return (
      <Panel title="Monitoring" className="mt-6">
        <div className="px-4 py-8 text-center text-sm text-muted">
          <p className="mb-4">
            Add a web address and the server will check this service on a schedule.
          </p>
          <Button variant="secondary" onClick={onEdit}>
            Add a web address
          </Button>
        </div>
      </Panel>
    );
  }

  async function checkNow() {
    setChecking(true);
    try {
      const { healthy, error: reason, responseMs } = await checkServiceNow(service.id);
      if (healthy) notify.success(`${service.name} responded in ${responseMs} ms`);
      else notify.error(`${service.name} failed the check: ${reason}`);
      reload();
      onChecked();
    } catch (failure) {
      notify.error(failure.message);
    } finally {
      setChecking(false);
    }
  }

  return (
    <Panel
      title="Monitoring"
      className="mt-6"
      action={
        <Button variant="secondary" icon={RefreshCw} busy={checking} onClick={checkNow}>
          Check now
        </Button>
      }
    >
      <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-line px-4 py-3">
        <p className="text-sm break-all text-muted">{service.monitorUrl}</p>
        {data && <LiveIndicator updatedAt={updatedAt} stale={stale} />}
      </div>
      {error && <ErrorState message={error.message} onRetry={reload} />}
      {!error && !data && <LoadingState />}
      {data && <MonitoringResults checks={data.checks} lastDay={data.lastDay} />}
    </Panel>
  );
}
