# prq — PR Queue Design Spec

## Overview

prq is a lightweight, self-hostable tool that monitors GitHub pull requests and assigns them to reviewers. It replaces manual Slack nagging with an automated queue that surfaces open PRs, distributes review work, and provides gentle social accountability.

The guiding principle is simplicity: minimal infrastructure, easy to deploy anywhere, low permission surface. If prq doesn't get traction, nobody over-invested. If it does, migration paths to heavier infrastructure exist.

## Stack

- **Astro** — static pages + React islands for interactive components
- **React + Pantheon Design System (PDS)** — UI components via islands architecture
- **SQLite** — local file in dev, Turso for production persistence
- **SSE (Server-Sent Events)** — real-time queue updates
- **GitHub App + OAuth** — authentication and fine-grained API access
- **Vitest** — test runner

Single deployable unit. One process handles the UI, API routes, webhook processing, and background polling.

## Repo Scope

- Single GitHub org, user-selected repos
- Users connect their org and toggle which repositories prq monitors
- Multi-org support is out of scope for v1

## Authentication & Permissions

prq uses a **GitHub App** (not a plain OAuth App) for fine-grained permissions. A GitHub App can request read-only access to pull requests without requiring the broad `repo` scope, which is critical for private repos.

### GitHub App Permissions (Org-Level Install)

| Permission | Access | Purpose |
|---|---|---|
| `pull_requests` | Read | Fetch PR metadata, changed files, review status |
| `contents` | Read | Read CODEOWNERS files |
| `members` | Read | Org membership and team data |

These permissions are set on the GitHub App itself and granted when the org admin installs it. They cover everything needed for the queue-only mode.

### User Authentication

Users authenticate via the GitHub App's OAuth flow (GitHub Apps support this). This gives prq the user's identity (login, avatar) and a user-scoped token for actions on their behalf.

### Progressive Permission Grants

When a user opts into GitHub-native reviewer assignment, the GitHub App needs write access to pull requests. This requires updating the App's installed permissions (org admin approval).

| Feature | App Permission | When Requested |
|---|---|---|
| View PRs, queue, stats | `pull_requests: read`, `contents: read`, `members: read` | App install |
| Assign reviewers on GitHub | `pull_requests: write` | Org admin approves upgrade |

### Token Storage

Access tokens encrypted at rest in SQLite. The GitHub App's installation token handles API calls for reading data. User tokens are per-user; revoking one user's access doesn't affect others.

## Data Model

### Tables

**users**
- GitHub user ID, login, display name, avatar URL
- Encrypted access token
- Notification preferences (opt-in GitHub assignment)
- Availability status (available/unavailable)
- Created/updated timestamps

**orgs**
- GitHub org ID, org login
- Installed by (user FK)
- Webhook secret
- Polling interval (default: 60s)

**repos**
- GitHub repo ID, repo name
- Org FK
- Enabled (boolean — repo selector toggle)
- CODEOWNERS cache (JSON, refreshed hourly or on default branch push)
- Last polled timestamp

**pull_requests**
- GitHub PR ID, repo FK
- Title, author login, URL
- State (open/closed/merged), draft status
- Created/updated timestamps, last seen timestamp

**assignments**
- PR FK, reviewer user FK
- Assigned at, completed at (nullable)
- Assignment source: `codeowners`, `pool`, or `manual`

**review_activity**
- PR FK, user FK
- Activity type: `comment`, `review`, `approval`, `changes_requested`
- GitHub timestamp

### What's Not Stored

Full PR diffs, comment bodies, file contents. prq tracks metadata and activity signals only. This keeps the database small and avoids storing sensitive content beyond auth tokens.

## Real-Time Updates

### SSE (Server-Sent Events)

Clients connect to `/api/events` on page load. When the server detects PR changes (via webhook or polling), it broadcasts to all connected SSE clients.

SSE was chosen over WebSockets for simplicity: works through most proxies, reconnects automatically, no library needed on the client.

### Webhook Processing

Endpoint: `/api/webhooks/github`

Listens for: `pull_request`, `pull_request_review`, `pull_request_review_comment` events.

On receipt: validate signature against stored secret, update database, trigger SSE broadcast, run assignment logic if it's a new non-draft PR.

