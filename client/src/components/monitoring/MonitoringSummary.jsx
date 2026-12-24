export function MonitoringSummary({ lastDay: { checks, uptimePercent, averageMs } }) {
  const facts = [
    ['Uptime', uptimePercent === null ? 'No data' : `${uptimePercent}%`],
    ['Average response', averageMs === null ? 'No data' : `${averageMs} ms`],
    ['Checks run', checks.toLocaleString()],
  ];
  return (
    <dl className="grid grid-cols-3 gap-4 border-b border-line px-4 py-3 text-sm">
      {facts.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs text-muted">{label}, 24 hours</dt>
          <dd className="mt-0.5 text-lg font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
