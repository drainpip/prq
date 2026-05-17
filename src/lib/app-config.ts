import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { encrypt, decrypt } from './crypto';
import { appConfig } from './db/schema';
import { eq } from 'drizzle-orm';

const SECRET_FILE = join(process.cwd(), '.prq-secret');

export function loadSessionSecret(): string {
  const fromEnv = import.meta.env.SESSION_SECRET ?? process.env.SESSION_SECRET;
  if (fromEnv) return fromEnv;

  if (existsSync(SECRET_FILE)) {
    return readFileSync(SECRET_FILE, 'utf8').trim();
  }

  const secret = randomBytes(32).toString('hex');
  writeFileSync(SECRET_FILE, secret, { mode: 0o600 });
  console.log('[prq] Generated session secret → .prq-secret');
  return secret;
}

export interface GitHubConfig {
  appId: string;
  privateKey: string;
  clientId: string;
  clientSecret: string;
  webhookSecret: string;
  installationId: string;
  appSlug?: string;
}

let cachedConfig: GitHubConfig | null = null;
let initDone = false;

export function isGithubConfigured(): boolean {
  return cachedConfig !== null && cachedConfig.installationId !== '';
}

export function getGithubConfig(): GitHubConfig {
  if (!cachedConfig || cachedConfig.installationId === '') {
    throw new Error('GitHub App is not configured. Complete setup at /setup.');
  }
  return cachedConfig;
}

export async function initGithubConfig(db: any, sessionSecret: string): Promise<void> {
  if (initDone) return;
  initDone = true;

  const fromEnv = loadFromEnv();
  if (fromEnv) {
    cachedConfig = fromEnv;
    return;
  }

  cachedConfig = await loadFromDb(db, sessionSecret);
}

function loadFromEnv(): GitHubConfig | null {
  const get = (name: string) => import.meta.env[name] ?? process.env[name];
  const appId = get('GITHUB_APP_ID');
  const privateKey = get('GITHUB_APP_PRIVATE_KEY');
  const clientId = get('GITHUB_CLIENT_ID');
  const clientSecret = get('GITHUB_CLIENT_SECRET');
  const webhookSecret = get('GITHUB_WEBHOOK_SECRET');
  const installationId = get('GITHUB_INSTALLATION_ID');

  if (appId && privateKey && clientId && clientSecret && webhookSecret && installationId) {
    return { appId, privateKey, clientId, clientSecret, webhookSecret, installationId };
  }
  return null;
}

async function loadFromDb(db: any, sessionSecret: string): Promise<GitHubConfig | null> {
  const rows = await db.select().from(appConfig);
  if (rows.length === 0) return null;

  const kv: Record<string, string> = {};
  for (const row of rows) {
    kv[row.key] = row.value;
  }

  const appId = kv['github_app_id'];
  const clientId = kv['github_client_id'];
  const installationId = kv['github_installation_id'] ?? '';
  const appSlug = kv['github_app_slug'];

  if (!appId || !clientId) return null;

  let privateKey = '';
  let clientSecret = '';
  let webhookSecret = '';

  try {
    privateKey = kv['github_private_key'] ? decrypt(kv['github_private_key'], sessionSecret) : '';
    clientSecret = kv['github_client_secret'] ? decrypt(kv['github_client_secret'], sessionSecret) : '';
    webhookSecret = kv['github_webhook_secret'] ? decrypt(kv['github_webhook_secret'], sessionSecret) : '';
  } catch {
    console.error('[prq] Failed to decrypt stored credentials. Session secret may have changed.');
    return null;
  }

  if (!privateKey || !clientSecret || !webhookSecret) return null;

  return { appId, privateKey, clientId, clientSecret, webhookSecret, installationId, appSlug };
}

export async function saveGithubConfig(
  db: any,
  ghConfig: GitHubConfig,
  sessionSecret: string,
): Promise<void> {
  const entries: [string, string][] = [
    ['github_app_id', ghConfig.appId],
    ['github_client_id', ghConfig.clientId],
    ['github_private_key', encrypt(ghConfig.privateKey, sessionSecret)],
    ['github_client_secret', encrypt(ghConfig.clientSecret, sessionSecret)],
    ['github_webhook_secret', encrypt(ghConfig.webhookSecret, sessionSecret)],
    ['github_installation_id', ghConfig.installationId],
  ];

  if (ghConfig.appSlug) {
    entries.push(['github_app_slug', ghConfig.appSlug]);
  }

  for (const [key, value] of entries) {
    await db.insert(appConfig)
      .values({ key, value })
      .onConflictDoUpdate({ target: appConfig.key, set: { value } });
  }

  cachedConfig = ghConfig;
}

export function resetConfigCache(): void {
  cachedConfig = null;
  initDone = false;
}
