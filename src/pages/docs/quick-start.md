---
layout: ../../components/DocsLayout.astro
title: Quick Start
---

# Quick Start

Get prq running locally in under 5 minutes.

## What you'll need

- Node.js 22+
- A GitHub account
- A GitHub organization you have admin access to

## 1. Clone and run

```bash
git clone https://github.com/your-org/prq.git
cd prq
npm install
npm run db:push
npm run dev
```

Open `http://localhost:4321`. You'll be redirected to the setup wizard.

## 2. Create a GitHub App

Click **Create GitHub App**. You'll be taken to GitHub to name the app, then redirected back to prq automatically.

## 3. Install the app

Click **Install on GitHub** and choose your organization. Select which repositories prq should have access to.

After installation, you'll be redirected back to prq to sign in.

## Expected outcome

After signing in, you'll see the queue page. Within 60 seconds (the default polling interval), open PRs from your enabled repos will appear. You can filter by repo, claim unassigned PRs, and see your personal review stats at `/my-reviews`.
