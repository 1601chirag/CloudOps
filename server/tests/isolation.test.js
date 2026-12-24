import { beforeEach, describe, expect, it } from 'vitest';
import { signIn, setUpDatabase } from './helpers/testApi.js';

setUpDatabase();

let asha;
let ravi;
let service;
let incident;
let deployment;
beforeEach(async () => {
  asha = await signIn('Asha');
  ravi = await signIn('Ravi');
  service = await asha.createService();
  incident = await asha.createIncident(service);
  const response = await asha.post('/deployments', {
    service: service.id,
    version: '1.0.0',
    environment: 'Production',
  });
  deployment = response.body.data;
});

describe('accounts are private', () => {
  it('starts a new account with nothing in it', async () => {
    for (const path of ['/services', '/incidents', '/deployments', '/activities']) {
      const response = await ravi.get(path);
      expect(response.body.data).toEqual([]);
      expect(response.body.pagination.total).toBe(0);
    }
    const { data } = (await ravi.get('/dashboard')).body;
    expect(data.services.total).toBe(0);
    expect(data.incidents).toMatchObject({ active: 0, resolved: 0 });
    expect(data.deployments.total).toBe(0);
    expect(data.incidentTrend.every((day) => day.reported === 0)).toBe(true);
    expect(data.deploymentTrend.every((day) => day.inProgress === 0)).toBe(true);
    expect(data.recentActivity).toEqual([]);
    expect(data.monitoring).toMatchObject({ monitored: 0, services: [] });
  });

  it('hides records of another account behind a 404', async () => {
    const attempts = await Promise.all([
      ravi.get(`/services/${service.id}`),
      ravi.patch(`/services/${service.id}`, { region: 'x' }),
      ravi.delete(`/services/${service.id}`),
      ravi.get(`/services/${service.id}/checks`),
      ravi.post(`/services/${service.id}/checks`),
      ravi.get(`/incidents/${incident.id}`),
      ravi.patch(`/incidents/${incident.id}`, { status: 'Resolved' }),
      ravi.delete(`/incidents/${incident.id}`),
      ravi.get(`/deployments/${deployment.id}`),
      ravi.patch(`/deployments/${deployment.id}`, { status: 'Failed' }),
    ]);
    expect(attempts.map((response) => response.status)).toEqual(Array(10).fill(404));
    expect((await asha.get(`/incidents/${incident.id}`)).body.data.status).toBe('Open');
    expect((await asha.get(`/deployments/${deployment.id}`)).body.data.status).toBe('In Progress');
  });

  it('does not let one account attach records to the service of another', async () => {
    const own = await ravi.createService({ name: 'Own service' });
    const ownIncident = await ravi.createIncident(own);
    const attempts = await Promise.all([
      ravi.post('/incidents', {
        title: 'T',
        description: 'D',
        severity: 'Critical',
        service: service.id,
      }),
      ravi.patch(`/incidents/${ownIncident.id}`, { service: service.id }),
      ravi.post('/deployments', { service: service.id, version: '1.0.0', environment: 'Staging' }),
    ]);
    expect(attempts.map((response) => response.status)).toEqual([404, 404, 404]);
    expect(await asha.statusOf(service)).toBe('Degraded');
  });

  it('lets two accounts use the same service name', async () => {
    const response = await ravi.post('/services', {
      name: service.name,
      environment: service.environment,
      region: 'eu-west-1',
    });
    expect(response.status).toBe(201);
  });
});
