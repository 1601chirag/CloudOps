import { beforeEach, describe, expect, it } from 'vitest';
import { Service } from '../models/Service.js';
import { MISSING_ID, signIn, setUpDatabase } from './helpers/testApi.js';

setUpDatabase();

let api;
beforeEach(async () => {
  api = await signIn();
});

describe('service CRUD', () => {
  it('creates a service and saves it in MongoDB', async () => {
    const response = await api.post('/services', {
      name: '  Payments API ',
      environment: 'Production',
      region: 'ap-south-1',
      owner: MISSING_ID,
    });
    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({ name: 'Payments API', status: 'Operational' });

    const stored = await Service.findById(response.body.data.id);
    expect(stored.region).toBe('ap-south-1');
    expect(String(stored.owner)).toBe(api.user.id);
  });

  it('updates and deletes a service', async () => {
    const service = await api.createService();
    const updated = await api.patch(`/services/${service.id}`, { region: 'eu-west-1' });
    expect(updated.body.data).toMatchObject({ region: 'eu-west-1', name: 'Payments API' });

    expect((await api.delete(`/services/${service.id}`)).status).toBe(204);
    expect((await api.get(`/services/${service.id}`)).status).toBe(404);
  });

  it('allows the same name only in a different environment', async () => {
    await api.createService();
    const fields = { name: 'payments api', region: 'ap-south-1' };
    const duplicate = await api.post('/services', { ...fields, environment: 'Production' });
    const other = await api.post('/services', { ...fields, environment: 'Staging' });
    expect(duplicate.status).toBe(409);
    expect(other.status).toBe(201);
  });

  it('filters, searches literally and paginates', async () => {
    await api.createService({ name: 'Alpha (v2)' });
    await api.createService({ name: 'Beta', environment: 'Staging' });
    await api.createService({ name: 'Gamma', status: 'Down' });

    const names = async (query) =>
      (await api.get(`/services?${query}`)).body.data.map((service) => service.name);
    expect(await names('search=(v')).toEqual(['Alpha (v2)']);
    expect(await names('search=.*')).toEqual([]);
    expect(await names('environment=Staging')).toEqual(['Beta']);
    expect(await names('status=Down')).toEqual(['Gamma']);

    const page = await api.get('/services?limit=2&page=2');
    expect(page.body.data).toHaveLength(1);
    expect(page.body.pagination).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });
});

describe('service validation', () => {
  it.each([
    ['a missing name', { environment: 'Production', region: 'x' }, 'name'],
    ['a blank name', { name: '   ', environment: 'Production', region: 'x' }, 'name'],
    ['an unknown environment', { name: 'A', environment: 'Moon', region: 'x' }, 'environment'],
  ])('rejects %s', async (_, body, field) => {
    const response = await api.post('/services', body);
    expect(response.status).toBe(400);
    expect(response.body.error.details[0].field).toBe(field);
  });

  it('rejects an empty update, a malformed ID and a bad page size', async () => {
    const service = await api.createService();
    expect((await api.patch(`/services/${service.id}`, {})).status).toBe(400);
    expect((await api.get('/services/not-an-id')).status).toBe(400);
    expect((await api.get('/services?limit=5000')).status).toBe(400);
  });

  it('returns 404 for a service that does not exist', async () => {
    expect((await api.patch(`/services/${MISSING_ID}`, { region: 'x' })).status).toBe(404);
    expect((await api.delete(`/services/${MISSING_ID}`)).status).toBe(404);
  });
});

describe('service rules', () => {
  it('refuses a status healthier than active incidents allow', async () => {
    const service = await api.createService();
    await api.createIncident(service, { severity: 'High', title: 'Slow queries' });

    const healthy = await api.patch(`/services/${service.id}`, { status: 'Operational' });
    expect(healthy.status).toBe(409);
    expect(healthy.body.error.message).toContain('Slow queries');

    const worse = await api.patch(`/services/${service.id}`, { status: 'Down' });
    expect(worse.body.data.status).toBe('Down');
  });

  it('refuses to delete a service with an active incident or a running deployment', async () => {
    const service = await api.createService();
    const incident = await api.createIncident(service, { severity: 'Low' });
    expect((await api.delete(`/services/${service.id}`)).body.error.code).toBe('ACTIVE_INCIDENTS');

    await api.patch(`/incidents/${incident.id}`, { status: 'Resolved' });
    const deployment = await api.post('/deployments', {
      service: service.id,
      version: '1.0.0',
      environment: 'Production',
    });
    expect((await api.delete(`/services/${service.id}`)).body.error.code).toBe('DEPLOYMENT_RUNNING');

    await api.patch(`/deployments/${deployment.body.data.id}`, { status: 'Failed' });
    expect((await api.delete(`/services/${service.id}`)).status).toBe(204);
  });

  it('keeps history readable after a rename and a deletion', async () => {
    const service = await api.createService();
    const incident = await api.createIncident(service);
    await api.patch(`/incidents/${incident.id}`, { status: 'Resolved' });
    await api.patch(`/services/${service.id}`, { name: 'Billing API' });
    await api.delete(`/services/${service.id}`);

    const response = await api.get(`/incidents/${incident.id}`);
    expect(response.body.data).toMatchObject({ service: null, serviceName: 'Billing API' });
  });
});
