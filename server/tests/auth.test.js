import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { app, signIn, setUpDatabase } from './helpers/testApi.js';

setUpDatabase();

const account = { name: 'Asha', email: 'Asha@Example.com', password: 'correct-horse' };
const post = (path, body) => request(app).post(`/api/auth${path}`).send(body);

describe('registration', () => {
  it('creates an account, stores a hash and never returns it', async () => {
    const response = await post('/register', account);
    expect(response.status).toBe(201);
    expect(response.body.data.token).toEqual(expect.any(String));
    expect(response.body.data.user).toMatchObject({ name: 'Asha', email: 'asha@example.com' });
    expect(JSON.stringify(response.body)).not.toContain('passwordHash');

    const stored = await User.findOne({ email: 'asha@example.com' }).select('+passwordHash');
    expect(stored.passwordHash).toMatch(/^\$2b\$/);
  });

  it('rejects an email that is already registered, ignoring case', async () => {
    await post('/register', account);
    const response = await post('/register', { ...account, email: 'ASHA@example.com' });
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('creates one account when the same email registers twice at once', async () => {
    const responses = await Promise.all([post('/register', account), post('/register', account)]);
    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
  });

  it('lists every missing field', async () => {
    const response = await post('/register', {});
    expect(response.status).toBe(400);
    expect(response.body.error.details.map((detail) => detail.field)).toEqual([
      'name',
      'email',
      'password',
    ]);
  });

  it.each([
    ['short', 'abc'],
    ['longer than bcrypt can read', 'é'.repeat(40)],
  ])('rejects a password that is %s', async (_, password) => {
    const response = await post('/register', { ...account, password });
    expect(response.status).toBe(400);
    expect(response.body.error.details[0].field).toBe('password');
  });
});

describe('login', () => {
  beforeEach(() => post('/register', account));

  it('returns a token for the right password', async () => {
    const response = await post('/login', { email: account.email, password: account.password });
    expect(response.status).toBe(200);
    expect(response.body.data.token).toEqual(expect.any(String));
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const wrongPassword = await post('/login', { email: account.email, password: 'nope-nope' });
    const unknownEmail = await post('/login', { email: 'x@example.com', password: 'nope-nope' });
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });

  it('rejects a MongoDB operator in place of an email', async () => {
    const response = await post('/login', { email: { $ne: null }, password: 'nope-nope' });
    expect(response.status).toBe(400);
  });

  it('limits repeated attempts', async () => {
    const limitedApp = createApp({ authAttemptLimit: 2 });
    const attempt = () =>
      request(limitedApp).post('/api/auth/login').send({ email: account.email, password: 'wrong' });
    await attempt();
    await attempt();
    const response = await attempt();
    expect(response.status).toBe(429);
    expect(response.body.error.code).toBe('TOO_MANY_ATTEMPTS');
  });
});

describe('protected routes', () => {
  const getMe = (token) =>
    request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

  it.each(['/auth/me', '/services', '/incidents', '/deployments', '/dashboard', '/activities'])(
    'GET %s needs a token',
    async (path) => {
      const response = await request(app).get(`/api${path}`);
      expect(response.status).toBe(401);
    },
  );

  it('returns the current user for a valid token', async () => {
    const { token } = await signIn('Ravi');
    const response = await getMe(token);
    expect(response.status).toBe(200);
    expect(response.body.data.name).toBe('Ravi');
  });

  it('rejects tokens that are forged, expired or belong to a deleted user', async () => {
    const { token, user } = await signIn('Ravi');
    const forged = jwt.sign({}, 'a-different-secret-that-is-long-enough', { subject: user.id });
    const expired = jwt.sign({}, env.JWT_SECRET, { subject: user.id, expiresIn: -10 });
    expect((await getMe(forged)).status).toBe(401);
    expect((await getMe(expired)).status).toBe(401);

    await User.deleteOne({ _id: user.id });
    expect((await getMe(token)).status).toBe(401);
  });
});
