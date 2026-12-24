import { ArrowLeft, HeartPulse, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ServiceDialogs } from '../components/services/ServiceDialogs.jsx';
import { ServiceMonitoring } from '../components/services/ServiceMonitoring.jsx';
import { Button } from '../components/ui/Button.jsx';
import { PageHeader, Panel } from '../components/ui/Page.jsx';
import { StatusBadge } from '../components/ui/StatusBadge.jsx';
import { ErrorState, LoadingState } from '../components/ui/states.jsx';
import { useApi } from '../hooks/useApi.js';
import { getService } from '../services/catalogService.js';
import { listDeployments } from '../services/deploymentService.js';
import { listIncidents } from '../services/incidentService.js';
import { REFRESH_MS } from '../utils/constants.js';
import { formatDateTime, formatRelative } from '../utils/format.js';

const RECENT = 5;

function RecentRecords({ title, request, serviceId, viewAllPath, emptyMessage, renderTitle }) {
  const { data, error, reload } = useApi(request, { service: serviceId, limit: RECENT }, { refreshMs: REFRESH_MS });

  function renderBody() {
    if (error) return <ErrorState message={error.message} onRetry={reload} />;
    if (!data) return <LoadingState />;
    if (data.data.length === 0) {
      return <p className="px-4 py-10 text-center text-sm text-muted">{emptyMessage}</p>;
    }
    return (
      <ul className="divide-y divide-line">
        {data.data.map((record) => (
          <li key={record.id} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
            <div className="min-w-0">
              <p className="font-medium break-words">{renderTitle(record)}</p>
              <p className="mt-0.5 text-xs text-muted">{formatRelative(record.createdAt)}</p>
            </div>
            <StatusBadge value={record.status} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <Panel
      title={title}
      action={
        <Link to={`${viewAllPath}?service=${serviceId}`} className="text-sm font-medium text-accent hover:underline">
          View all
        </Link>
      }
    >
      {renderBody()}
    </Panel>
  );
}

export function ServiceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: service, error, reload } = useApi(getService, id, { refreshMs: REFRESH_MS });
  const [dialog, setDialog] = useState(null);

  if (error) {
    return <ErrorState message={error.message} onRetry={error.status === 404 ? undefined : reload} />;
  }
  if (!service) return <LoadingState label="Loading service" />;

  const facts = [
    ['Status', <StatusBadge key="status" value={service.status} />],
    ['Environment', service.environment],
    ['Region', service.region],
    ['Created', formatDateTime(service.createdAt)],
  ];

  return (
    <>
      <Link to="/services" className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Services
      </Link>
      <PageHeader
        title={service.name}
        description={service.description}
        actions={
          <>
            <Button variant="secondary" icon={HeartPulse} onClick={() => setDialog({ type: 'status', service })}>
              Change status
            </Button>
            <Button variant="secondary" icon={Pencil} onClick={() => setDialog({ type: 'form', service })}>
              Edit
            </Button>
            <Button variant="secondary" icon={Trash2} onClick={() => setDialog({ type: 'delete', service })}>
              Delete
            </Button>
          </>
        }
      />
      <Panel>
        <dl className="grid grid-cols-2 gap-4 p-4 text-sm lg:grid-cols-4">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted">{label}</dt>
              <dd className="mt-1 break-words">{value}</dd>
            </div>
          ))}
        </dl>
        {service.status !== service.manualStatus && (
          <p className="border-t border-line px-4 py-3 text-sm text-muted">
            Active incidents are keeping this service {service.status}. Without them it would be{' '}
            {service.manualStatus}.
          </p>
        )}
      </Panel>
      <ServiceMonitoring
        key={service.monitorUrl}
        service={service}
        onChecked={reload}
        onEdit={() => setDialog({ type: 'form', service })}
      />
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <RecentRecords
          title="Incidents"
          request={listIncidents}
          serviceId={id}
          viewAllPath="/incidents"
          emptyMessage="No incidents reported for this service."
          renderTitle={(incident) => `${incident.title} (${incident.severity})`}
        />
        <RecentRecords
          title="Deployments"
          request={listDeployments}
          serviceId={id}
          viewAllPath="/deployments"
          emptyMessage="No deployments recorded for this service."
          renderTitle={(deployment) => `${deployment.version} to ${deployment.environment}`}
        />
      </div>
      <ServiceDialogs
        dialog={dialog}
        onClose={() => setDialog(null)}
        onSaved={reload}
        onDeleted={() => navigate('/services', { replace: true })}
      />
    </>
  );
}
