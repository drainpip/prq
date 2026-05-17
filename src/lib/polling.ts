import { db } from './db/client';
import { repos, pullRequests, orgs } from './db/schema';
import { eq, and } from 'drizzle-orm';
import { fetchOpenPRs, fetchCodeowners } from './github/app';
import { sseBroker } from './sse';
import { config } from './config';
import { isGithubConfigured } from './app-config';

let interval: ReturnType<typeof setInterval> | null = null;
let running = false;

async function syncRepo(org: { login: string }, repo: { id: number; githubId: number; name: string; codeownersCachedAt: Date | null }) {
  const prs = await fetchOpenPRs(org.login, repo.name);

  for (const pr of prs) {
    if (pr.draft) continue;

    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    if (new Date(pr.created_at) < oneMonthAgo) continue;

    const existing = await db.select()
      .from(pullRequests)
      .where(eq(pullRequests.githubId, pr.id))
      .get();

    if (existing) {
      await db.update(pullRequests).set({
        title: pr.title,
        state: pr.state as 'open' | 'closed' | 'merged',
        draft: pr.draft,
        updatedAt: new Date(pr.updated_at),
        lastSeenAt: new Date(),
      }).where(eq(pullRequests.id, existing.id));
    } else {
      await db.insert(pullRequests).values({
        githubId: pr.id,
        repoId: repo.id,
        number: pr.number,
        title: pr.title,
        authorLogin: pr.user?.login ?? 'unknown',
        url: pr.html_url,
        state: 'open',
        draft: pr.draft,
        createdAt: new Date(pr.created_at),
        updatedAt: new Date(pr.updated_at),
      });
      sseBroker.broadcast('pr-new', { repoId: repo.id, prNumber: pr.number });
    }
  }

  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  if (!repo.codeownersCachedAt || repo.codeownersCachedAt < oneHourAgo) {
    const content = await fetchCodeowners(org.login, repo.name);
    await db.update(repos).set({
      codeownersCache: content,
      codeownersCachedAt: new Date(),
    }).where(eq(repos.id, repo.id));
  }

  await db.update(repos).set({ lastPolledAt: new Date() }).where(eq(repos.id, repo.id));
}

async function poll() {
  if (running || !isGithubConfigured()) return;
  running = true;

  try {
    const allOrgs = await db.select().from(orgs);
    for (const org of allOrgs) {
      const enabledRepos = await db.select()
        .from(repos)
        .where(and(eq(repos.orgId, org.id), eq(repos.enabled, true)));

      for (const repo of enabledRepos) {
        try {
          await syncRepo(org, repo);
        } catch (err) {
          console.error(`[polling] Error syncing ${org.login}/${repo.name}:`, err);
        }
      }
    }
    sseBroker.broadcast('poll-complete', { timestamp: Date.now() });
  } finally {
    running = false;
  }
}

export function startPolling() {
  if (interval) return;
  poll();
  interval = setInterval(poll, config.pollingIntervalMs);
  console.log(`[polling] Started with interval ${config.pollingIntervalMs}ms`);
}

export function stopPolling() {
  if (interval) {
    clearInterval(interval);
    interval = null;
    console.log('[polling] Stopped');
  }
}
