import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatChartDay, formatDuration } from '../../utils/format.js';
import { CHART_AXIS, ChartPanel, ChartTooltip } from './ChartPanel.jsx';

const SERIES = [
  { key: 'reported', name: 'Reported', color: 'var(--color-chart-orange)' },
  { key: 'resolved', name: 'Resolved', color: 'var(--color-chart-blue)' },
];

export function IncidentTrendChart({ days, averageResolutionMs }) {
  return (
    <ChartPanel
      title="Incident trend"
      series={SERIES}
      days={days}
      emptyMessage="No incidents were reported or resolved in this period."
      summary={
        <dl className="border-b border-line px-4 py-3 text-sm">
          <dt className="text-xs text-muted">Average time to resolve, all time</dt>
          <dd className="mt-0.5 text-lg font-semibold tabular-nums">{formatDuration(averageResolutionMs)}</dd>
        </dl>
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={days} barGap={2} margin={{ top: 8, right: 16, left: -16 }}>
          <CartesianGrid vertical={false} stroke="var(--color-line)" />
          <XAxis dataKey="date" tickFormatter={formatChartDay} minTickGap={24} axisLine={{ stroke: 'var(--color-line)' }} {...CHART_AXIS} />
          <YAxis allowDecimals={false} axisLine={false} {...CHART_AXIS} />
          <Tooltip content={<ChartTooltip series={SERIES} />} cursor={{ fill: 'var(--color-canvas)' }} />
          {SERIES.map(({ key, name, color }) => (
            <Bar
              key={key}
              dataKey={key}
              name={name}
              fill={color}
              radius={[4, 4, 0, 0]}
              maxBarSize={12}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </ChartPanel>
  );
}
