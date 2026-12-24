import { useEffect, useState } from 'react';
import { formatRelative } from '../../utils/format.js';

export function LiveIndicator({ updatedAt, stale }) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <p className="flex items-center gap-2 text-sm whitespace-nowrap text-muted tabular-nums">
      <span className="relative flex size-2" aria-hidden="true">
        {!stale && (
          <span className="absolute inline-flex size-full rounded-full bg-good opacity-60 motion-safe:animate-ping" />
        )}
        <span className={`relative inline-flex size-2 rounded-full ${stale ? 'bg-warning' : 'bg-good'}`} />
      </span>
      {stale ? 'Reconnecting, last updated' : 'Live, updated'} {formatRelative(updatedAt, now)}
    </p>
  );
}
