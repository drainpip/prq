import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  githubId: integer('github_id').notNull().unique(),
  login: text('login').notNull(),
  displayName: text('display_name'),
  avatarUrl: text('avatar_url'),
  accessToken: text('access_token'),
  notifyViaGithub: integer('notify_via_github', { mode: 'boolean' }).notNull().default(false),
  available: integer('available', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const orgs = sqliteTable('orgs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  githubId: integer('github_id').notNull().unique(),
  login: text('login').notNull(),
  installedBy: integer('installed_by').notNull().references(() => users.id),
  webhookSecret: text('webhook_secret'),
  pollingIntervalMs: integer('polling_interval_ms').notNull().default(60000),
});

export const repos = sqliteTable('repos', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  githubId: integer('github_id').notNull().unique(),
  name: text('name').notNull(),
  orgId: integer('org_id').notNull().references(() => orgs.id),
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(false),
  codeownersCache: text('codeowners_cache'),
  codeownersCachedAt: integer('codeowners_cached_at', { mode: 'timestamp' }),
  lastPolledAt: integer('last_polled_at', { mode: 'timestamp' }),
});

export const pullRequests = sqliteTable('pull_requests', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  githubId: integer('github_id').notNull().unique(),
  repoId: integer('repo_id').notNull().references(() => repos.id),
  number: integer('number').notNull(),
  title: text('title').notNull(),
  authorLogin: text('author_login').notNull(),
  url: text('url').notNull(),
  state: text('state', { enum: ['open', 'closed', 'merged'] }).notNull(),
  draft: integer('draft', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  lastSeenAt: integer('last_seen_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const assignments = sqliteTable('assignments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  prId: integer('pr_id').notNull().references(() => pullRequests.id),
  reviewerUserId: integer('reviewer_user_id').notNull().references(() => users.id),
  assignedAt: integer('assigned_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  completedAt: integer('completed_at', { mode: 'timestamp' }),
  source: text('source', { enum: ['codeowners', 'pool', 'manual'] }).notNull(),
});

export const reviewActivity = sqliteTable('review_activity', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  prId: integer('pr_id').notNull().references(() => pullRequests.id),
  userId: integer('user_id').notNull().references(() => users.id),
  activityType: text('activity_type', {
    enum: ['comment', 'review', 'approval', 'changes_requested'],
  }).notNull(),
  githubTimestamp: integer('github_timestamp', { mode: 'timestamp' }).notNull(),
});

export const appConfig = sqliteTable('app_config', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export type UserSelect = typeof users.$inferSelect;
export type PRSelect = typeof pullRequests.$inferSelect;
export type AssignmentSelect = typeof assignments.$inferSelect;
