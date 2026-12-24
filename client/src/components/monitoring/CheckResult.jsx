import { CircleCheck, CircleX, Clock } from 'lucide-react';

export function CheckResult({ check }) {
  if (!check) {
    return (
      <span className="inline-flex items-center gap-1.5 text-muted">
        <Clock className="size-4 shrink-0" aria-hidden="true" />
        Waiting for the first check
      </span>
    );
  }
  const Icon = check.healthy ? CircleCheck : CircleX;
  return (
    <span className={`inline-flex items-center gap-1.5 ${check.healthy ? 'text-green-800' : 'text-red-800'}`}>
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {check.healthy ? `Responding, HTTP ${check.statusCode}` : check.error}
    </span>
  );
}
