import { History } from 'lucide-react';
import { SelectFilter } from '../components/ui/filters.jsx';
import { ListPanel } from '../components/ui/ListPanel.jsx';
import { PageHeader } from '../components/ui/Page.jsx';
import { EmptyState } from '../components/ui/states.jsx';
import { useFilteredList } from '../hooks/useFilteredList.js';
import { listActivities } from '../services/reportingService.js';
import { formatDateTime } from '../utils/format.js';

const FILTERS = ['entityType'];
const TYPES = [
  { value: 'service', label: 'Services' },
  { value: 'incident', label: 'Incidents' },
  { value: 'deployment', label: 'Deployments' },
];

const COLUMNS = [
  { header: 'What happened', render: ({ message }) => <p className="min-w-64">{message}</p> },
  { header: 'Who', render: ({ actorName }) => <span className="whitespace-nowrap">{actorName}</span> },
  {
    header: 'When',
    render: ({ createdAt }) => (
      <time dateTime={createdAt} className="whitespace-nowrap">
        {formatDateTime(createdAt)}
      </time>
    ),
  },
];

export function ActivityPage() {
  const list = useFilteredList(listActivities, FILTERS);
  return (
    <>
      <PageHeader title="Activity" description="Every change in your workspace, newest first." />
      <ListPanel
        list={list}
        caption="Activity"
        columns={COLUMNS}
        filters={
          <SelectFilter label="Type" allLabel="All activity" options={TYPES} value={list.filters.entityType} onChange={(value) => list.setFilter('entityType', value)} />
        }
        empty={<EmptyState icon={History} title="Nothing has happened yet" message="Changes to services, incidents and deployments will appear here." />}
      />
    </>
  );
}