### Polling Fallback

A `setInterval` loop in the server process queries GitHub's REST API for open PRs across enabled repos. Default interval: 60 seconds, configurable per org. Deduplicates against existing database records.

Polling is the primary data source during local dev or when webhooks aren't configured.

### Client Behavior

The React island for the PR queue connects to SSE and merges updates into local state. If SSE drops, the client falls back to polling `/api/prs` on a longer interval until SSE reconnects.

## Assignment Engine

When a new non-draft PR arrives:

1. Parse the repo's cached CODEOWNERS rules against the PR's changed files
2. If CODEOWNERS matches: pick from eligible owners, weighted by current open assignment count (lowest load first)
3. If no CODEOWNERS match: fall back to the configured team pool for that repo, same load-balancing logic
4. If no pool configured: PR appears in the queue as unassigned ("up next") for anyone to claim manually
5. Record the assignment in the database
6. Default (queue-only): assignment shows in prq's UI as "queued"
7. If the assigned user opted into GitHub notifications: also request the review via GitHub API

**Exclusions:**
- PR author is always excluded from assignment
- Users marked as unavailable are skipped

## UI Structure

### Pages

**`/`** — Login. GitHub OAuth button, brief description of what prq does.

**`/queue`** — The main view. Shows the PR queue for enabled repos. Filterable by repo, assignee, age. Each PR card shows: title, author, repo, age, assigned reviewer (or "up next"), review status. React island with PDS components.

**`/my-reviews`** — Personal review activity. Average time to first review, PRs reviewed this week/month, review activity over time. Only your own data, no comparisons to others.

**`/settings`** — Repo selector, notification preferences, team pool configuration, availability toggle.

**`/docs`** — Served from the `docs/` directory. Quick start, config reference, deployment guides, contributing guide.

### Queue Language

The UX metaphor is a queue throughout:

- Assignments: "added to your queue"
- Counts: "3 in your queue"
- Unassigned PRs: "up next"
- Statuses: "queued" (assigned, awaiting review), "in review" (reviewer has started), "done" (approved/merged)
- Empty state: "queue empty"

### Visual Indicators

PRs older than a configurable threshold (default: 48 hours without review activity) are visually flagged as stale.

### Accountability Without Competition

The queue inherently shows who's reviewing what. "Alex has 4 PRs queued, Jordan has 1" is visible without any scoring or ranking system. Social accountability through transparency, not gamification.

## Documentation

Documentation is a first-class deliverable, not an afterthought. Docs live in `docs/` and are served as a `/docs` route in the app.

### Four Tiers

1. **Quick Start** — Clone, configure, run in under 5 minutes. Zero-to-queue with a local SQLite file. Every step is copy-pasteable.

2. **Configuration Reference** — Every environment variable and config option, documented with defaults and examples. GitHub App setup, OAuth credentials, webhook configuration, repo selection, team pools, CODEOWNERS behavior.

3. **Deployment Guide** — How to run prq in production. Docker, Turso setup, reverse proxy considerations, webhook endpoint configuration. Each deployment target gets its own page.

4. **Contributing Guide** — Project structure, local dev setup, how to add a feature, testing approach.

### Principles

- Every page has a "what you'll need" prereqs section and an expected outcome
- Config examples are copy-pasteable, not pseudocode
- The quick start is tested on a fresh machine

## Testing Strategy

- **Unit tests** for the assignment engine: CODEOWNERS parsing, load balancing, exclusion rules. This is the core logic worth testing thoroughly.
- **Integration tests** for GitHub API interactions using recorded fixtures
- **E2E smoke test** for the OAuth flow and queue page load
- **Vitest** as the test runner

## Out of Scope (v1)

- Multi-org support
- GitLab / other VCS providers
- Slack integration
- Leaderboards or cross-user comparisons
- Comment content analysis or review quality scoring
- Mobile-specific UI (responsive is fine, dedicated mobile views are not)

## Future Considerations

These are not commitments, just acknowledged directions if prq gains traction:

- GitLab support (mentioned as eventual interest)
- Slack notifications ("you've got a new PR in your queue")
- Migration from SQLite to PostgreSQL if concurrency becomes an issue
- Multi-org / multi-tenant support
