import { SearchX } from 'lucide-react';
import { Button } from './Button.jsx';
import { DataTable, Pagination } from './DataTable.jsx';
import { Panel } from './Page.jsx';
import { EmptyState, ErrorState, LoadingState } from './states.jsx';

export function ListPanel({ list, caption, columns, filters, empty }) {
  const { data, error, loading, items, pagination } = list;

  function renderContent() {
    if (error) return <ErrorState message={error.message} onRetry={list.reload} />;
    if (!data) return <LoadingState />;
    if (items.length === 0 && list.hasFilters) {
      return (
        <EmptyState
          icon={SearchX}
          title="Nothing matches these filters"
          action={
            <Button variant="secondary" onClick={list.clearFilters}>
              Clear filters
            </Button>
          }
        />
      );
    }
    if (items.length === 0) return empty;
    return (
      <>
        <DataTable caption={caption} columns={columns} items={items} loading={loading} />
        <Pagination pagination={pagination} onChange={list.setPage} />
      </>
    );
  }

  return (
    <Panel>
      <div className="flex flex-wrap gap-2 border-b border-line p-3">{filters}</div>
      {renderContent()}
    </Panel>
  );
}
