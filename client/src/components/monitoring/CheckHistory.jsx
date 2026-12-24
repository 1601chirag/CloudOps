import { formatDateTime } from '../../utils/format.js';

export function CheckHistory({ checks }) {
  const failed = checks.filter(({ healthy }) => !healthy).length;
  return (
    <div
      role="img"
      aria-label={`${checks.length} recent checks, ${failed} failed`}
      className="flex h-6 items-end gap-0.5"
    >
      {checks.map(({ healthy, checkedAt }) => (
        <span
          key={checkedAt}
          title={`${healthy ? 'Responding' : 'Failed'}, ${formatDateTime(checkedAt)}`}
          className={`w-1 rounded-full ${healthy ? 'h-4 bg-good' : 'h-6 bg-critical'}`}
        />
      ))}
    </div>
  );
}
