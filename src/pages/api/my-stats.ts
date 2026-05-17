import type { APIRoute } from 'astro';
import { db } from '../../lib/db/client';
import { reviewActivity, assignments, pullRequests } from '../../lib/db/schema';
import { eq } from 'drizzle-orm';

export const GET: APIRoute = async ({ locals }) => {
  if (!locals.user) return new Response('Unauthorized', { status: 401 });
  const userId = locals.user.id;

  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const allActivity = await db.select().from(reviewActivity).where(eq(reviewActivity.userId, userId));
  const reviewsThisWeek = allActivity.filter((a) => a.githubTimestamp >= weekAgo).length;
  const reviewsThisMonth = allActivity.filter((a) => a.githubTimestamp >= monthAgo).length;

  const userAssignments = await db.select().from(assignments).where(eq(assignments.reviewerUserId, userId));
  const queuedCount = userAssignments.filter((a) => !a.completedAt).length;

  const completedAssignments = userAssignments.filter((a) => a.completedAt);
  let avgTimeToFirstReviewHours: number | null = null;
  if (completedAssignments.length > 0) {
    const times = completedAssignments.map((a) => {
      const firstActivity = allActivity
        .filter((act) => act.prId === a.prId)
        .sort((x, y) => x.githubTimestamp.getTime() - y.githubTimestamp.getTime())[0];
      if (!firstActivity) return null;
      return (firstActivity.githubTimestamp.getTime() - a.assignedAt.getTime()) / (1000 * 60 * 60);
    }).filter((t): t is number => t !== null);

    if (times.length > 0) {
      avgTimeToFirstReviewHours = times.reduce((a, b) => a + b, 0) / times.length;
    }
  }

  const recentActivity = await Promise.all(
    allActivity
      .sort((a, b) => b.githubTimestamp.getTime() - a.githubTimestamp.getTime())
      .slice(0, 20)
      .map(async (a) => {
        const pr = await db.select().from(pullRequests).where(eq(pullRequests.id, a.prId)).get();
        return {
          prTitle: pr?.title ?? 'Unknown PR',
          prNumber: pr?.number ?? 0,
          prUrl: pr?.url ?? '#',
          type: a.activityType,
          timestamp: a.githubTimestamp.toISOString(),
        };
      })
  );

  return new Response(JSON.stringify({
    reviewsThisWeek,
    reviewsThisMonth,
    avgTimeToFirstReviewHours,
    queuedCount,
    recentActivity,
  }), {
    headers: { 'Content-Type': 'application/json' },
  });
};
