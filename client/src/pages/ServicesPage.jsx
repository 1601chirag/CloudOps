import { HeartPulse, Pencil, Plus, Server, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckResult } from '../components/monitoring/CheckResult.jsx';
import { ServiceDialogs } from '../components/services/ServiceDialogs.jsx';
import { Button, IconButton } from '../components/ui/Button.jsx';
import { SearchFilter, SelectFilter } from '../components/ui/filters.jsx';
import { ListPanel } from '../components/ui/ListPanel.jsx';
import { PageHeader } from '../components/ui/Page.jsx';
import { StatusBadge } from '../components/ui/StatusBadge.jsx';
import { EmptyState } from '../components/ui/states.jsx';
import { useFilteredList } from '../hooks/useFilteredList.js';
import { listServices } from '../services/catalogService.js';
import { ENVIRONMENTS, SERVICE_STATUSES } from '../utils/constants.js';
import { formatDate, formatRelative } from '../utils/format.js';

const FILTERS = ['search', 'environment', 'status'];

export function ServicesPage() {
  const list = useFilteredList(listServices, FILTERS);
  const [dialog, setDialog] = useState(null);
  const addButton = (
    <Button icon={Plus} onClick={() => setDialog({ type: 'form' })}>
      Add service
    </Button>
  );

  const columns = [
    {
      header: 'Service',
      render: ({ id, name, description }) => (
        <div className="max-w-xs min-w-48">
          <Link to={`/services/${id}`} className="font-medium text-accent hover:underline">
            {name}
          </Link>
          <p className="mt-0.5 line-clamp-1 text-xs text-muted">{description}</p>
        </div>
      ),
    },
    { header: 'Status', render: ({ status }) => <StatusBadge value={status} /> },
    { header: 'Environment', render: ({ environment }) => environment },
    { header: 'Region', render: ({ region }) => <span className="whitespace-nowrap">{region}</span> },
    {
      header: 'Last check',
      render: ({ monitorUrl, lastCheck }) =>
        monitorUrl ? (
          <div className="min-w-44">
            <CheckResult check={lastCheck} />
            {lastCheck && (
              <p className="mt-0.5 text-xs text-muted tabular-nums">
                {lastCheck.responseMs} ms, {formatRelative(lastCheck.checkedAt)}
              </p>
            )}
          </div>
        ) : (
          <span className="whitespace-nowrap text-muted">Not monitored</span>
        ),
    },
    {
      header: 'Created',
      render: ({ createdAt }) => <span className="whitespace-nowrap">{formatDate(createdAt)}</span>,
    },
    {
      header: 'Actions',
      isActions: true,
      render: (service) => (
        <div className="-my-1.5 flex justify-end">
          <IconButton icon={HeartPulse} label={`Change status of ${service.name}`} onClick={() => setDialog({ type: 'status', service })} />
          <IconButton icon={Pencil} label={`Edit ${service.name}`} onClick={() => setDialog({ type: 'form', service })} />
          <IconButton icon={Trash2} label={`Delete ${service.name}`} onClick={() => setDialog({ type: 'delete', service })} />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Services" description="Everything you run, and how it is doing." actions={addButton} />
      <ListPanel
        list={list}
        caption="Services"
        columns={columns}
        filters={
          <>
            <SearchFilter label="Search name or region" value={list.filters.search} onChange={(value) => list.setFilter('search', value)} />
            <SelectFilter label="Environment" allLabel="All environments" options={ENVIRONMENTS} value={list.filters.environment} onChange={(value) => list.setFilter('environment', value)} />
            <SelectFilter label="Status" allLabel="All statuses" options={SERVICE_STATUSES} value={list.filters.status} onChange={(value) => list.setFilter('status', value)} />
          </>
        }
        empty={
          <EmptyState icon={Server} title="No services yet" message="Add the first service you run. Incidents and deployments attach to services." action={addButton} />
        }
      />
      <ServiceDialogs dialog={dialog} onClose={() => setDialog(null)} onSaved={list.reload} />
    </>
  );
}
