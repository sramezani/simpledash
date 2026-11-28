/**
 * The database schema (docs/SPEC.md section 9). IDs are text, Better Auth style,
 * and every user_id foreign key cascades on delete. No table holds visitor-level data.
 */

// Better Auth tables: generated with `npx auth generate` (the Better Auth CLI),
// with timestamps switched to timestamptz. `account` holds the encrypted Google tokens.
import { relations, sql } from "drizzle-orm";
import { TRIAL_DAYS } from "@/config/plans";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_userId_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("account_userId_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

// ── Sign-in for AI assistants (MCP, docs/SPEC.md section 32) ────────────
// Better Auth's jwt, oauth-provider (through @better-auth/mcp) and cimd plugin tables,
// generated with , with timestamps switched to timestamptz. They hold
// the assistants a user connected, their tokens and consents: no numbers, no visitor data.

export const jwks = pgTable("jwks", {
  id: text("id").primaryKey(),
  publicKey: text("public_key").notNull(),
  privateKey: text("private_key").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  alg: text("alg"),
  crv: text("crv"),
});

export const oauthClient = pgTable(
  "oauth_client",
  {
    id: text("id").primaryKey(),
    clientId: text("client_id").notNull().unique(),
    clientSecret: text("client_secret"),
    clientDiscoveryId: text("client_discovery_id"),
    disabled: boolean("disabled").default(false),
    skipConsent: boolean("skip_consent"),
    enableEndSession: boolean("enable_end_session"),
    subjectType: text("subject_type"),
    scopes: text("scopes").array(),
    clientCredentialsScopes: text("client_credentials_scopes")
      .array()
      .default([]),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
    name: text("name"),
    uri: text("uri"),
    icon: text("icon"),
    contacts: text("contacts").array(),
    tos: text("tos"),
    policy: text("policy"),
    softwareId: text("software_id"),
    softwareVersion: text("software_version"),
    softwareStatement: text("software_statement"),
    redirectUris: text("redirect_uris").array().notNull(),
    postLogoutRedirectUris: text("post_logout_redirect_uris").array(),
    backchannelLogoutUri: text("backchannel_logout_uri"),
    backchannelLogoutSessionRequired: boolean(
      "backchannel_logout_session_required",
    ),
    tokenEndpointAuthMethod: text("token_endpoint_auth_method"),
    applicationType: text("application_type"),
    jwks: text("jwks"),
    jwksUri: text("jwks_uri"),
    grantTypes: text("grant_types").array(),
    responseTypes: text("response_types").array(),
    requirePKCE: boolean("require_pkce"),
    dpopBoundAccessTokens: boolean("dpop_bound_access_tokens").default(false),
    referenceId: text("reference_id"),
    metadata: jsonb("metadata"),
  },
  (table) => [index("oauthClient_userId_idx").on(table.userId)],
);

export const oauthResource = pgTable("oauth_resource", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull().unique(),
  name: text("name").notNull(),
  accessTokenTtl: integer("access_token_ttl"),
  refreshTokenTtl: integer("refresh_token_ttl"),
  signingAlgorithm: text("signing_algorithm"),
  signingKeyId: text("signing_key_id"),
  allowedScopes: text("allowed_scopes").array(),
  customClaims: jsonb("custom_claims"),
  dpopBoundAccessTokensRequired: boolean(
    "dpop_bound_access_tokens_required",
  ).default(false),
  disabled: boolean("disabled").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }),
  policyVersion: integer("policy_version").default(1),
  metadata: jsonb("metadata"),
});

export const oauthClientResource = pgTable(
  "oauth_client_resource",
  {
    id: text("id").primaryKey(),
    clientId: text("client_id")
      .notNull()
      .references(() => oauthClient.clientId, { onDelete: "cascade" }),
    resourceId: text("resource_id")
      .notNull()
      .references(() => oauthResource.identifier, { onDelete: "cascade" }),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("oauthClientResource_clientId_resourceId_uidx").on(
      table.clientId,
      table.resourceId,
    ),
    index("oauthClientResource_clientId_idx").on(table.clientId),
    index("oauthClientResource_resourceId_idx").on(table.resourceId),
  ],
);

