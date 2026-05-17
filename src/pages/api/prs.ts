import type { APIRoute } from 'astro';
import { db } from '../../lib/db/client';
import { pullRequests, repos, assignments, users, reviewActivity } from '../../lib/db/schema';
import { eq, and, isNull } from 'drizzle-orm';

export const GET: APIRoute = async ({ url }) => {
  const repoId = url.searchParams.get('repoId');

  let prs;
  if (repoId) {
    prs = await db.select().from(pullRequests)
      .where(and(eq(pullRequests.repoId, parseInt(repoId, 10)), eq(pullRequests.state, 'open')));
  } else {
    prs = await db.select().from(pullRequests).where(eq(pullRequests.state, 'open'));
  }

  const enriched = await Promise.all(prs.map(async (pr) => {
    const repo = await db.select().from(repos).where(eq(repos.id, pr.repoId)).get();
    const prAssignments = await db.select().from(assignments)
      .where(and(eq(assignments.prId, pr.id), isNull(assignments.completedAt)));
    const reviewerIds = prAssignments.map((a) => a.reviewerUserId);
    const reviewers = reviewerIds.length > 0
      ? await Promise.all(reviewerIds.map((id) =>
          db.select().from(users).where(eq(users.id, id)).get()
        ))
      : [];
    const activity = await db.select().from(reviewActivity).where(eq(reviewActivity.prId, pr.id));

    return {
      ...pr,
      repoName: repo?.name,
      reviewers: reviewers.filter(Boolean).map((u) => ({
        login: u!.login,
        avatarUrl: u!.avatarUrl,
      })),
      activityCount: activity.length,
      latestActivity: activity.length > 0
        ? activity.sort((a, b) => b.githubTimestamp.getTime() - a.githubTimestamp.getTime())[0]
        : null,
    };
  }));

  return new Response(JSON.stringify(enriched), {
    headers: { 'Content-Type': 'application/json' },
  });
};
