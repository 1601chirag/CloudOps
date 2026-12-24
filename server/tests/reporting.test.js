import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Activity } from '../models/Activity.js';
import { Incident } from '../models/Incident.js';
import { beforeLastDays, lastDays } from '../utils/dates.js';
import { signIn, setUpDatabase } from './helpers/testApi.js';

setUpDatabase();

let api;
beforeEach(async () => {
  api = await signIn();
});

const HOUR_MS = 60 * 60 * 1000;

async function createResolvedIncident(account, service, title, hours) {
  const incident = await account.createIncident(service, { title });
  await account.patch(`/incidents/${incident.id}`, { status: 'Resolved' });
  const createdAt = new Date('2026-01-05T00:00:00Z');
  const resolvedAt = new Date(createdAt.getTime() + hours * HOUR_MS);
  await Incident.collection.updateOne({ title }, { $set: { createdAt, resolvedAt } });
}

describe('dashboard', () => {
  it('returns zeros and a full calendar for an empty database', async () => {
    const { data } = (await api.get('/dashboard?days=7')).body;
    expect(data.services).toEqual({
      total: 0,
      byStatus: { Operational: 0, Degraded: 0, Down: 0 },
    });
    expect(data.incidentTrend).toHaveLength(7);
    expect(data.incidentTrend.every((day) => day.reported === 0)).toBe(true);
  });

  it('matches the records in the database', async () => {
    const service = await api.createService();
    await api.createService({ name: 'Healthy' });
    await api.createIncident(service, { severity: 'High' });
    const resolved = await api.createIncident(service, { severity: 'Critical' });
    await api.patch(`/incidents/${resolved.id}`, { status: 'Resolved' });
    const deployment = { service: service.id, version: '1.0.0', environment: 'Production' };
    await api.post('/deployments', { ...deployment, status: 'Failed' });
    await api.post('/deployments', deployment);

    const { data } = (await api.get('/dashboard?days=7')).body;
    expect(data.services.byStatus).toEqual({ Operational: 1, Degraded: 1, Down: 0 });
    expect(data.incidents).toMatchObject({ active: 1, resolved: 1 });
    expect(data.deployments.total).toBe(2);
    expect(data.incidentTrend.at(-1)).toMatchObject({ reported: 2, resolved: 1 });
    expect(data.deploymentTrend.at(-1)).toMatchObject({ failed: 1, inProgress: 1, successful: 0 });
    expect(data.recentActivity).toHaveLength(8);
  });

  it('puts an event on the day it happened in the timezone of the viewer', async () => {
    const service = await api.createService();
    const incident = await api.createIncident(service);
    const today = new Date().toISOString().slice(0, 10);
    const createdAt = new Date(Date.parse(`${today}T00:00:00Z`) - 4 * 60 * 60 * 1000);
    await Incident.collection.updateOne({ title: incident.title }, { $set: { createdAt } });

    const dayOf = async (timezone) => {
      const path = `/dashboard?days=7&timezone=${encodeURIComponent(timezone)}`;
      const { data } = (await api.get(path)).body;
      return data.incidentTrend.find((day) => day.reported === 1).date;
    };
    expect(await dayOf('UTC')).toBe(createdAt.toISOString().slice(0, 10));
    expect(await dayOf('Asia/Kolkata')).toBe(today);
  });

  it('averages the resolution time of resolved incidents only', async () => {
    const service = await api.createService();
    await createResolvedIncident(api, service, 'One hour', 1);
    await createResolvedIncident(api, service, 'Two hours', 2);
    await createResolvedIncident(api, service, 'Six hours', 6);
    await api.createIncident(service, { title: 'Still open' });

    const { data } = (await api.get('/dashboard?days=7')).body;
    expect(data.incidents).toMatchObject({ active: 1, resolved: 3 });
    expect(data.incidents.averageResolutionMs).toBe(3 * HOUR_MS);
  });

  it('has no average resolution time when nothing is resolved', async () => {
    const service = await api.createService();
    await api.createIncident(service);

    const { data } = (await api.get('/dashboard?days=7')).body;
    expect(data.incidents.averageResolutionMs).toBeNull();
  });

  it('leaves the incidents of another account out of the average resolution time', async () => {
    const ravi = await signIn('Ravi');
    await createResolvedIncident(api, await api.createService(), 'Resolved by Asha', 2);
    await createResolvedIncident(ravi, await ravi.createService(), 'Resolved by Ravi', 10);

    const { data } = (await api.get('/dashboard?days=7')).body;
    expect(data.incidents.averageResolutionMs).toBe(2 * HOUR_MS);
  });

  it('rejects an unknown timezone and an oversized range', async () => {
    expect((await api.get('/dashboard?timezone=Mars/Base')).status).toBe(400);
    expect((await api.get('/dashboard?days=9999')).status).toBe(400);
  });
});

describe('calendar days', () => {
  it('does not skip or repeat a day across a daylight saving change', () => {
    const now = new Date('2026-03-10T03:30:00Z');
    expect(lastDays(4, 'America/New_York', now)).toEqual([
      '2026-03-06',
      '2026-03-07',
      '2026-03-08',
      '2026-03-09',
    ]);
    expect(beforeLastDays(4, now) < new Date('2026-03-06T05:00:00Z')).toBe(true);
  });
});

describe('activity log', () => {
  it('records actions, newest first, with the person who did them', async () => {
    const service = await api.createService();
    await api.patch(`/services/${service.id}`, { region: 'eu-west-1' });
    const incident = await api.createIncident(service, { severity: 'High' });
    await api.patch(`/incidents/${incident.id}`, { status: 'Resolved' });

    const { data } = (await api.get('/activities')).body;
    expect(data.map((activity) => activity.action)).toEqual([
      'service.status_changed',
      'incident.resolved',
      'service.status_changed',
      'incident.created',
      'service.updated',
      'service.created',
    ]);
    expect(data[0].actorName).toBe('Asha');

    const filtered = (await api.get('/activities?entityType=incident')).body;
    expect(filtered.pagination.total).toBe(2);
  });

  it('does not log an update that changes nothing', async () => {
    const service = await api.createService();
    await api.patch(`/services/${service.id}`, { region: service.region });
    expect(await Activity.countDocuments()).toBe(1);
  });

  it('does not fail the request when logging fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Activity, 'create').mockRejectedValue(new Error('disk full'));
    try {
      expect((await api.createService()).name).toBe('Payments API');
    } finally {
      vi.restoreAllMocks();
    }
  });
});
