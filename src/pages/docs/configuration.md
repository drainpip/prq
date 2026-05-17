---
layout: ../../components/DocsLayout.astro
title: Configuration
---

# Configuration Reference

prq works out of the box with the setup wizard. For advanced users, it can also be configured via environment variables.

## Automatic Setup

Run `npm run dev` and follow the setup wizard at `/setup`. This creates a GitHub App, stores credentials in the database, and auto-generates a session secret. No `.env` file needed.

## Environment Variables

If you prefer manual configuration, set these in a `.env` file. When all GitHub variables are set, the setup wizard is skipped.

### Required (manual setup only)

| Variable | Description |
|---|---|
| `GITHUB_APP_ID` | Your GitHub App's ID (numeric) |
| `GITHUB_APP_PRIVATE_KEY` | The full PEM private key for your GitHub App |
| `GITHUB_CLIENT_ID` | OAuth client ID from your GitHub App |
| `GITHUB_CLIENT_SECRET` | OAuth client secret from your GitHub App |
| `GITHUB_WEBHOOK_SECRET` | Secret for validating webhook payloads |
| `GITHUB_INSTALLATION_ID` | The installation ID after installing the App on your org |

### Optional

| Variable | Default | Description |
|---|---|---|
| `SESSION_SECRET` | Auto-generated | 32-byte hex string for encrypting tokens and signing sessions. Auto-generated and saved to `.prq-secret` if not set. |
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
