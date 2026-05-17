---
layout: ../../components/DocsLayout.astro
title: Deployment
---

# Deployment Guide

prq is designed to run as a single container. Here are the recommended approaches.

## Docker (recommended)

```bash
docker build -t prq .
docker run -d \
  --name prq \
  -p 3000:3000 \
  --env-file .env \
  -v prq-data:/app/data \
  prq
```

## Docker Compose

```bash
docker compose up -d
```

## Production Database (Turso)

For production, use [Turso](https://turso.tech/) for a managed SQLite database:

1. Install the Turso CLI: `curl -sSfL https://get.tur.so/install.sh | bash`
2. Create a database: `turso db create prq`
3. Get the URL: `turso db show prq --url`
4. Create a token: `turso db tokens create prq`
5. Set `DATABASE_URL` to the Turso URL (e.g., `libsql://prq-your-org.turso.io?authToken=your-token`)

## Webhooks

For real-time updates, configure the GitHub App's webhook URL to point to your deployed instance:

```
https://your-domain.com/api/webhooks/github
```

Make sure the webhook secret in the GitHub App matches your `GITHUB_WEBHOOK_SECRET` env var.

Without webhooks, prq falls back to polling (default: every 60 seconds).

## Reverse Proxy

If running behind nginx or similar, ensure:

- WebSocket/SSE connections are not buffered: `proxy_buffering off;`
- Timeouts are long enough for SSE: `proxy_read_timeout 86400;`
- The `X-Forwarded-For` and `X-Forwarded-Proto` headers are set

## What you'll need

- Docker or a Node.js 22+ runtime
- A GitHub App installed on your org (see Quick Start)
- A domain with HTTPS for webhook support

## Expected outcome

After deployment, users in your org can sign in at your domain, enable repos, and start seeing the PR queue. If webhooks are configured, updates appear in real-time. Otherwise, they appear within the polling interval.
