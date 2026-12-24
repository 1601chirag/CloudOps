import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const envFile = new URL('../server/.env', import.meta.url);
const exampleFile = new URL('../server/.env.example', import.meta.url);

if (existsSync(envFile)) {
  console.log('Keeping the existing server/.env');
} else {
  const secret = randomBytes(48).toString('hex');
  const contents = readFileSync(exampleFile, 'utf8').replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${secret}`);
  writeFileSync(envFile, contents);
  console.log('Created server/.env with a new JWT secret');
}

console.log('\nSetup complete. Run "npm run demo" to start CloudOps with sample data.');