export const oauthRefreshToken = pgTable(
  "oauth_refresh_token",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    clientId: text("client_id")
      .notNull()
      .references(() => oauthClient.clientId, { onDelete: "cascade" }),
    sessionId: text("session_id").references(() => session.id, {
      onDelete: "set null",
    }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    referenceId: text("reference_id"),
    authorizationCodeId: text("authorization_code_id"),
    resources: text("resources").array(),
    requestedUserInfoClaims: text("requested_user_info_claims").array(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    revoked: timestamp("revoked", { withTimezone: true }),
    rotatedAt: timestamp("rotated_at", { withTimezone: true }),
    rotationReplayResponse: text("rotation_replay_response"),
    rotationReplayExpiresAt: timestamp("rotation_replay_expires_at", { withTimezone: true }),
    authTime: timestamp("auth_time", { withTimezone: true }),
    confirmation: jsonb("confirmation"),
    scopes: text("scopes").array().notNull(),
  },
  (table) => [
    index("oauthRefreshToken_clientId_idx").on(table.clientId),
    index("oauthRefreshToken_sessionId_idx").on(table.sessionId),
    index("oauthRefreshToken_userId_idx").on(table.userId),
    index("oauthRefreshToken_authorizationCodeId_idx").on(
      table.authorizationCodeId,
    ),
  ],
);

export const oauthAccessToken = pgTable(
  "oauth_access_token",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    clientId: text("client_id")
      .notNull()
      .references(() => oauthClient.clientId, { onDelete: "cascade" }),
    sessionId: text("session_id").references(() => session.id, {
      onDelete: "set null",
    }),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    referenceId: text("reference_id"),
    authorizationCodeId: text("authorization_code_id"),
    resources: text("resources").array(),
    requestedUserInfoClaims: text("requested_user_info_claims").array(),
    refreshId: text("refresh_id").references(() => oauthRefreshToken.id, {
      onDelete: "cascade",
    }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    revoked: timestamp("revoked", { withTimezone: true }),
    confirmation: jsonb("confirmation"),
    scopes: text("scopes").array().notNull(),
  },
  (table) => [
    index("oauthAccessToken_clientId_idx").on(table.clientId),
    index("oauthAccessToken_sessionId_idx").on(table.sessionId),
    index("oauthAccessToken_userId_idx").on(table.userId),
    index("oauthAccessToken_authorizationCodeId_idx").on(
      table.authorizationCodeId,
    ),
    index("oauthAccessToken_refreshId_idx").on(table.refreshId),
  ],
);

export const oauthConsent = pgTable(
  "oauth_consent",
  {
    id: text("id").primaryKey(),
    clientId: text("client_id")
      .notNull()
      .references(() => oauthClient.clientId, { onDelete: "cascade" }),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    referenceId: text("reference_id"),
    resources: text("resources").array(),
    requestedUserInfoClaims: text("requested_user_info_claims").array(),
    scopes: text("scopes").array().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    index("oauthConsent_clientId_idx").on(table.clientId),
    index("oauthConsent_userId_idx").on(table.userId),
  ],
);

export const oauthClientAssertion = pgTable("oauth_client_assertion", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

/**
 * How many MCP tool calls each user made per day (docs/SPEC.md section 32): a count only, no
 * questions and no answers, so /admin can tell whether anyone uses SimpleDash in an assistant.
 */
export const mcpDay = pgTable(
  "mcp_day",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    calls: integer("calls").default(0).notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.day] })],
);

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  sites: many(site),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

// ── Sites and the report cache (Sprint 1) ──────────────────────────────

/**
 * A GA4 property connected by a user. `added_at` set means the site is in the user's
 * list (no limit, on any plan); `is_active` is the one the dashboard opens with.
 * Rows that left the list keep their notes and settings, so adding the site again restores them.
 */
export const site = pgTable(
  "site",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    propertyId: text("property_id").notNull(), // e.g. properties/123456
    isActive: boolean("is_active").default(false).notNull(),
    displayName: text("display_name").notNull(),
    domain: text("domain"),
    timeZone: text("time_zone").notNull(),
    currencyCode: text("currency_code").notNull(),
    serviceLevel: text("service_level").notNull(),
    propertyCreatedAt: timestamp("property_created_at", { withTimezone: true }),
    signupEvent: text("signup_event"),
    status: text("status", { enum: ["ok", "needs_reconnect", "no_access"] })
      .default("ok")
      .notNull(),
    quotaBlockedUntil: timestamp("quota_blocked_until", { withTimezone: true }),
    /** In the user's list since; null when it isn't (switched away from, or removed). */
    addedAt: timestamp("added_at", { withTimezone: true }),
    /** When its dashboard was last opened (stamped at most hourly), for warm-cache. */
    lastViewedAt: timestamp("last_viewed_at", { withTimezone: true }),
    /** The Search Console property for Google search insights, e.g. sc-domain:example.com. */
    searchConsoleUrl: text("search_console_url"),
    /** Extra spellings of the site's name, for "Your name vs others" (at most 10). */
    brandTerms: text("brand_terms")
      .array()
      .default(sql`'{}'::text[]`)
      .notNull(),
    /** What counts as a sale: a GA4 event, or a "thank you" page path. */
    saleEvent: text("sale_event"),
    salePage: text("sale_page"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("site_user_property_idx").on(table.userId, table.propertyId),
    uniqueIndex("site_one_active_per_user_idx")
      .on(table.userId)
      .where(sql`${table.isActive}`),
    index("site_property_idx").on(table.propertyId),
    index("site_added_idx")
      .on(table.userId, table.addedAt)
      .where(sql`${table.addedAt} is not null`),
  ],
);

