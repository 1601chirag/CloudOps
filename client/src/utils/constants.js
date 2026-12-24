export const ENVIRONMENTS = ['Development', 'Staging', 'Production'];
export const SERVICE_STATUSES = ['Operational', 'Degraded', 'Down'];
export const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
export const INCIDENT_STATUSES = ['Open', 'Investigating', 'Resolved'];
export const CHECK_INTERVALS = [
  { value: '30', label: 'Every 30 seconds' },
  { value: '60', label: 'Every minute' },
  { value: '300', label: 'Every 5 minutes' },
];
export const DEPLOYMENT_STATUSES = ['In Progress', 'Successful', 'Failed'];

export const REFRESH_MS = 5_000;
