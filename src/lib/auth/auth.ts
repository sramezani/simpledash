import "server-only";
import { cimd } from "@better-auth/cimd";
import { fetchClientMetadataResource } from "@better-auth/cimd/node";
import { mcp } from "@better-auth/mcp";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { jwt } from "better-auth/plugins";
import { brand } from "@/config/theme";
import { db } from "@/lib/db/client";
import * as schema from "@/lib/db/schema";
import { env } from "@/lib/env";
import { lazyObject } from "@/lib/lazy";
import { MCP_SCOPES, mcpResource } from "@/lib/mcp/resource";
import { createUserRows } from "@/lib/billing/billing";
import { reactivateSites } from "@/lib/sites/status";
import { ANALYTICS_SCOPE } from "./scopes";
import { forgetGoogleToken } from "./token-cache";

const DAY = 60 * 60 * 24;

/**
 * Better Auth: Google sign-in only, with read-only Analytics access (docs/SPEC.md section 6),
 * and an OAuth 2.1 sign-in for AI assistants that read the numbers through MCP (section 32).
 */
const createAuth = () =>
  betterAuth({
    appName: brand.name,
    baseURL: env.APP_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: { enabled: false },
    // The JWT plugin's own token route isn't used: assistants get tokens from /oauth2/token.
    disabledPaths: ["/token"],
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        scope: [ANALYTICS_SCOPE],
        accessType: "offline",
        // Google only sends a refresh token on a consent screen, so ask every time.
        prompt: "select_account consent",
      },
    },
    account: {
      encryptOAuthTokens: true,
      updateAccountOnSignIn: true,
    },
    session: {
      expiresIn: 30 * DAY,
      updateAge: DAY,
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    advanced: {
      useSecureCookies: env.APP_URL.startsWith("https://"),
      // Store as little as possible: no IP addresses on sessions. Only Google's callback is
      // reachable over HTTP, and Cloudflare rate-limits /api/.
      ipAddress: { disableIpTracking: true },
    },
    databaseHooks: {
      user: {
        // Every new account starts a free trial, with the weekly email switch on.
        create: { after: async (row) => createUserRows(row.id) },
      },
      account: {
        // New Google tokens (sign-in or refresh) mean a "Google access ended" site works again.
        create: { after: async (row) => reactivateFor(row) },
        update: { after: async (row) => reactivateFor(row) },
      },
    },
    plugins: [
      // Signs the assistants' access tokens; no JWT on normal sessions.
      jwt({ disableSettingJwtHeader: true }),
      mcp({
        loginPage: "/signin",
        consentPage: "/connect",
        resource: mcpResource(),
        scopes: [...MCP_SCOPES],
        grantTypes: ["authorization_code", "refresh_token"],
        // Claude, ChatGPT and others prefer a Client ID Metadata Document (below); Cursor,
        // Codex and older clients still register themselves. Only to read, only /mcp.
        allowDynamicClientRegistration: true,
        allowUnauthenticatedClientRegistration: true,
        clientRegistrationDefaultApplicationType: "infer",
        clientRegistrationDefaultScopes: [...MCP_SCOPES],
        clientRegistrationAllowedScopes: [...MCP_SCOPES],
        // A refresh token works once: no replay window.
        refreshTokenReuseInterval: 0,
      }),
      cimd({ fetchClientMetadataResource, metadataProfile: "mcp-2026-07-28" }),
      // Last, as Better Auth asks: sets cookies from server actions.
      nextCookies(),
    ],
  });

async function reactivateFor(row: { userId?: unknown; providerId?: unknown }) {
  if (row.providerId !== "google" || typeof row.userId !== "string") return;
  // New tokens, maybe with a new scope (Search Console): the next call fetches a fresh one.
  forgetGoogleToken(row.userId);
  await reactivateSites(row.userId);
}

/** The Better Auth instance, created on first use. */
export const auth: ReturnType<typeof createAuth> = lazyObject(createAuth);
