import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import { createApp } from '../../app.js';
import { connectDatabase, disconnectDatabase } from '../../config/database.js';

export const app = createApp({ authAttemptLimit: 1000 });
export const MISSING_ID = '64b000000000000000000000';

export function setUpDatabase() {
  let mongo;
  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await connectDatabase(mongo.getUri());
  });
  beforeEach(async () => {
    await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})));
  });
  afterAll(async () => {
    await disconnectDatabase();
    await mongo?.stop();
  });
}

export async function signIn(name = 'Asha') {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name, email: `${name.toLowerCase()}@example.com`, password: 'correct-horse' });
  const { token, user } = response.body.data;

  const send = (method) => (path, body) =>
    request(app)[method](`/api${path}`).set('Authorization', `Bearer ${token}`).send(body);
  const api = {
    user,
    token,
    get: (path) => request(app).get(`/api${path}`).set('Authorization', `Bearer ${token}`),
    post: send('post'),
    patch: send('patch'),
    delete: send('delete'),
  };

  return {
    ...api,
    async createService(overrides) {
      const result = await api.post('/services', {
        name: 'Payments API',
        environment: 'Production',
        region: 'ap-south-1',
        ...overrides,
      });
      return result.body.data;
    },
    async createIncident(service, overrides) {
      const result = await api.post('/incidents', {
        title: 'Timeouts',
        description: 'Requests are slow',
        severity: 'High',
        service: service.id,
        ...overrides,
      });
      return result.body.data;
    },
    async statusOf(service) {
      return (await api.get(`/services/${service.id}`)).body.data.status;
    },
  };
}
