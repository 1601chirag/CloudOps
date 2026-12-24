import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { MongoMemoryServer } from 'mongodb-memory-server';

const serverDir = fileURLToPath(new URL('..', import.meta.url));
let activeChild;
let isStopping = false;

function stop() {
  isStopping = true;
  activeChild?.kill('SIGTERM');
}

async function run(script, env) {
  activeChild = spawn(process.execPath, [script], { cwd: serverDir, env, stdio: 'inherit' });
  const [code] = await once(activeChild, 'exit');
  return code ?? 0;
}

process.on('SIGINT', stop);
process.on('SIGTERM', stop);

console.log('Starting a temporary MongoDB. The first run downloads it, which can take a few minutes.');
const mongo = await MongoMemoryServer.create();
const env = {
  ...process.env,
  NODE_ENV: 'development',
  PORT: '5001',
  CLIENT_ORIGIN: 'http://localhost:5173',
  MONGODB_URI: mongo.getUri('cloudops'),
  JWT_SECRET: randomBytes(48).toString('hex'),
};

for (const script of ['scripts/seed.js', 'server.js']) {
  if (isStopping) break;
  process.exitCode = await run(script, env);
  if (process.exitCode) break;
}
await mongo.stop();
