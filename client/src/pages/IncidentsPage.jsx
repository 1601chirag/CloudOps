import { CircleCheck, Pencil, Plus, RotateCcw, Search, Trash2, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { IncidentFormDialog } from '../components/incidents/IncidentFormDialog.jsx';
import { Button, IconButton } from '../components/ui/Button.jsx';
import { ConfirmDialog } from '../components/ui/Dialog.jsx';
import { SearchFilter, SelectFilter } from '../components/ui/filters.jsx';
import { ListPanel } from '../components/ui/ListPanel.jsx';
import { PageHeader } from '../components/ui/Page.jsx';
import { StatusBadge } from '../components/ui/StatusBadge.jsx';
import { EmptyState } from '../components/ui/states.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useFilteredList } from '../hooks/useFilteredList.js';
import { useServiceOptions } from '../hooks/useServiceOptions.js';
import { deleteIncident, listIncidents, updateIncident } from '../services/incidentService.js';
import { INCIDENT_STATUSES, SEVERITIES } from '../utils/constants.js';
import { formatDateTime, formatRelative } from '../utils/format.js';

const FILTERS = ['search', 'status', 'severity', 'service'];
const STATUS_OPTIONS = [{ value: 'Active', label: 'Active (not resolved)' }, ...INCIDENT_STATUSES];

const NEXT_STEPS = {
  Open: [
    { icon: Search, verb: 'Investigate', status: 'Investigating' },
    { icon: CircleCheck, verb: 'Resolve', status: 'Resolved' },
  ],
  Investigating: [{ icon: CircleCheck, verb: 'Resolve', status: 'Resolved' }],
  Resolved: [{ icon: RotateCcw, verb: 'Reopen', status: 'Open' }],
};

export function IncidentsPage() {
  const notify = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const list = useFilteredList(listIncidents, FILTERS);
  const { options: serviceOptions } = useServiceOptions();
  const [savingId, setSavingId] = useState(null);
  const [dialog, setDialog] = useState(() =>
    location.state?.draft ? { type: 'form', draft: location.state.draft } : null,
  );

  useEffect(() => {
    if (location.state?.draft) navigate(location.pathname + location.search, { replace: true });
  }, [location, navigate]);

  async function changeStatus(incident, status) {
    setSavingId(incident.id);
    try {
      await updateIncident(incident.id, { status });
      notify.success(`"${incident.title}" is now ${status}`);
      list.reload();
    } catch (error) {
      notify.error(error.message);
    } finally {
      setSavingId(null);
    }
  }

  const reportButton = (
    <Button icon={Plus} onClick={() => setDialog({ type: 'form' })}>
      Report incident
    </Button>
  );

  const columns = [
    {
      header: 'Incident',
      render: ({ title, description }) => (
        <div className="max-w-sm min-w-56">
          <p className="font-medium">{title}</p>
          <p className="mt-0.5 line-clamp-2 text-xs text-muted">{description}</p>
        </div>
      ),
    },
    { header: 'Severity', render: ({ severity }) => <StatusBadge value={severity} /> },
    { header: 'Status', render: ({ status }) => <StatusBadge value={status} /> },
    {
      header: 'Service',
      render: ({ service, serviceName }) =>
        service ? (
          <div className="min-w-32">
            <Link to={`/services/${service.id}`} className="text-accent hover:underline">
              {serviceName}
            </Link>
            <p className="mt-0.5 text-xs text-muted">{service.environment}</p>
          </div>
        ) : (
          <span className="text-muted">{serviceName} (deleted)</span>
        ),
    },
    {
      header: 'Reported',
      render: ({ createdAt, source }) => (
        <div className="whitespace-nowrap">
          <time dateTime={createdAt} title={formatDateTime(createdAt)}>
            {formatRelative(createdAt)}
          </time>
          <p className="mt-0.5 text-xs text-muted">{source === 'monitor' ? 'By the monitor' : 'By you'}</p>
        </div>
      ),
    },
    {
      header: 'Updated',
      render: ({ updatedAt }) => (
        <time dateTime={updatedAt} title={formatDateTime(updatedAt)} className="whitespace-nowrap">
          {formatRelative(updatedAt)}
        </time>
      ),
    },
    {
      header: 'Actions',
      isActions: true,
      render: (incident) => (
        <div className="-my-1.5 flex justify-end">
          {NEXT_STEPS[incident.status].map(({ icon, verb, status }) => (
            <IconButton
              key={verb}
              icon={icon}
              label={`${verb} ${incident.title}`}
              disabled={savingId === incident.id}
              onClick={() => changeStatus(incident, status)}
            />
          ))}
          <IconButton icon={Pencil} label={`Edit ${incident.title}`} onClick={() => setDialog({ type: 'form', incident })} />
          <IconButton icon={Trash2} label={`Delete ${incident.title}`} onClick={() => setDialog({ type: 'delete', incident })} />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Incidents" description="Active incidents set the health of the services they affect." actions={reportButton} />
      <ListPanel
        list={list}
        caption="Incidents"
        columns={columns}
        filters={
          <>
            <SearchFilter label="Search title or service" value={list.filters.search} onChange={(value) => list.setFilter('search', value)} />
            <SelectFilter label="Status" allLabel="All statuses" options={STATUS_OPTIONS} value={list.filters.status} onChange={(value) => list.setFilter('status', value)} />
            <SelectFilter label="Severity" allLabel="All severities" options={SEVERITIES} value={list.filters.severity} onChange={(value) => list.setFilter('severity', value)} />
            <SelectFilter label="Service" allLabel="All services" options={serviceOptions} value={list.filters.service} onChange={(value) => list.setFilter('service', value)} />
          </>
        }
        empty={<EmptyState icon={TriangleAlert} title="No incidents reported" message="Report one when a service misbehaves, and its health will update by itself." action={reportButton} />}
      />
      {dialog?.type === 'form' && (
        <IncidentFormDialog
          incident={dialog.incident}
          draft={dialog.draft}
          onSaved={list.reload}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === 'delete' && (
        <ConfirmDialog
          title="Delete incident"
          message={`Delete "${dialog.incident.title}"? To keep a record of it, resolve it instead. This cannot be undone.`}
          confirmLabel="Delete incident"
          onClose={() => setDialog(null)}
          onConfirm={async () => {
            await deleteIncident(dialog.incident.id);
            list.reload();
            return 'Incident deleted';
          }}
        />
      )}
    </>
  );
}
