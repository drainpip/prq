import { loadSessionSecret } from './app-config';

function optional(name: string, fallback: string): string {
  return import.meta.env[name] ?? process.env[name] ?? fallback;
}

export const config = {
  databaseUrl: optional('DATABASE_URL', 'file:local.db'),
  sessionSecret: loadSessionSecret(),
  pollingIntervalMs: parseInt(optional('POLLING_INTERVAL_MS', '60000'), 10),
  staleThresholdHours: parseInt(optional('STALE_THRESHOLD_HOURS', '48'), 10),
};
