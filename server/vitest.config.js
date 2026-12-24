import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.js'],
    hookTimeout: 120_000,
    env: {
      NODE_ENV: 'test',
      MONGODB_URI: 'mongodb://replaced-by-memory-server',
      JWT_SECRET: 'test-only-secret-that-is-long-enough-1234',
    },
  },
});
