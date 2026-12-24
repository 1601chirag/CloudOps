import { Bar, BarChart, BarStack, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatChartDay } from '../../utils/format.js';
import { CHART_AXIS, ChartPanel, ChartTooltip } from './ChartPanel.jsx';

const SERIES = [
  { key: 'successful', name: 'Successful', color: 'var(--color-chart-blue)' },
  { key: 'failed', name: 'Failed', color: 'var(--color-critical)' },
  { key: 'inProgress', name: 'In progress', color: 'var(--color-neutral)' },
];

export function DeploymentChart({ days }) {
  return (
    <ChartPanel
      title="Deployments per day"
      series={SERIES}
      days={days}
      emptyMessage="No deployments were recorded in this period."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={days} margin={{ top: 8, right: 16, left: -16 }}>
          <CartesianGrid vertical={false} stroke="var(--color-line)" />
          <XAxis dataKey="date" tickFormatter={formatChartDay} minTickGap={24} axisLine={{ stroke: 'var(--color-line)' }} {...CHART_AXIS} />
          <YAxis allowDecimals={false} axisLine={false} {...CHART_AXIS} />
          <Tooltip content={<ChartTooltip series={SERIES} />} cursor={{ fill: 'var(--color-canvas)' }} />
          <BarStack radius={[4, 4, 0, 0]}>
            {SERIES.map(({ key, name, color }) => (
              <Bar
                key={key}
                dataKey={key}
                name={name}
                fill={color}
                stroke="#fff"
                strokeWidth={1}
                maxBarSize={24}
                isAnimationActive={false}
              />
            ))}
          </BarStack>
        </BarChart>
      </ResponsiveContainer>
    </ChartPanel>
  );
}
