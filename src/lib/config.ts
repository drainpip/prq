function required(name: string): string {
  const value = import.meta.env[name] ?? process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

function optional(name: string, fallback: string): string {
  return import.meta.env[name] ?? process.env[name] ?? fallback;
}

export const config = {
  databaseUrl: optional('DATABASE_URL', 'file:local.db'),
  sessionSecret: required('SESSION_SECRET'),
  github: {
    appId: required('GITHUB_APP_ID'),
    privateKey: required('GITHUB_APP_PRIVATE_KEY'),
    clientId: required('GITHUB_CLIENT_ID'),
    clientSecret: required('GITHUB_CLIENT_SECRET'),
    webhookSecret: required('GITHUB_WEBHOOK_SECRET'),
    installationId: required('GITHUB_INSTALLATION_ID'),
  },
  pollingIntervalMs: parseInt(optional('POLLING_INTERVAL_MS', '60000'), 10),
  staleThresholdHours: parseInt(optional('STALE_THRESHOLD_HOURS', '48'), 10),
};
