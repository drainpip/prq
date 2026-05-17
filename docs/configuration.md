# Configuration Reference

prq is configured via environment variables.

## Required

| Variable | Description |
|---|---|
| `SESSION_SECRET` | 32-byte hex string for encrypting tokens and signing sessions. Generate with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `GITHUB_APP_ID` | Your GitHub App's ID (numeric) |
| `GITHUB_APP_PRIVATE_KEY` | The full PEM private key for your GitHub App |
| `GITHUB_CLIENT_ID` | OAuth client ID from your GitHub App |
| `GITHUB_CLIENT_SECRET` | OAuth client secret from your GitHub App |
| `GITHUB_WEBHOOK_SECRET` | Secret for validating webhook payloads. Set this to match what you configure in the GitHub App's webhook settings. |
| `GITHUB_INSTALLATION_ID` | The installation ID after installing the App on your org |

## Optional

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | `file:local.db` | SQLite database URL. Use `file:path` for local, or a Turso URL for production. |
| `POLLING_INTERVAL_MS` | `60000` | How often to poll GitHub for PR updates (milliseconds) |
| `STALE_THRESHOLD_HOURS` | `48` | PRs without review activity for this many hours get flagged as stale |
| `PORT` | `4321` (dev) / `3000` (Docker) | Server port |

## GitHub App Permissions

prq requires these permissions on the GitHub App:

| Permission | Access | Purpose |
|---|---|---|
| Pull requests | Read | Fetch open PRs and review status |
| Contents | Read | Read CODEOWNERS files |
| Members | Read | Org membership and team data |

For reviewer assignment via GitHub (opt-in per user), the App needs **Pull requests: Write**.

## Webhook Events (Optional)

If you configure a webhook URL on the GitHub App, subscribe to:

- `pull_request`
- `pull_request_review`
- `pull_request_review_comment`

The webhook endpoint is: `https://your-domain/api/webhooks/github`
