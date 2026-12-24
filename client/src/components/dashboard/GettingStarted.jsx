import { Activity, Rocket, Server } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Panel } from '../ui/Page.jsx';

const STEPS = [
  {
    icon: Server,
    title: 'Add a service',
    text: 'An API, website or worker you look after. Include its web address if it has one.',
    to: '/services',
    link: 'Go to services',
  },
  {
    icon: Activity,
    title: 'Let the server watch it',
    text: 'It is checked on a schedule. If it stops responding, an incident opens by itself.',
  },
  {
    icon: Rocket,
    title: 'Record your deployments',
    text: 'When something breaks, you can see what changed just before.',
    to: '/deployments',
    link: 'Go to deployments',
  },
];

export function GettingStarted({ name }) {
  return (
    <Panel title={`Welcome, ${name}. Your workspace is empty and private to you.`} className="mb-6">
      <ol className="grid gap-6 p-4 md:grid-cols-3">
        {STEPS.map(({ icon: Icon, title, text, to, link }) => (
          <li key={title} className="text-sm">
            <Icon className="size-5 text-accent" aria-hidden="true" />
            <p className="mt-2 font-medium">{title}</p>
            <p className="mt-1 text-muted">{text}</p>
            {to && (
              <Link to={to} className="mt-2 inline-block font-medium text-accent hover:underline">
                {link}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </Panel>
  );
}
