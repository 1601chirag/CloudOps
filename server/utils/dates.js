const DAY_IN_MS = 24 * 60 * 60 * 1000;

export function lastDays(count, timezone, now = new Date()) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(now);
  const todayUtc = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: count }, (_, index) =>
    new Date(todayUtc - (count - 1 - index) * DAY_IN_MS).toISOString().slice(0, 10),
  );
}

export function beforeLastDays(count, now = new Date()) {
  return new Date(now.getTime() - (count + 1) * DAY_IN_MS);
}
