import type { APIRoute } from 'astro';
import { exchangeCodeForToken, fetchGitHubUser } from '../../../lib/github/oauth';
import { encrypt, createSession } from '../../../lib/crypto';
import { config } from '../../../lib/config';
import { db } from '../../../lib/db/client';
import { users } from '../../../lib/db/schema';
import { eq } from 'drizzle-orm';

export const GET: APIRoute = async ({ url, cookies, redirect }) => {
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const savedState = cookies.get('oauth_state')?.value;

  if (!code || !state || state !== savedState) {
    return new Response('Invalid OAuth state', { status: 400 });
  }
  cookies.delete('oauth_state', { path: '/' });

  const accessToken = await exchangeCodeForToken(code);
  const ghUser = await fetchGitHubUser(accessToken);
  const encryptedToken = encrypt(accessToken, config.sessionSecret);

  const existing = await db.select().from(users).where(eq(users.githubId, ghUser.id)).get();

  let userId: number;
  if (existing) {
    await db.update(users).set({
      login: ghUser.login,
      displayName: ghUser.name,
      avatarUrl: ghUser.avatar_url,
      accessToken: encryptedToken,
      updatedAt: new Date(),
    }).where(eq(users.id, existing.id));
    userId = existing.id;
  } else {
    const result = await db.insert(users).values({
      githubId: ghUser.id,
      login: ghUser.login,
      displayName: ghUser.name,
      avatarUrl: ghUser.avatar_url,
      accessToken: encryptedToken,
    }).returning({ id: users.id });
    userId = result[0].id;
  }

  const sessionToken = createSession(userId, config.sessionSecret);
  cookies.set('session', sessionToken, {
    httpOnly: true,
    secure: import.meta.env.PROD,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });

  return redirect('/queue');
};
