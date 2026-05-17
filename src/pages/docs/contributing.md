---
layout: ../../components/DocsLayout.astro
title: Contributing
---

# Contributing to prq

## Local Development Setup

```bash
git clone https://github.com/your-org/prq.git
cd prq
npm install
npm run db:push
npm run dev
```

The dev server runs at `http://localhost:4321` with hot reload. The setup wizard will walk you through creating a GitHub App on first run.

## Project Structure

```
src/
├── lib/              # Core logic (no framework dependencies)
│   ├── config.ts     # Environment variable loading
│   ├── crypto.ts     # Token encryption and session signing
│   ├── codeowners.ts # CODEOWNERS file parser
│   ├── assignment.ts # Reviewer assignment engine
│   ├── polling.ts    # Background GitHub polling
│   ├── sse.ts        # Server-Sent Events broker
│   ├── db/           # Database schema and client
│   └── github/       # GitHub API and OAuth
├── pages/            # Astro pages and API routes
│   └── api/          # REST endpoints and webhooks
├── components/       # Astro layouts and React islands
└── styles/           # CSS files
```

## Running Tests

```bash
npm test
```

Tests use Vitest. Core logic in `src/lib/` has unit tests in `tests/lib/`.

## Adding a Feature

1. If it involves core logic (assignment, parsing, etc.), write the test first in `tests/lib/`
2. Implement in `src/lib/`
3. Wire into the API layer via `src/pages/api/`
4. Add UI components as React islands if interactive, Astro components if static
5. Update documentation in `docs/`

## Code Conventions

- TypeScript strict mode
- PDS (Pantheon Design System) for UI components
- Drizzle ORM for database access
- No comments unless explaining a non-obvious constraint
