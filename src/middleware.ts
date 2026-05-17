import { defineMiddleware } from 'astro:middleware';
import { verifySession } from './lib/crypto';
import { config } from './lib/config';
import { db } from './lib/db/client';
import { users } from './lib/db/schema';
import { eq } from 'drizzle-orm';
import { startPolling } from './lib/polling';
import { initGithubConfig, isGithubConfigured } from './lib/app-config';

let pollingStarted = false;
let configInitialized = false;

const PUBLIC_PATHS = ['/', '/api/auth/login', '/api/auth/callback', '/api/webhooks/github'];
const SETUP_PATHS = ['/setup', '/api/setup/callback', '/api/setup/install'];

export const onRequest = defineMiddleware(async (context, next) => {
  if (!configInitialized) {
    await initGithubConfig(db, config.sessionSecret);
    configInitialized = true;
  }

  const { pathname } = context.url;

  if (SETUP_PATHS.some((p) => pathname.startsWith(p))) {
    context.locals.user = null;
    return next();
  }

  if (!isGithubConfigured()) {
    return context.redirect('/setup');
  }

  if (!pollingStarted) {
    startPolling();
    pollingStarted = true;
  }

  context.locals.user = null;
  const sessionToken = context.cookies.get('session')?.value;
  if (sessionToken) {
    const userId = verifySession(sessionToken, config.sessionSecret);
    if (userId !== null) {
      const user = await db.select().from(users).where(eq(users.id, userId)).get();
      if (user) {
        context.locals.user = user;
      } else {
        context.cookies.delete('session', { path: '/' });
      }
    } else {
      context.cookies.delete('session', { path: '/' });
    }
  }

  const isPublic = PUBLIC_PATHS.includes(pathname) || pathname.startsWith('/docs');
  if (!context.locals.user && !isPublic) {
    return context.redirect('/');
  }

  return next();
});
