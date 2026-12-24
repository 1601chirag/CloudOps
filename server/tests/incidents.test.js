import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { MISSING_ID, signIn, setUpDatabase } from './helpers/testApi.js';

setUpDatabase();

let api;
let service;
beforeEach(async () => {
  api = await signIn();
  service = await api.createService();
});

const update = (incident, changes) => api.patch(`/incidents/${incident.id}`, changes);

describe('incident CRUD', () => {
  it('reports, reads, updates and deletes an incident', async () => {
    const created = await api.post('/incidents', {
      title: 'Timeouts',
      description: 'Slow',
      severity: 'High',
      service: service.id,
    });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({
      status: 'Open',
      resolvedAt: null,
      service: { id: service.id, name: 'Payments API' },
      source: 'user',
    });

    const incident = created.body.data;
    const updated = await update(incident, { title: 'Checkout timeouts' });
    expect(updated.body.data.title).toBe('Checkout timeouts');
    expect((await api.delete(`/incidents/${incident.id}`)).status).toBe(204);
    expect((await api.get(`/incidents/${incident.id}`)).status).toBe(404);
  });

  it('filters by active status, severity and service', async () => {
    const other = await api.createService({ name: 'Other' });
    const resolved = await api.createIncident(service, { title: 'Old', severity: 'Low' });
    await update(resolved, { status: 'Resolved' });
    await api.createIncident(service, { title: 'New' });
    await api.createIncident(other, { title: 'Elsewhere', severity: 'Low' });

    const titles = async (query) =>
      (await api.get(`/incidents?${query}`)).body.data.map((incident) => incident.title);
    expect(await titles('status=Active')).toEqual(['Elsewhere', 'New']);
    expect(await titles('severity=Low')).toEqual(['Elsewhere', 'Old']);
    expect(await titles(`service=${service.id}`)).toEqual(['New', 'Old']);
  });

  it('rejects missing fields, a bad severity and unknown services', async () => {
    const missing = await api.post('/incidents', {});
    expect(missing.body.error.details.map((detail) => detail.field)).toEqual([
      'title',
      'description',
      'severity',
      'service',
    ]);

    const fields = { title: 'T', description: 'D', service: service.id };
    expect((await api.post('/incidents', { ...fields, severity: 'Huge' })).status).toBe(400);
    const unknown = { ...fields, severity: 'Low', service: MISSING_ID };
    expect((await api.post('/incidents', unknown)).status).toBe(404);
    expect((await api.get('/incidents/bad-id')).status).toBe(400);
  });
});

describe('incidents drive service health', () => {
  it.each([
    ['Low', 'Operational'],
    ['Medium', 'Degraded'],
    ['High', 'Degraded'],
    ['Critical', 'Down'],
  ])('a %s incident makes the service %s', async (severity, expected) => {
    await api.createIncident(service, { severity });
    expect(await api.statusOf(service)).toBe(expected);
  });

  it('uses the worst active incident and recovers as they are resolved', async () => {
    const critical = await api.createIncident(service, { severity: 'Critical' });
    const medium = await api.createIncident(service, { severity: 'Medium' });
    await update(critical, { status: 'Resolved' });
    expect(await api.statusOf(service)).toBe('Degraded');
    await update(medium, { status: 'Resolved' });
    expect(await api.statusOf(service)).toBe('Operational');
  });

  it('reacts to severity changes, reopening and deletion', async () => {
    const incident = await api.createIncident(service, { severity: 'Low' });
    await update(incident, { severity: 'Critical' });
    expect(await api.statusOf(service)).toBe('Down');

    const resolved = await update(incident, { status: 'Resolved' });
    expect(resolved.body.data.resolvedAt).toEqual(expect.any(String));
    const reopened = await update(incident, { status: 'Investigating' });
    expect(reopened.body.data.resolvedAt).toBeNull();
    expect(await api.statusOf(service)).toBe('Down');

    await api.delete(`/incidents/${incident.id}`);
    expect(await api.statusOf(service)).toBe('Operational');
  });

  it('updates both services when an incident moves', async () => {
    const other = await api.createService({ name: 'Other' });
    const incident = await api.createIncident(service, { severity: 'Critical' });
    const moved = await update(incident, { service: other.id });
    expect(moved.body.data.serviceName).toBe('Other');
    expect(await api.statusOf(service)).toBe('Operational');
    expect(await api.statusOf(other)).toBe('Down');
  });

  it('keeps a status set by hand after incidents are resolved', async () => {
    await api.patch(`/services/${service.id}`, { status: 'Degraded' });
    const incident = await api.createIncident(service, { severity: 'Critical' });
    expect(await api.statusOf(service)).toBe('Down');
    await update(incident, { status: 'Resolved' });
    expect(await api.statusOf(service)).toBe('Degraded');
  });

  it('settles on the right status when incidents change at the same time', async () => {
    const severities = ['Low', 'Medium', 'High', 'Critical', 'Medium', 'Low'];
    const incidents = await Promise.all(
      severities.map((severity) => api.createIncident(service, { severity })),
    );
    expect(await api.statusOf(service)).toBe('Down');
    await Promise.all(incidents.map((incident) => update(incident, { status: 'Resolved' })));
    expect(await api.statusOf(service)).toBe('Operational');
  });

  it('notices an incident saved between reading incidents and writing the status', async () => {
    const writeStatus = Service.findByIdAndUpdate.bind(Service);
    vi.spyOn(Service, 'findByIdAndUpdate').mockImplementationOnce(async (...args) => {
      await Incident.create({
        title: 'Arrived mid-calculation',
        description: 'Saved by another request',
        severity: 'Critical',
        service: service.id,
        serviceName: service.name,
        owner: api.user.id,
      });
      return writeStatus(...args);
    });
    try {
      await api.createIncident(service, { severity: 'High' });
    } finally {
      vi.restoreAllMocks();
    }
    expect(await api.statusOf(service)).toBe('Down');
  });

  it('will not reopen an incident whose service was deleted', async () => {
    const incident = await api.createIncident(service);
    await update(incident, { status: 'Resolved' });
    await api.delete(`/services/${service.id}`);
    const response = await update(incident, { status: 'Open' });
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('SERVICE_DELETED');
  });
});
