import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { connect } from 'node:net';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const HEALTH_URL = 'http://localhost:5001/api/health';
const isDemo = process.argv.includes('--demo');
const serverDir = fileURLToPath(new URL('../server', import.meta.url));
const clientDir = fileURLToPath(new URL('../client', import.meta.url));
const children = [];
let isStopping = false;

function stop(exitCode) {
  if (isStopping) return;
  isStopping = true;
  process.exitCode = exitCode;
  children.forEach((child) => child.kill('SIGTERM'));
}

function run(args, cwd) {
  const child = spawn(process.execPath, args, { cwd, stdio: 'inherit' });
  child.on('exit', (code) => stop(code ?? 0));
  children.push(child);
}

async function isApiRunning() {
  try {
    return (await fetch(HEALTH_URL)).ok;
  } catch {
    return false;
  }
}

function isPortInUse(port) {
  return new Promise((resolve) => {
    const socket = connect(port, 'localhost');
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.on('error', () => resolve(false));
  });
}

async function start() {
  const isInstalled = [serverDir, clientDir].every((dir) => existsSync(`${dir}/node_modules`));
  if (!isInstalled || !existsSync(`${serverDir}/.env`)) {
    console.error('Run "npm run setup" first.');
    process.exitCode = 1;
    return;
  }
  for (const port of [5001, 5173]) {
    if (await isPortInUse(port)) {
      console.error(`Port ${port} is already in use. Close the program using it and try again.`);
      process.exitCode = 1;
      return;
    }
  }

  process.on('SIGINT', () => stop(0));
  process.on('SIGTERM', () => stop(0));

  run(isDemo ? ['scripts/demo.js'] : ['--env-file=.env', 'server.js'], serverDir);
  while (!isStopping && !(await isApiRunning())) await wait(500);
  if (isStopping) return;

  run(['node_modules/vite/bin/vite.js'], clientDir);
  console.log('\nCloudOps is starting at http://localhost:5173 (press Ctrl+C to stop)');
  if (isDemo) console.log('Sign in as demo@cloudops.example with the password cloudops-demo');
}

start();
