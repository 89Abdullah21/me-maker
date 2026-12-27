import { bigint, boolean, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import type { Autopilot, Facts, Gap, Portfolio, Provider, Theme } from "../types";

const at = (name: string) => timestamp(name, { withTimezone: true });
const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());

// ---------- Better Auth ----------

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: at("created_at").notNull().defaultNow(),
  updatedAt: at("updated_at").notNull().defaultNow(),
});

const userId = () => text("user_id").notNull().references(() => user.id, { onDelete: "cascade" });

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: at("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: at("created_at").notNull().defaultNow(),
  updatedAt: at("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: userId(),
}, (t) => [index("session_user_idx").on(t.userId)]);

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: userId(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: at("access_token_expires_at"),
  refreshTokenExpiresAt: at("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: at("created_at").notNull().defaultNow(),
  updatedAt: at("updated_at").notNull().defaultNow(),
}, (t) => [index("account_user_idx").on(t.userId)]);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: at("expires_at").notNull(),
  createdAt: at("created_at").notNull().defaultNow(),
  updatedAt: at("updated_at").notNull().defaultNow(),
}, (t) => [index("verification_identifier_idx").on(t.identifier)]);

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

// ---------- App ----------

export const profile = pgTable("profile", {
  userId: userId().primaryKey(),
  handle: text("handle").notNull().unique(),
  voice: text("voice").notNull().default(""),
  autopilot: text("autopilot").$type<Autopilot>().notNull().default("draft"),
  theme: text("theme").$type<Theme>().notNull().default("paper"),
  portfolio: jsonb("portfolio").$type<Portfolio>(),
  portfolioBuiltAt: at("portfolio_built_at"),
  published: boolean("published").notNull().default(false),
});

export const source = pgTable("source", {
  id: id(),
  userId: userId(),
  provider: text("provider").$type<Provider>().notNull(),
  /** GitHub username, feed URL, Gmail address, or "export". */
  label: text("label").notNull(),
  /** "live" sources are re-read daily; "import" sources only change on re-upload. */
  mode: text("mode").$type<"live" | "import">().notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  tokenExpiresAt: at("token_expires_at"),
  facts: jsonb("facts").$type<Facts>().notNull().default({}),
  lastSyncedAt: at("last_synced_at"),
  lastError: text("last_error"),
  createdAt: at("created_at").notNull().defaultNow(),
}, (t) => [uniqueIndex("source_unique").on(t.userId, t.provider, t.label)]);

export const activity = pgTable("activity", {
  id: id(),
  userId: userId(),
  sourceId: text("source_id").references(() => source.id, { onDelete: "cascade" }),
  provider: text("provider").$type<Provider>().notNull(),
  externalId: text("external_id").notNull(),
  kind: text("kind").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  url: text("url"),
  occurredAt: at("occurred_at").notNull(),
  hidden: boolean("hidden").notNull().default(false),
  /** Set once autopilot has considered this item, so it is never picked twice. */
  consideredAt: at("considered_at"),
  createdAt: at("created_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("activity_unique").on(t.userId, t.provider, t.externalId),
  index("activity_user_time_idx").on(t.userId, t.occurredAt),
]);

export const post = pgTable("post", {
  id: id(),
  userId: userId(),
  slug: text("slug").notNull(),
  title: text("title").notNull(),
  summary: text("summary").notNull().default(""),
  body: text("body").notNull(),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  gaps: jsonb("gaps").$type<Gap[]>().notNull().default([]),
  activityIds: jsonb("activity_ids").$type<string[]>().notNull().default([]),
  origin: text("origin").$type<"you" | "autopilot">().notNull().default("you"),
  status: text("status").$type<"draft" | "published">().notNull().default("draft"),
  createdAt: at("created_at").notNull().defaultNow(),
  updatedAt: at("updated_at").notNull().defaultNow(),
  publishedAt: at("published_at"),
}, (t) => [uniqueIndex("post_slug_unique").on(t.userId, t.slug)]);

export const aiUsage = pgTable("ai_usage", {
  userId: userId(),
  day: text("day").notNull(),
  count: integer("count").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.userId, t.day] })]);

export type Source = typeof source.$inferSelect;
export type Activity = typeof activity.$inferSelect;
export type Post = typeof post.$inferSelect;
export type Profile = typeof profile.$inferSelect;
