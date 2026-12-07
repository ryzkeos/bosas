import path from 'node:path';

try {
  process.loadEnvFile();
} catch {
  // no .env file, defaults are used
}

function read_number(value: string | undefined, fallback: number): number {
  if (value === undefined || value === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const ENV = {
  PORT: read_number(process.env.PORT, 4059),
  HOST: process.env.HOST ?? '0.0.0.0',
  DATABASE_PATH: path.resolve(process.env.DATABASE_PATH ?? './data/next_patient.sqlite'),
  TIMEZONE: process.env.TIMEZONE ?? 'Asia/Manila',
  SESSION_DAYS: read_number(process.env.SESSION_DAYS, 1),
  ADMIN_NAME: process.env.ADMIN_NAME ?? 'John Ruenz',
  ADMIN_EMAIL: (process.env.ADMIN_EMAIL ?? 'admin@local.com').toLowerCase(),
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD ?? 'admin777',
};

export const SESSION_COOKIE_NAME = 'bosas_queue_session';
