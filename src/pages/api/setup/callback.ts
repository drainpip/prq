import type { APIRoute } from 'astro';
import { db } from '../../../lib/db/client';
import { config } from '../../../lib/config';
import { saveGithubConfig, isGithubConfigured } from '../../../lib/app-config';

export const GET: APIRoute = async ({ url, redirect }) => {
  if (isGithubConfigured()) {
    return redirect('/');
  }

  const code = url.searchParams.get('code');
  if (!code) {
    return new Response('Missing code parameter', { status: 400 });
  }

  const response = await fetch(`https://api.github.com/app-manifests/${code}/conversions`, {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
    },
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('[setup] Manifest conversion failed:', error);
    return new Response(
      `GitHub API error: ${response.status}. The code may have expired. Go back to /setup and try again.`,
      { status: 502 },
    );
  }

  const data = await response.json();

  await saveGithubConfig(db, {
    appId: String(data.id),
    privateKey: data.pem,
    clientId: data.client_id,
    clientSecret: data.client_secret,
    webhookSecret: data.webhook_secret,
    installationId: '',
    appSlug: data.slug,
  }, config.sessionSecret);

  return redirect('/setup/install');
};
