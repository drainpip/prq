import { Octokit } from 'octokit';
import { createAppAuth } from '@octokit/auth-app';
import { getGithubConfig } from '../app-config';

let installationOctokit: Octokit | null = null;

export function getInstallationOctokit(): Octokit {
  if (!installationOctokit) {
    const gh = getGithubConfig();
    installationOctokit = new Octokit({
      authStrategy: createAppAuth,
      auth: {
        appId: gh.appId,
        privateKey: gh.privateKey,
        installationId: gh.installationId,
      },
    });
  }
  return installationOctokit;
}

export function resetInstallationOctokit(): void {
  installationOctokit = null;
}

export async function fetchOpenPRs(owner: string, repo: string) {
  const octokit = getInstallationOctokit();
  const { data } = await octokit.rest.pulls.list({
    owner,
    repo,
    state: 'open',
    per_page: 100,
    sort: 'updated',
    direction: 'desc',
  });
  return data;
}

export async function fetchPRFiles(owner: string, repo: string, pullNumber: number) {
  const octokit = getInstallationOctokit();
  const { data } = await octokit.rest.pulls.listFiles({
    owner,
    repo,
    pull_number: pullNumber,
    per_page: 100,
  });
  return data.map((f) => f.filename);
}

export async function fetchCodeowners(owner: string, repo: string): Promise<string | null> {
  const octokit = getInstallationOctokit();
  for (const path of ['CODEOWNERS', '.github/CODEOWNERS', 'docs/CODEOWNERS']) {
    try {
      const { data } = await octokit.rest.repos.getContent({ owner, repo, path });
      if ('content' in data && data.encoding === 'base64') {
        return Buffer.from(data.content, 'base64').toString('utf8');
      }
    } catch {
      continue;
    }
  }
  return null;
}

export async function requestReview(owner: string, repo: string, pullNumber: number, reviewers: string[]) {
  const octokit = getInstallationOctokit();
  await octokit.rest.pulls.requestReviewers({
    owner,
    repo,
    pull_number: pullNumber,
    reviewers,
  });
}
