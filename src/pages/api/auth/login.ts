import type { APIRoute } from 'astro';
import { getAuthorizationUrl } from '../../../lib/github/oauth';
import { randomBytes } from 'node:crypto';

export const GET: APIRoute = async ({ cookies, redirect }) => {
  const state = randomBytes(16).toString('hex');
  cookies.set('oauth_state', state, {
    httpOnly: true,
    secure: import.meta.env.PROD,
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
  });
  return redirect(getAuthorizationUrl(state));
};
