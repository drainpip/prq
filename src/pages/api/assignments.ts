import type { APIRoute } from 'astro';
import { db } from '../../lib/db/client';
import { assignments, pullRequests } from '../../lib/db/schema';
import { eq } from 'drizzle-orm';

export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.user) return new Response('Unauthorized', { status: 401 });

  const { prId } = await request.json();
  const pr = await db.select().from(pullRequests).where(eq(pullRequests.id, prId)).get();
  if (!pr) return new Response('PR not found', { status: 404 });

  await db.insert(assignments).values({
    prId,
    reviewerUserId: locals.user.id,
    source: 'manual',
  });

  return new Response(JSON.stringify({ ok: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
};
