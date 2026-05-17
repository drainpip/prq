import type { APIRoute } from 'astro';
import { db } from '../../../lib/db/client';
import { appConfig } from '../../../lib/db/schema';
import { config } from '../../../lib/config';
import { resetConfigCache, initGithubConfig } from '../../../lib/app-config';
import { resetInstallationOctokit } from '../../../lib/github/app';

export const GET: APIRoute = async ({ url, redirect }) => {
  const installationId = url.searchParams.get('installation_id');
  if (!installationId) {
    return new Response('Missing installation_id parameter', { status: 400 });
  }

  await db.insert(appConfig)
    .values({ key: 'github_installation_id', value: installationId })
    .onConflictDoUpdate({ target: appConfig.key, set: { value: installationId } });

  resetConfigCache();
  await initGithubConfig(db, config.sessionSecret);
  resetInstallationOctokit();

  return redirect('/');
};
