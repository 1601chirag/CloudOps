import http from 'node:http';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { env } from '../config/env.js';
import { HealthCheck } from '../models/HealthCheck.js';
import { Service } from '../models/Service.js';
import { runDueChecks } from '../services/monitoringService.js';
import { isPrivateAddress, probe } from '../utils/probe.js';
import { signIn, setUpDatabase } from './helpers/testApi.js';

setUpDatabase();

let api;
let target;
let statusCode;
let url;
beforeEach(async () => {
  statusCode = 200;
  target = http.createServer((req, res) => {
    if (req.url === '/silent') return;
    res.writeHead(statusCode).end('ok');
  });
  await new Promise((resolve) => target.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${target.address().port}/`;
  api = await signIn();
});
afterEach(() => {
  env.ALLOW_PRIVATE_MONITORS = true;
  target.closeAllConnections();
  return new Promise((resolve) => target.close(resolve));
});

const makeDue = () => Service.updateMany({}, { nextCheckAt: new Date(0) });
async function runChecks(times = 1) {
  for (let count = 0; count < times; count += 1) {
    await makeDue();
    await runDueChecks();
  }
}
const incidents = async (query = '') => (await api.get(`/incidents?${query}`)).body.data;

describe('scheduled checks', () => {
  it('checks a service that is due and stores the result', async () => {
    const service = await api.createService({ monitorUrl: url, checkIntervalSeconds: 30 });
    await runDueChecks();

    const { data } = (await api.get(`/services/${service.id}/checks`)).body;
    expect(data.checks).toHaveLength(1);
    expect(data.checks[0]).toMatchObject({ healthy: true, statusCode: 200, error: null });
    expect(data.lastDay).toMatchObject({ checks: 1, uptimePercent: 100 });

    const { nextCheckAt } = (await api.get(`/services/${service.id}`)).body.data;
    expect(Date.parse(nextCheckAt)).toBeGreaterThan(Date.now() + 20_000);
    await runDueChecks();
    expect(await HealthCheck.countDocuments()).toBe(1);
  });

  it('ignores services without an address', async () => {
    await api.createService();
    await runChecks();
    expect(await HealthCheck.countDocuments()).toBe(0);
  });

  it('opens one incident after two failures and resolves it on recovery', async () => {
    const service = await api.createService({ monitorUrl: url });
    statusCode = 503;
    await runChecks();
    expect(await incidents()).toEqual([]);

    await runChecks(3);
    const opened = await incidents('status=Active');
    expect(opened).toHaveLength(1);
    expect(opened[0]).toMatchObject({ source: 'monitor', severity: 'Critical' });
    expect(opened[0].description).toContain('HTTP 503');
    expect(await api.statusOf(service)).toBe('Down');

    statusCode = 200;
    await runChecks();
    expect((await incidents())[0].status).toBe('Resolved');
    expect(await api.statusOf(service)).toBe('Operational');

    const { data } = (await api.get('/activities?entityType=incident')).body;
    expect(data.map(({ action, actorName }) => [action, actorName])).toEqual([
      ['incident.resolved', 'Monitor'],
      ['incident.created', 'Monitor'],
    ]);
    const { lastDay } = (await api.get(`/services/${service.id}/checks`)).body.data;
    expect(lastDay).toMatchObject({ checks: 5, uptimePercent: 20 });
  });

  it('does not reopen an outage that a person resolved, but reports the next one', async () => {
    await api.createService({ monitorUrl: url });
    statusCode = 500;
    await runChecks(2);
    const [incident] = await incidents();
    await api.patch(`/incidents/${incident.id}`, { status: 'Resolved' });
    await runChecks(2);
    expect(await incidents('status=Active')).toEqual([]);

    statusCode = 200;
    await runChecks();
    statusCode = 500;
    await runChecks(2);
    expect(await incidents('status=Active')).toHaveLength(1);
  });

  it('leaves incidents reported by people alone', async () => {
    const service = await api.createService({ monitorUrl: url });
    await api.createIncident(service, { severity: 'High' });
    await runChecks();
    expect(await incidents('status=Active')).toHaveLength(1);
  });

  it('starts again when the address changes', async () => {
    const service = await api.createService({ monitorUrl: url });
    statusCode = 500;
    await runChecks();
    const response = await api.patch(`/services/${service.id}`, { monitorUrl: `${url}new` });
    expect(response.body.data).toMatchObject({ lastCheck: null, failedChecks: 0 });
    await runChecks();
    expect(await incidents()).toEqual([]);
  });

  it('removes the check history with the service', async () => {
    const service = await api.createService({ monitorUrl: url });
    await runChecks();
    await api.delete(`/services/${service.id}`);
    expect(await HealthCheck.countDocuments()).toBe(0);
  });
});

describe('checking on demand', () => {
  it('returns the result, and refuses when there is nothing to check', async () => {
    const monitored = await api.createService({ monitorUrl: url });
    const other = await api.createService({ name: 'Other' });
    const response = await api.post(`/services/${monitored.id}/checks`);
    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({ healthy: true, statusCode: 200 });
    const refused = await api.post(`/services/${other.id}/checks`);
    expect(refused.body.error.code).toBe('NOT_MONITORED');
  });

  it('runs one check at a time for a service', async () => {
    const service = await api.createService({ monitorUrl: url });
    await Service.updateOne({ _id: service.id }, { checkingUntil: new Date(Date.now() + 10_000) });
    const response = await api.post(`/services/${service.id}/checks`);
    expect(response.body.error.code).toBe('CHECK_RUNNING');
  });

  it('shows monitored services on the dashboard', async () => {
    const service = await api.createService({ monitorUrl: url });
    await api.post(`/services/${service.id}/checks`);
    const { monitoring } = (await api.get('/dashboard')).body.data;
    expect(monitoring.monitored).toBe(1);
    expect(monitoring.lastDay.checks).toBe(1);
    expect(monitoring.services[0]).toMatchObject({ id: service.id, history: [{ healthy: true }] });
  });
});

describe('monitor addresses', () => {
  it.each(['ftp://example.com', 'javascript:alert(1)', 'example.com', 'https://user:pw@example.com'])(
    'rejects %s',
    async (monitorUrl) => {
      const response = await api.post('/services', {
        name: 'A',
        environment: 'Staging',
        region: 'x',
        monitorUrl,
      });
      expect(response.status).toBe(400);
      expect(response.body.error.details[0].field).toBe('monitorUrl');
    },
  );

  it('rejects an interval that is not offered', async () => {
    const service = await api.createService();
    const response = await api.patch(`/services/${service.id}`, { checkIntervalSeconds: 1 });
    expect(response.status).toBe(400);
  });

  it('reports refused connections and silent servers', async () => {
    const options = { allowPrivate: true, timeoutMs: 200 };
    expect((await probe('http://127.0.0.1:1/', options)).error).toBe('Connection refused');
    expect((await probe(`${url}silent`, options)).error).toBe('No response in time');
  });

  it('does not reach private networks when they are not allowed', async () => {
    env.ALLOW_PRIVATE_MONITORS = false;
    const { port } = target.address();
    for (const host of ['127.0.0.1', 'localhost', '[::1]', '[::ffff:127.0.0.1]', '2130706433']) {
      const service = await api.createService({ name: host, monitorUrl: `http://${host}:${port}/` });
      const { data } = (await api.post(`/services/${service.id}/checks`)).body;
      expect(data).toMatchObject({
        healthy: false,
        error: 'Private network addresses are not allowed',
      });
    }
    expect(isPrivateAddress('169.254.169.254')).toBe(true);
    expect(isPrivateAddress('8.8.8.8')).toBe(false);
    expect(isPrivateAddress('2606:4700:4700::1111')).toBe(false);
  });
});
