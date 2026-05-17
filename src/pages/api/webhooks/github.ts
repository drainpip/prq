import type { APIRoute } from 'astro';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { getGithubConfig } from '../../../lib/app-config';
import { db } from '../../../lib/db/client';
import { repos, pullRequests, reviewActivity, users, assignments } from '../../../lib/db/schema';
import { eq } from 'drizzle-orm';
import { sseBroker } from '../../../lib/sse';
import { parseCodeowners, findOwners } from '../../../lib/codeowners';
import { pickReviewer } from '../../../lib/assignment';
import { fetchPRFiles, requestReview } from '../../../lib/github/app';

function verifySignature(payload: string, signature: string | null, secret: string): boolean {
  if (!signature) return false;
  const expected = 'sha256=' + createHmac('sha256', secret).update(payload).digest('hex');
  try {
    return timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  } catch {
    return false;
  }
}

export const POST: APIRoute = async ({ request }) => {
  const body = await request.text();
  const signature = request.headers.get('x-hub-signature-256');
  const event = request.headers.get('x-github-event');

  const gh = getGithubConfig();
  if (!verifySignature(body, signature, gh.webhookSecret)) {
    return new Response('Invalid signature', { status: 401 });
  }

  const payload = JSON.parse(body);

  if (event === 'pull_request') {
    await handlePullRequest(payload);
  } else if (event === 'pull_request_review') {
    await handleReview(payload);
  } else if (event === 'pull_request_review_comment') {
    await handleReviewComment(payload);
  }

  return new Response('ok', { status: 200 });
};

async function handlePullRequest(payload: any) {
  const pr = payload.pull_request;
  const repoGithubId = payload.repository.id;

  const repo = await db.select().from(repos).where(eq(repos.githubId, repoGithubId)).get();
  if (!repo || !repo.enabled) return;

  if (pr.draft) return;

  const oneMonthAgo = new Date();
  oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
  if (new Date(pr.created_at) < oneMonthAgo) return;

  const existing = await db.select().from(pullRequests).where(eq(pullRequests.githubId, pr.id)).get();

  if (payload.action === 'opened' || payload.action === 'ready_for_review') {
    if (!existing) {
      const [inserted] = await db.insert(pullRequests).values({
        githubId: pr.id,
        repoId: repo.id,
        number: pr.number,
        title: pr.title,
        authorLogin: pr.user.login,
        url: pr.html_url,
        state: 'open',
        draft: false,
        createdAt: new Date(pr.created_at),
        updatedAt: new Date(pr.updated_at),
      }).returning();

      sseBroker.broadcast('pr-new', { prId: inserted.id });
      await tryAssignReviewer(repo, inserted, pr);
    }
  } else if (payload.action === 'closed') {
    if (existing) {
      await db.update(pullRequests).set({
        state: pr.merged ? 'merged' : 'closed',
        updatedAt: new Date(pr.updated_at),
        lastSeenAt: new Date(),
      }).where(eq(pullRequests.id, existing.id));
      sseBroker.broadcast('pr-updated', { prId: existing.id });
    }
  }
}

async function tryAssignReviewer(repo: any, prRecord: any, ghPR: any) {
  let eligibleLogins: string[] = [];
  let source: 'codeowners' | 'pool' = 'pool';

  if (repo.codeownersCache) {
    const rules = parseCodeowners(repo.codeownersCache);
    const repoFullName = ghPR.base.repo.full_name;
    const [owner, repoName] = repoFullName.split('/');
    const files = await fetchPRFiles(owner, repoName, ghPR.number);
    const owners = findOwners(rules, files);
    const logins = owners
      .filter((o: string) => !o.includes('/'))
      .map((o: string) => o.replace('@', ''));
    if (logins.length > 0) {
      eligibleLogins = logins;
      source = 'codeowners';
    }
  }

  if (eligibleLogins.length === 0) return;

  const allAssignments = await db.select().from(assignments);
  const openAssignments = allAssignments.filter((a) => !a.completedAt);
  const loadByLogin: Record<string, number> = {};
  for (const a of openAssignments) {
    const user = await db.select().from(users).where(eq(users.id, a.reviewerUserId)).get();
    if (user) {
      loadByLogin[user.login] = (loadByLogin[user.login] ?? 0) + 1;
    }
  }

  const unavailableUsers = await db.select().from(users).where(eq(users.available, false));
  const unavailableLogins = unavailableUsers.map((u) => u.login);

  const reviewer = pickReviewer({
    eligibleLogins,
    currentLoadByLogin: loadByLogin,
    authorLogin: prRecord.authorLogin,
    unavailableLogins,
  });

  if (!reviewer) return;

  const reviewerUser = await db.select().from(users).where(eq(users.login, reviewer)).get();
  if (!reviewerUser) return;

  await db.insert(assignments).values({
    prId: prRecord.id,
    reviewerUserId: reviewerUser.id,
    source,
  });

  sseBroker.broadcast('assignment-new', { prId: prRecord.id, reviewer });

  if (reviewerUser.notifyViaGithub) {
    const repoFullName = ghPR.base.repo.full_name;
    const [owner, repoName] = repoFullName.split('/');
    await requestReview(owner, repoName, ghPR.number, [reviewer]);
  }
}

async function handleReview(payload: any) {
  const pr = payload.pull_request;
  const review = payload.review;

  const prRecord = await db.select().from(pullRequests).where(eq(pullRequests.githubId, pr.id)).get();
  if (!prRecord) return;

  const reviewer = await db.select().from(users).where(eq(users.login, review.user.login)).get();
  if (!reviewer) return;

  const activityType = review.state === 'approved' ? 'approval'
    : review.state === 'changes_requested' ? 'changes_requested'
    : 'review';

  await db.insert(reviewActivity).values({
    prId: prRecord.id,
    userId: reviewer.id,
    activityType,
    githubTimestamp: new Date(review.submitted_at),
  });

  if (activityType === 'approval' || activityType === 'changes_requested') {
    await db.update(assignments).set({
      completedAt: new Date(),
    }).where(eq(assignments.prId, prRecord.id));
  }

  sseBroker.broadcast('review-activity', { prId: prRecord.id, type: activityType });
}

async function handleReviewComment(payload: any) {
  const pr = payload.pull_request;
  const comment = payload.comment;

  const prRecord = await db.select().from(pullRequests).where(eq(pullRequests.githubId, pr.id)).get();
  if (!prRecord) return;

  const commenter = await db.select().from(users).where(eq(users.login, comment.user.login)).get();
  if (!commenter) return;

  await db.insert(reviewActivity).values({
    prId: prRecord.id,
    userId: commenter.id,
    activityType: 'comment',
    githubTimestamp: new Date(comment.created_at),
  });

  sseBroker.broadcast('review-activity', { prId: prRecord.id, type: 'comment' });
}
