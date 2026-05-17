# Quick Start

Get prq running locally in under 5 minutes.

## What you'll need

- Node.js 22+
- A GitHub account
- A GitHub organization you have admin access to

## 1. Create a GitHub App

1. Go to your org's settings: `https://github.com/organizations/YOUR_ORG/settings/apps/new`
2. Fill in:
   - **App name:** prq (or anything you like)
   - **Homepage URL:** `http://localhost:4321`
   - **Callback URL:** `http://localhost:4321/api/auth/callback`
   - **Webhook URL:** Leave blank for now (polling mode)
   - **Permissions:**
     - Repository: Pull requests → Read
     - Repository: Contents → Read
     - Organization: Members → Read
3. Create the app. Note the **App ID** and **Client ID**.
4. Generate a **client secret** and a **private key** (PEM file).
5. Install the app on your org. Note the **Installation ID** from the URL.

## 2. Clone and configure

```bash
git clone https://github.com/your-org/prq.git
cd prq
npm install
cp .env.example .env
```

Edit `.env` with your GitHub App credentials:

```env
SESSION_SECRET=<run: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
GITHUB_APP_ID=<your app id>
GITHUB_APP_PRIVATE_KEY=<paste the full PEM key contents>
GITHUB_CLIENT_ID=<your client id>
GITHUB_CLIENT_SECRET=<your client secret>
GITHUB_WEBHOOK_SECRET=<any random string — not used in polling mode>
GITHUB_INSTALLATION_ID=<your installation id>
```

## 3. Set up the database and run

```bash
npm run db:push
npm run dev
```

Open `http://localhost:4321`. Sign in with GitHub. Go to Settings and enable the repos you want to watch.

## Expected outcome

After signing in, you'll see the queue page. Within 60 seconds (the default polling interval), open PRs from your enabled repos will appear. You can filter by repo, claim unassigned PRs, and see your personal review stats at `/my-reviews`.
