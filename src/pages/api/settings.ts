import type { APIRoute } from 'astro';
import { db } from '../../lib/db/client';
import { users, repos, orgs } from '../../lib/db/schema';
import { eq } from 'drizzle-orm';

export const GET: APIRoute = async ({ locals }) => {
  if (!locals.user) return new Response('Unauthorized', { status: 401 });

  const allOrgs = await db.select().from(orgs);
  const allRepos = await db.select().from(repos);

  return new Response(JSON.stringify({
    user: {
      notifyViaGithub: locals.user.notifyViaGithub,
      available: locals.user.available,
    },
    orgs: allOrgs,
    repos: allRepos.map((r) => ({ id: r.id, name: r.name, orgId: r.orgId, enabled: r.enabled })),
  }), {
    headers: { 'Content-Type': 'application/json' },
  });
};

export const PATCH: APIRoute = async ({ request, locals }) => {
  if (!locals.user) return new Response('Unauthorized', { status: 401 });

  const body = await request.json();

  if ('notifyViaGithub' in body || 'available' in body) {
    const updates: Record<string, any> = { updatedAt: new Date() };
    if ('notifyViaGithub' in body) updates.notifyViaGithub = body.notifyViaGithub;
    if ('available' in body) updates.available = body.available;
    await db.update(users).set(updates).where(eq(users.id, locals.user.id));
  }

  if ('repoId' in body && 'enabled' in body) {
    await db.update(repos).set({ enabled: body.enabled }).where(eq(repos.id, body.repoId));
  }

  return new Response(JSON.stringify({ ok: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
};
