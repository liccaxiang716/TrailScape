import { index, integer, primaryKey, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

// Identity is supplied by Sites dispatch. Emails and raw device coordinates are
// deliberately absent from the application database.
export const profiles = sqliteTable("profiles", {
  userId: text("user_id").primaryKey(),
  displayName: text("display_name").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const journeys = sqliteTable("journeys", {
  userId: text("user_id").notNull().references(() => profiles.userId),
  trailId: text("trail_id").notNull(),
  stateJson: text("state_json").notNull(),
  version: integer("version").notNull().default(0),
  updatedAt: text("updated_at").notNull(),
}, (table) => [primaryKey({ columns: [table.userId, table.trailId] })]);

export const visits = sqliteTable("visits", {
  userId: text("user_id").notNull().references(() => profiles.userId),
  trailId: text("trail_id").notNull(),
  checkpointId: text("checkpoint_id").notNull(),
  method: text("method").notNull(),
  distanceMeters: real("distance_meters").notNull(),
  accuracyMeters: real("accuracy_meters").notNull(),
  observedAt: text("observed_at").notNull(),
  checkedInAt: text("checked_in_at").notNull(),
}, (table) => [primaryKey({ columns: [table.userId, table.trailId, table.checkpointId] })]);

export const media = sqliteTable("media", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull().references(() => profiles.userId),
  objectKey: text("object_key").notNull(),
  contentType: text("content_type").notNull(),
  byteSize: integer("byte_size").notNull(),
  status: text("status").notNull(),
  createdAt: text("created_at").notNull(),
}, (table) => [index("media_owner_idx").on(table.ownerId), uniqueIndex("media_object_key_idx").on(table.objectKey)]);

export const notes = sqliteTable("notes", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => profiles.userId),
  trailId: text("trail_id").notNull(),
  checkpointId: text("checkpoint_id").notNull(),
  type: text("type").notNull(),
  text: text("text").notNull(),
  mediaId: text("media_id").references(() => media.id),
  idempotencyKey: text("idempotency_key").notNull(),
  createdAt: text("created_at").notNull(),
  hiddenAt: text("hidden_at"),
  deletedAt: text("deleted_at"),
}, (table) => [
  uniqueIndex("notes_user_idempotency_idx").on(table.userId, table.idempotencyKey),
  index("notes_checkpoint_page_idx").on(table.trailId, table.checkpointId, table.createdAt, table.id),
  index("notes_media_visibility_idx").on(table.mediaId, table.hiddenAt, table.deletedAt),
]);

export const reports = sqliteTable("reports", {
  id: text("id").primaryKey(),
  noteId: text("note_id").notNull().references(() => notes.id),
  reporterId: text("reporter_id").notNull().references(() => profiles.userId),
  reason: text("reason").notNull(),
  createdAt: text("created_at").notNull(),
}, (table) => [uniqueIndex("reports_note_user_idx").on(table.noteId, table.reporterId), index("reports_page_idx").on(table.createdAt, table.id)]);

// One bounded row per account/action; each row resets when its window expires.
export const rateLimits = sqliteTable("rate_limits", {
  userId: text("user_id").notNull().references(() => profiles.userId),
  action: text("action").notNull(),
  windowStart: integer("window_start").notNull(),
  count: integer("count").notNull(),
}, (table) => [primaryKey({ columns: [table.userId, table.action] })]);

export const photoWorlds = sqliteTable("photo_worlds", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull().references(() => profiles.userId),
  trailId: text("trail_id").notNull(),
  submissionKey: text("submission_key").notNull(),
  fingerprint: text("fingerprint").notNull(),
  quality: text("quality", { enum: ["draft", "refined"] }).notNull().default("draft"),
  createdAt: integer("created_at").notNull(),
  stage: text("stage").notNull(),
  operationId: text("operation_id"),
  payload: text("payload").notNull().default("{}"),
  error: text("error"),
  published: integer("published").notNull().default(0),
  leaseToken: text("lease_token"),
  leaseUntil: integer("lease_until").notNull().default(0),
}, table => [
  uniqueIndex("world_submission_idx").on(table.ownerId,table.trailId,table.submissionKey),
  index("world_fingerprint_idx").on(table.ownerId,table.trailId,table.fingerprint),
  index("world_quota_idx").on(table.createdAt,table.stage),
  index("world_gallery_idx").on(table.trailId,table.published,table.createdAt),
]);

// Only hashes of random credentials are stored. A grant moves atomically from
// consent to a short-lived code, then to one expiring Pages session.
export const pagesAccountGrants = sqliteTable("pages_account_grants", {
  secretHash: text("secret_hash").primaryKey(),
  stage: text("stage", { enum: ["consent", "code", "session"] }).notNull(),
  userId: text("user_id").notNull(),
  challenge: text("challenge"),
  state: text("state"),
  expiresAt: integer("expires_at").notNull(),
  isModerator: integer("is_moderator").notNull(),
  canCreateWorlds: integer("can_create_worlds").notNull(),
  policyVersion: text("policy_version").notNull(),
}, table => [
  index("pages_grants_expiry_idx").on(table.expiresAt),
  index("pages_grants_user_idx").on(table.userId, table.stage),
]);
