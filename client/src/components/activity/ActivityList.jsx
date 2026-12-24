import { Rocket, Server, TriangleAlert } from 'lucide-react';
import { formatDateTime, formatRelative } from '../../utils/format.js';

const ICONS = { service: Server, incident: TriangleAlert, deployment: Rocket };

export function ActivityList({ activities }) {
  return (
    <ol className="divide-y divide-line">
      {activities.map(({ id, entityType, message, actorName, createdAt }) => {
        const Icon = ICONS[entityType];
        return (
          <li key={id} className="flex gap-3 px-4 py-3 text-sm">
            <Icon className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" />
            <div className="min-w-0">
              <p className="break-words">{message}</p>
              <p className="mt-0.5 text-xs text-muted">
                {actorName},{' '}
                <time dateTime={createdAt} title={formatDateTime(createdAt)}>
                  {formatRelative(createdAt)}
                </time>
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
