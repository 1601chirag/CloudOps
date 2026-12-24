import { ChartColumn, Table2 } from 'lucide-react';
import { useState } from 'react';
import { formatChartDay } from '../../utils/format.js';
import { IconButton } from '../ui/Button.jsx';
import { DataTable } from '../ui/DataTable.jsx';
import { Panel } from '../ui/Page.jsx';

export const CHART_AXIS = {
  tickLine: false,
  tick: { fontSize: 12, fill: 'var(--color-muted)' },
};

export function ChartTooltip({ active, payload, label, series }) {
  if (!active || !payload?.length) return null;
  const day = payload[0].payload;
  return (
    <div className="rounded-md border border-line bg-white px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-medium">{formatChartDay(label)}</p>
      {series.map(({ key, name, color }) => (
        <p key={key} className="flex items-center gap-2 text-muted">
          <span className="size-2 rounded-full" style={{ background: color }} />
          {name}
          <span className="ml-auto pl-3 font-medium text-ink tabular-nums">{day[key]}</span>
        </p>
      ))}
    </div>
  );
}

export function ChartPanel({ title, series, days, emptyMessage, summary, children }) {
  const [showTable, setShowTable] = useState(false);
  const isEmpty = days.every((day) => series.every(({ key }) => day[key] === 0));
  const columns = [
    { header: 'Day', render: (day) => formatChartDay(day.date) },
    ...series.map(({ key, name }) => ({ header: name, render: (day) => day[key] })),
  ];

  function renderBody() {
    if (isEmpty) {
      return <p className="flex h-64 items-center justify-center text-sm text-muted">{emptyMessage}</p>;
    }
    if (showTable) {
      const newestFirst = days.map((day) => ({ ...day, id: day.date })).reverse();
      return (
        <div className="h-64 overflow-y-auto">
          <DataTable caption={title} columns={columns} items={newestFirst} />
        </div>
      );
    }
    return (
      <div className="h-64 px-2 py-3">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 px-2 pb-2 text-xs text-muted">
          {series.map(({ key, name, color }) => (
            <li key={key} className="flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ background: color }} />
              {name}
            </li>
          ))}
        </ul>
        <div className="h-52">{children}</div>
      </div>
    );
  }

  return (
    <Panel
      title={title}
      action={
        !isEmpty && (
          <IconButton
            icon={showTable ? ChartColumn : Table2}
            label={showTable ? `Show ${title} as a chart` : `Show ${title} as a table`}
            onClick={() => setShowTable((current) => !current)}
          />
        )
      }
    >
      {summary}
      {renderBody()}
    </Panel>
  );
}
