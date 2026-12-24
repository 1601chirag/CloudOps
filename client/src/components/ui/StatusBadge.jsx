import {
  ChevronDown,
  ChevronsUp,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  CircleDot,
  CircleX,
  Equal,
  LoaderCircle,
  Search,
} from 'lucide-react';

const GREEN = 'bg-green-50 text-green-800';
const AMBER = 'bg-amber-50 text-amber-900';
const RED = 'bg-red-50 text-red-800';
const BLUE = 'bg-blue-50 text-blue-800';
const GRAY = 'bg-slate-100 text-slate-700';

const STYLES = {
  Operational: [CircleCheck, GREEN],
  Degraded: [CircleAlert, AMBER],
  Down: [CircleX, RED],
  Open: [CircleDot, RED],
  Investigating: [Search, AMBER],
  Resolved: [CircleCheck, GREEN],
  'In Progress': [LoaderCircle, BLUE],
  Successful: [CircleCheck, GREEN],
  Failed: [CircleX, RED],
  Low: [ChevronDown, GRAY],
  Medium: [Equal, BLUE],
  High: [ChevronUp, AMBER],
  Critical: [ChevronsUp, RED],
};

export function StatusBadge({ value }) {
  const [Icon, colors] = STYLES[value];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${colors}`}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {value}
    </span>
  );
}
