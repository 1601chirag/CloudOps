import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as database from '../config/database.js';
import { Service } from '../models/Service.js';
import { app, signIn, setUpDatabase } from './helpers/testApi.js';

setUpDatabase();
afterEach(() => vi.restoreAllMocks());

describe('health and database outages', () => {
  it('reports a connected database', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { status: 'ok', database: 'connected' } });
  });

  it('returns 503 everywhere while the database is disconnected', async () => {
    const { host, port, name } = (await import('mongoose')).default.connection;
    await database.disconnectDatabase();
    try {
      expect((await request(app).get('/api/health')).status).toBe(503);
      const login = await request(app)
        .post('/api/auth/login')
        .send({ email: 'a@example.com', password: 'x' });
      expect(login.status).toBe(503);
      expect(login.body.error.code).toBe('DATABASE_UNAVAILABLE');
    } finally {
      await database.connectDatabase(`mongodb://${host}:${port}/${name}`);
    }
  });
});

describe('error responses', () => {
  it('returns a JSON 404 for unknown routes', async () => {
    const api = await signIn();
    const response = await api.get('/nope');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('returns 400 for malformed JSON', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"broken":');
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
  });

  it('returns 413 for an oversized body', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'x'.repeat(200_000) });
    expect(response.status).toBe(413);
  });

  it('hides the details of unexpected errors', async () => {
    const api = await signIn();
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Service, 'countDocuments').mockRejectedValue(new Error('secret internals'));
    const response = await api.get('/services');
    expect(response.status).toBe(500);
    expect(JSON.stringify(response.body)).not.toContain('secret internals');
    expect(log).toHaveBeenCalled();
  });
});
