import { CircleCheck, CircleX, Plus, Rocket, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DeploymentFormDialog } from '../components/deployments/DeploymentFormDialog.jsx';
import { Button, IconButton } from '../components/ui/Button.jsx';
import { SearchFilter, SelectFilter } from '../components/ui/filters.jsx';
import { ListPanel } from '../components/ui/ListPanel.jsx';
import { PageHeader } from '../components/ui/Page.jsx';
import { StatusBadge } from '../components/ui/StatusBadge.jsx';
import { EmptyState } from '../components/ui/states.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useFilteredList } from '../hooks/useFilteredList.js';
import { useServiceOptions } from '../hooks/useServiceOptions.js';
import { completeDeployment, listDeployments } from '../services/deploymentService.js';
import { DEPLOYMENT_STATUSES, ENVIRONMENTS } from '../utils/constants.js';
import { formatDateTime, formatRelative } from '../utils/format.js';

const FILTERS = ['search', 'status', 'environment', 'service'];

export function DeploymentsPage() {
  const notify = useToast();
  const navigate = useNavigate();
  const list = useFilteredList(listDeployments, FILTERS);
  const { options: serviceOptions } = useServiceOptions();
  const [recording, setRecording] = useState(false);
  const [savingId, setSavingId] = useState(null);

  async function complete({ id, serviceName, version }, status) {
    setSavingId(id);
    try {
      await completeDeployment(id, status);
      notify.success(`${serviceName} ${version} marked as ${status}`);
    } catch (error) {
      notify.error(error.message);
    } finally {
      setSavingId(null);
      list.reload();
    }
  }

  function reportIncident({ service, serviceName, version, environment, notes }) {
    const draft = {
      service: service.id,
      title: `Failed deployment of ${serviceName} ${version}`.slice(0, 120),
      description: `Deploying ${version} to ${environment} failed.${notes ? ` Notes: ${notes}` : ''}`,
    };
    navigate('/incidents', { state: { draft } });
  }

  function renderActions(deployment) {
    const name = `${deployment.serviceName} ${deployment.version}`;
    const saving = savingId === deployment.id;
    if (deployment.status === 'In Progress') {
      return (
        <>
          <IconButton icon={CircleCheck} label={`Mark ${name} as successful`} disabled={saving} onClick={() => complete(deployment, 'Successful')} />
          <IconButton icon={CircleX} label={`Mark ${name} as failed`} disabled={saving} onClick={() => complete(deployment, 'Failed')} />
        </>
      );
    }
    if (deployment.status === 'Failed' && deployment.service) {
      return <IconButton icon={TriangleAlert} label={`Report an incident for ${name}`} onClick={() => reportIncident(deployment)} />;
    }
    return null;
  }

  const recordButton = (
    <Button icon={Plus} onClick={() => setRecording(true)}>
      Record deployment
    </Button>
  );

  const columns = [
    {
      header: 'Version',
      render: ({ version, notes }) => (
        <div className="max-w-xs min-w-40">
          <p className="font-medium">{version}</p>
          <p className="mt-0.5 line-clamp-2 text-xs text-muted">{notes}</p>
        </div>
      ),
    },
    {
      header: 'Service',
      render: ({ service, serviceName }) =>
        service ? (
          <Link to={`/services/${service.id}`} className="whitespace-nowrap text-accent hover:underline">
            {serviceName}
          </Link>
        ) : (
          <span className="text-muted">{serviceName} (deleted)</span>
        ),
    },
    { header: 'Environment', render: ({ environment }) => environment },
    { header: 'Status', render: ({ status }) => <StatusBadge value={status} /> },
    {
      header: 'Started',
      render: ({ createdAt }) => (
        <time dateTime={createdAt} title={formatDateTime(createdAt)} className="whitespace-nowrap">
          {formatRelative(createdAt)}
        </time>
      ),
    },
    {
      header: 'Finished',
      render: ({ completedAt }) =>
        completedAt ? (
          <time dateTime={completedAt} title={formatDateTime(completedAt)} className="whitespace-nowrap">
            {formatRelative(completedAt)}
          </time>
        ) : (
          <span className="text-muted">Not yet</span>
        ),
    },
    {
      header: 'Actions',
      isActions: true,
      render: (deployment) => (
        <div className="-my-1.5 flex justify-end">{renderActions(deployment)}</div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Deployments" description="What was released, where and when." actions={recordButton} />
      <ListPanel
        list={list}
        caption="Deployments"
        columns={columns}
        filters={
          <>
            <SearchFilter label="Search version or service" value={list.filters.search} onChange={(value) => list.setFilter('search', value)} />
            <SelectFilter label="Status" allLabel="All statuses" options={DEPLOYMENT_STATUSES} value={list.filters.status} onChange={(value) => list.setFilter('status', value)} />
            <SelectFilter label="Environment" allLabel="All environments" options={ENVIRONMENTS} value={list.filters.environment} onChange={(value) => list.setFilter('environment', value)} />
            <SelectFilter label="Service" allLabel="All services" options={serviceOptions} value={list.filters.service} onChange={(value) => list.setFilter('service', value)} />
          </>
        }
        empty={<EmptyState icon={Rocket} title="No deployments recorded" message="Record a release to start building a history." action={recordButton} />}
      />
      {recording && <DeploymentFormDialog onSaved={list.reload} onClose={() => setRecording(false)} />}
    </>
  );
}
