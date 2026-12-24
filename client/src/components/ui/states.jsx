import { CloudOff, LoaderCircle } from 'lucide-react';
import { Button } from './Button.jsx';

export function LoadingState({ label = 'Loading' }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 px-4 py-16 text-sm text-muted">
      <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
      {label}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <div className="flex flex-col items-center px-4 py-14 text-center">
      <Icon className="size-6 text-slate-400" aria-hidden="true" />
      <p className="mt-3 text-sm font-medium">{title}</p>
      {message && <p className="mt-1 max-w-sm text-sm text-muted">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert">
      <EmptyState
        icon={CloudOff}
        title="This could not be loaded"
        message={message}
        action={
          onRetry && (
            <Button variant="secondary" onClick={onRetry}>
              Try again
            </Button>
          )
        }
      />
    </div>
  );
}