/**
 * Aggregated GA4 reports, shared per property, never per viewer. One row per
 * report, range and extra inputs, always holding the newest fetch. Never visitor-level data.
 */
export const reportCache = pgTable(
  "report_cache",
  {
    propertyId: text("property_id").notNull(),
    report: text("report").notNull(),
    rangeType: text("range_type").notNull(),
    paramsHash: text("params_hash").notNull(),
    windowStart: date("window_start").notNull(),
    windowEnd: date("window_end").notNull(),
    payload: jsonb("payload").notNull(),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull(),
    refreshingUntil: timestamp("refreshing_until", { withTimezone: true }),
    lastError: text("last_error"),
  },
  (table) => [
    primaryKey({ columns: [table.propertyId, table.report, table.rangeType, table.paramsHash] }),
    index("report_cache_fetched_at_idx").on(table.fetchedAt),
  ],
);

export const siteRelations = relations(site, ({ one }) => ({
  user: one(user, { fields: [site.userId], references: [user.id] }),
}));

export type Site = typeof site.$inferSelect;
export type ReportCacheRow = typeof reportCache.$inferSelect;

// ── Chart notes (Sprint 3) ──────────────────────────────────────────────

/**
 * A note on the visitors chart, e.g. "Launched on Product Hunt". Never sent to GA4, never
 * public. Marking the weekly Google search action done adds one (docs/SPEC.md section 31.3).
 */
export const chartNote = pgTable(
  "chart_note",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => site.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    text: varchar("text", { length: 80 }).notNull(),
    /** Set when the note marks a weekly Google search action done: the page and the search. */
    searchPage: text("search_page"),
    searchQuery: text("search_query"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("chart_note_site_day_idx").on(table.siteId, table.day)],
);

export type ChartNote = typeof chartNote.$inferSelect;

// ── Email, public page and billing (Sprint 4) ───────────────────────────

/** Per-user settings. Created with the user (a database hook) and on first use. */
export const userSettings = pgTable("user_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  weeklyEmail: boolean("weekly_email").default(true).notNull(),
  emailNoticeDismissed: boolean("email_notice_dismissed").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

/** The optional public stats page of one site, /p/<slug>. */
export const publicPage = pgTable(
  "public_page",
  {
    siteId: text("site_id")
      .primaryKey()
      .references(() => site.id, { onDelete: "cascade" }),
    /** The site's owner, kept for clean-up (disconnect, delete account). */
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    slug: text("slug").notNull().unique(),
    enabled: boolean("enabled").default(false).notNull(),
    cards: text("cards").array().notNull(),
    indexable: boolean("indexable").default(true).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("public_page_user_idx").on(table.userId)],
);

/**
 * A free trial from sign-up, then the subscription. Stripe is only involved once someone
 * subscribes (docs/SPEC.md section 16).
 */
export const billing = pgTable("billing", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  /**
   * When the free trial ends. New accounts: sign-up plus TRIAL_DAYS. Accounts from before the
   * trial (migration 0009) got TRIAL_DAYS from the day it ran.
   */
  trialEndsAt: timestamp("trial_ends_at", { withTimezone: true })
    .default(sql.raw(`now() + interval '${TRIAL_DAYS} days'`))
    .notNull(),
  /** The trial emails, each sent once: "3 days left", and "your trial ended". */
  trialReminderSentAt: timestamp("trial_reminder_sent_at", { withTimezone: true }),
  trialEndedSentAt: timestamp("trial_ended_sent_at", { withTimezone: true }),
  /** The one-off email to accounts from before the trial, saying Free is ending. */
  planChangeSentAt: timestamp("plan_change_sent_at", { withTimezone: true }),
  /** The Stripe subscription status, or null before the first subscription. */
  status: text("status"),
  /** Which paid plan the subscription is for, from its price (the webhook). Null before the first payment. */
  plan: text("plan", { enum: ["pro"] }),
  stripeCustomerId: text("stripe_customer_id").unique(),
  stripeSubscriptionId: text("stripe_subscription_id"),
  planInterval: text("plan_interval", { enum: ["month", "year"] }),
  currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false).notNull(),
  /** When the subscription state we hold was true at Stripe, so older events can't overwrite it. */
  stateAt: timestamp("state_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

/** One row per weekly email sent: the key makes a second send in the same week impossible. */
export const emailSend = pgTable(
  "email_send",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    weekStart: date("week_start").notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }).defaultNow().notNull(),
    providerMessageId: text("provider_message_id"),
  },
  (table) => [primaryKey({ columns: [table.userId, table.weekStart] })],
);

/** Stripe events already handled, so a repeated delivery is skipped. */
export const stripeEvent = pgTable("stripe_event", {
  eventId: text("event_id").primaryKey(),
  type: text("type").notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).defaultNow().notNull(),
});

export type Billing = typeof billing.$inferSelect;
export type PublicPage = typeof publicPage.$inferSelect;
export type UserSettings = typeof userSettings.$inferSelect;
