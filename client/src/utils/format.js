const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const time = new Intl.DateTimeFormat(undefined, { timeStyle: 'medium' });
const chartDay = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

const UNITS = [
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
  ['second', 1],
];

export const formatDateTime = (value) => dateTime.format(new Date(value));
export const formatDate = (value) => date.format(new Date(value));
export const formatTime = (value) => time.format(new Date(value));
export const formatChartDay = (day) => chartDay.format(new Date(day));

export function formatDuration(milliseconds) {
  if (milliseconds === null) return 'None yet';
  const totalMinutes = Math.floor(milliseconds / 60_000);
  if (totalMinutes < 1) return 'Under 1 minute';
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours === 0 ? `${minutes}m` : `${hours}h ${minutes}m`;
}

export function formatRelative(value, now = Date.now()) {
  const secondsAgo = (now - new Date(value).getTime()) / 1000;
  if (secondsAgo > 7 * 86_400) return formatDate(value);
  for (const [unit, seconds] of UNITS) {
    if (secondsAgo >= seconds) return relative.format(-Math.floor(secondsAgo / seconds), unit);
  }
  return 'just now';
}
