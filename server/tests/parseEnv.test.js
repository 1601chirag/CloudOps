import { describe, expect, it } from 'vitest';
import { parseEnv } from '../config/parseEnv.js';

const validEnv = {
  MONGODB_URI: 'mongodb://127.0.0.1:27017/cloudops',
  JWT_SECRET: 'x'.repeat(32),
};

describe('parseEnv', () => {
  it('fills in defaults and converts the port to a number', () => {
    expect(parseEnv({ ...validEnv, PORT: '6000' })).toMatchObject({
      PORT: 6000,
      NODE_ENV: 'development',
      JWT_EXPIRES_IN: '1d',
    });
  });

  it('allows private monitor addresses only outside production, unless told otherwise', () => {
    const allowed = (overrides) => parseEnv({ ...validEnv, ...overrides }).ALLOW_PRIVATE_MONITORS;
    expect(allowed({})).toBe(true);
    expect(allowed({ NODE_ENV: 'production' })).toBe(false);
    expect(allowed({ NODE_ENV: 'production', ALLOW_PRIVATE_MONITORS: 'true' })).toBe(true);
  });

  it('reports every missing variable at once', () => {
    expect(() => parseEnv({})).toThrow(/MONGODB_URI is required[\s\S]*JWT_SECRET is required/);
  });

  it('rejects a short JWT secret without printing it', () => {
    const parse = () => parseEnv({ ...validEnv, JWT_SECRET: 'hunter2' });
    expect(parse).toThrow(/JWT_SECRET must be at least 32 characters/);
    expect(parse).not.toThrow(/hunter2/);
  });
});
