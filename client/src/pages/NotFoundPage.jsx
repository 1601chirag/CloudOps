import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/ui/states.jsx';

export function NotFoundPage() {
  return (
    <EmptyState
      icon={Compass}
      title="Page not found"
      message="The address may be mistyped, or the page may have moved."
      action={
        <Link to="/" className="text-sm font-medium text-accent hover:underline">
          Go to the dashboard
        </Link>
      }
    />
  );
}
