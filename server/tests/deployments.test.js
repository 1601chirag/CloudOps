import { beforeEach, describe, expect, it } from 'vitest';
import { MISSING_ID, signIn, setUpDatabase } from './helpers/testApi.js';

setUpDatabase();

let api;
let service;
beforeEach(async () => {
  api = await signIn();
  service = await api.createService();
});

const deploy = (overrides) =>
  api.post('/deployments', {
    service: service.id,
    version: '1.0.0',
    environment: 'Production',
    ...overrides,
  });

describe('deployments', () => {
  it('starts, finishes and lists a deployment', async () => {
    const created = await deploy({ version: 'v1.2.3-beta.1', notes: 'First release' });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ status: 'In Progress', completedAt: null });

    const { id } = created.body.data;
    const finished = await api.patch(`/deployments/${id}`, { status: 'Successful' });
    expect(finished.body.data).toMatchObject({
      status: 'Successful',
      completedAt: expect.any(String),
    });

    const list = await api.get('/deployments?status=Successful&environment=Production');
    expect(list.body.data.map((deployment) => deployment.id)).toEqual([id]);
  });

  it('records a deployment that already finished', async () => {
    const response = await deploy({ status: 'Failed' });
    expect(response.body.data.completedAt).toEqual(expect.any(String));
  });

  it('does not change a finished deployment', async () => {
    const { id } = (await deploy({ status: 'Successful' })).body.data;
    const response = await api.patch(`/deployments/${id}`, { status: 'Failed' });
    expect(response.status).toBe(409);
    expect((await api.get(`/deployments/${id}`)).body.data.status).toBe('Successful');
  });

  it('allows one deployment in progress per service and environment', async () => {
    const responses = await Promise.all([deploy(), deploy({ version: '1.0.1' })]);
    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
    expect((await deploy({ environment: 'Staging' })).status).toBe(201);
  });

  it('lets only one of two simultaneous results win', async () => {
    const { id } = (await deploy()).body.data;
    const responses = await Promise.all([
      api.patch(`/deployments/${id}`, { status: 'Successful' }),
      api.patch(`/deployments/${id}`, { status: 'Failed' }),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
  });

  it.each([
    ['a version that is not semantic', { version: 'latest' }],
    ['a missing environment', { environment: undefined }],
    ['a malformed service ID', { service: 'abc' }],
  ])('rejects %s', async (_, overrides) => {
    expect((await deploy(overrides)).status).toBe(400);
  });

  it('returns 404 for unknown services and deployments', async () => {
    expect((await deploy({ service: MISSING_ID })).status).toBe(404);
    const response = await api.patch(`/deployments/${MISSING_ID}`, { status: 'Failed' });
    expect(response.status).toBe(404);
  });
});
