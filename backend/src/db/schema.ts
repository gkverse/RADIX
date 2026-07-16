import {
  pgTable,
  pgEnum,
  uuid,
  text,
  real,
  timestamp,
  jsonb,
  unique,
} from 'drizzle-orm/pg-core'

// Enums
export const roleEnum = pgEnum('role', ['owner', 'member'])
export const statusEnum = pgEnum('status', ['open', 'investigating', 'resolved'])
export const confidenceEnum = pgEnum('confidence', ['high', 'medium', 'low', 'none'])
export const logLevelEnum = pgEnum('log_level', ['info', 'warn', 'error'])
export const auditActionEnum = pgEnum('audit_action', ['generated', 'regenerated', 'revoked'])

// USERS TABLE
export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
})

// PROJECTS TABLE
export const projects = pgTable('projects', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  apiKeyHash: text('api_key_hash').notNull().unique(), // ← HASH ONLY, never plaintext
  repoName: text('repo_name'),
  ownerId: uuid('owner_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow(),
})

// API KEY AUDIT TABLE
export const apiKeyAudit = pgTable('api_key_audit', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  action: auditActionEnum('action').notNull(),
  regeneratedBy: uuid('regenerated_by').notNull().references(() => users.id),
  createdAt: timestamp('created_at').defaultNow(),
})

// PROJECT MEMBERS TABLE
export const projectMembers = pgTable('project_members', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  role: roleEnum('role').notNull().default('member'),
  invitedAt: timestamp('invited_at').defaultNow(),
})

// SLACK WORKSPACE CONFIG TABLE
export const slackWorkspaceConfig = pgTable('slack_workspace_config', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' })
    .unique(),
  slackWebhookUrl: text('slack_webhook_url').notNull(),
  createdBy: uuid('created_by').notNull().references(() => users.id),
  createdAt: timestamp('created_at').defaultNow(),
})

// DEPLOYMENTS TABLE
export const deployments = pgTable(
  'deployments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    commitId: text('commit_id').notNull(),
    commitSha: text('commit_sha').notNull(),
    deployedBy: text('deployed_by').notNull(),
    filesChanged: text('files_changed').array(),
    timestamp: timestamp('timestamp').notNull(),
  },
  (table) => ({
    uniqueCommit: unique().on(table.projectId, table.commitSha), // ← Prevents duplicates
  })
)

// METRICS TABLE
export const metrics = pgTable('metrics', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  serviceName: text('service_name').notNull().default('default'),
  cpu: real('cpu').notNull(),
  errorRate: real('error_rate').notNull(),
  responseTime: real('response_time').notNull(),
  dbLatency: real('db_latency').notNull(),
  recordedAt: timestamp('recorded_at').defaultNow(),
})

// LOGS TABLE
export const logs = pgTable('logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  message: text('message').notNull(),
  level: logLevelEnum('level').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
})

// INCIDENTS TABLE
export const incidents = pgTable('incidents', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  serviceName: text('service_name').notNull(),
  title: text('title').notNull(),
  status: statusEnum('status').notNull().default('open'),
  aiSummary: text('ai_summary'),
  confidence: confidenceEnum('confidence').notNull(),
  evidence: jsonb('evidence'),
  postmortem: text('postmortem'),
  postmortemGeneratedAt: timestamp('postmortem_generated_at'),
  summaryAccurate: text('summary_accurate'),
  createdAt: timestamp('created_at').defaultNow(),
  resolvedAt: timestamp('resolved_at'),
})

// INCIDENT COMMENTS TABLE
export const incidentComments = pgTable('incident_comments', {
  id: uuid('id').defaultRandom().primaryKey(),
  incidentId: uuid('incident_id')
    .notNull()
    .references(() => incidents.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id),
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
})