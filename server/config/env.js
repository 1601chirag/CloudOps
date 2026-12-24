import { parseEnv } from './parseEnv.js';

function loadEnvOrExit() {
  try {
    return parseEnv(process.env);
  } catch (error) {
    console.error(`${error.message}\nSee server/.env.example.`);
    process.exit(1);
  }
}

export const env = loadEnvOrExit();
