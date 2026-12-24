import { Link } from 'react-router-dom';
import { useState } from 'react';
import { ActivityList } from '../components/activity/ActivityList.jsx';
import { ActiveIncidents } from '../components/dashboard/ActiveIncidents.jsx';
import { DeploymentChart } from '../components/dashboard/DeploymentChart.jsx';
import { GettingStarted } from '../components/dashboard/GettingStarted.jsx';
import { IncidentTrendChart } from '../components/dashboard/IncidentTrendChart.jsx';
import { LiveMonitoring } from '../components/dashboard/LiveMonitoring.jsx';
import { ServiceHealthChart } from '../components/dashboard/ServiceHealthChart.jsx';
import { StatTile } from '../components/dashboard/StatTile.jsx';
import { LiveIndicator } from '../components/ui/LiveIndicator.jsx';
import { PageHeader, Panel } from '../components/ui/Page.jsx';
import { ErrorState, LoadingState } from '../components/ui/states.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { listIncidents } from '../services/incidentService.js';
import { getDashboard } from '../services/reportingService.js';
import { REFRESH_MS } from '../utils/constants.js';

const RANGES = [7, 14, 30];
const ACTIVE_INCIDENTS = { status: 'Active', limit: 5 };

export function DashboardPage() {
  const [days, setDays] = useState(14);
  const dashboard = useApi(getDashboard, { days }, { refreshMs: REFRESH_MS });
  const { user } = useAuth();
  const activeIncidents = useApi(listIncidents, ACTIVE_INCIDENTS, { refreshMs: REFRESH_MS });

  const error = dashboard.error ?? activeIncidents.error;
  if (error) {
    const retry = () => {
      dashboard.reload();
      activeIncidents.reload();
    };
    return <ErrorState message={error.message} onRetry={retry} />;
  }
  if (!dashboard.data || !activeIncidents.data) return <LoadingState label="Loading dashboard" />;

  const { services, incidents, deployments, incidentTrend, deploymentTrend, recentActivity, monitoring } =
    dashboard.data;
  const isNew = services.total + incidents.active + incidents.resolved + deployments.total === 0;

  return (
    <>
      <PageHeader
        title="Dashboard"
        actions={
          <>
            <LiveIndicator updatedAt={dashboard.updatedAt} stale={dashboard.stale} />
            <label className="sm:ml-3 flex items-center gap-2 text-sm text-muted">
              Charts show
              <select
                value={days}
                onChange={(event) => setDays(Number(event.target.value))}
                className="h-9 rounded-md border border-slate-300 bg-white px-2.5 text-ink"
              >
                {RANGES.map((range) => (
                  <option key={range} value={range}>
                    the last {range} days
                  </option>
                ))}
              </select>
            </label>
          </>
        }
      />

      {isNew && <GettingStarted name={user.name} />}

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3 xl:grid-cols-6">
        <StatTile label="Services" value={services.total} to="/services" />
        <StatTile label="Operational" value={services.byStatus.Operational} to="/services?status=Operational" />
        <StatTile label="Degraded" value={services.byStatus.Degraded} to="/services?status=Degraded" />
        <StatTile label="Active incidents" value={incidents.active} to="/incidents?status=Active" />
        <StatTile label="Resolved incidents" value={incidents.resolved} to="/incidents?status=Resolved" />
        <StatTile label="Deployments" value={deployments.total} to="/deployments" />
      </div>

      {!isNew && (
        <div className="mt-6">
          <LiveMonitoring monitoring={monitoring} />
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <IncidentTrendChart days={incidentTrend} averageResolutionMs={incidents.averageResolutionMs} />
          <DeploymentChart days={deploymentTrend} />
        </div>
        <div className="min-w-0 space-y-6">
          <ServiceHealthChart total={services.total} byStatus={services.byStatus} />
          <ActiveIncidents incidents={activeIncidents.data.data} />
        </div>
        <Panel
          title="Recent activity"
          className="lg:col-span-3"
          action={
            <Link to="/activity" className="text-sm font-medium text-accent hover:underline">
              View all
            </Link>
          }
        >
          {recentActivity.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-muted">
              Changes to services, incidents and deployments will appear here.
            </p>
          ) : (
            <ActivityList activities={recentActivity} />
          )}
        </Panel>
      </div>
    </>
  );
}
