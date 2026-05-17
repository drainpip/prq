import { getGithubConfig } from '../app-config';

const GITHUB_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token';
const GITHUB_USER_URL = 'https://api.github.com/user';

const SCOPES = ['read:org', 'read:user'];

export function getAuthorizationUrl(state: string): string {
  const gh = getGithubConfig();
  const params = new URLSearchParams({
    client_id: gh.clientId,
    scope: SCOPES.join(' '),
    state,
  });
  return `${GITHUB_AUTHORIZE_URL}?${params}`;
}

export async function exchangeCodeForToken(code: string): Promise<string> {
  const gh = getGithubConfig();
  const response = await fetch(GITHUB_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      client_id: gh.clientId,
      client_secret: gh.clientSecret,
      code,
    }),
  });
  const data = await response.json();
  if (data.error) throw new Error(`OAuth error: ${data.error_description}`);
  return data.access_token;
}

export async function fetchGitHubUser(accessToken: string) {
  const response = await fetch(GITHUB_USER_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) throw new Error(`GitHub API error: ${response.status}`);
  return response.json() as Promise<{
    id: number;
    login: string;
    name: string | null;
    avatar_url: string;
  }>;
}
