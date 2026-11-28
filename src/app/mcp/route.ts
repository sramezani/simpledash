import { requireMcpAuth } from "@better-auth/mcp";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { and, eq } from "drizzle-orm";
import { connection } from "next/server";
import { auth } from "@/lib/auth/auth";
import { getAccess } from "@/lib/billing/billing";
import { hasAccess } from "@/lib/billing/plan";
import { db } from "@/lib/db/client";
import { oauthConsent } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { mcpResource } from "@/lib/mcp/resource";
import { buildMcpServer } from "@/lib/mcp/server";

/**
 * SimpleDash's MCP server (docs/SPEC.md section 32): https://simpledash.app/mcp, the one
 * link people paste into Claude, ChatGPT and other assistants. Streamable HTTP, stateless:
 * the 2026-07-28 protocol, and 2025-era clients through the SDK's stateless fallback.
 *
 * Every request needs an access token bound to this address (Better Auth checks signature,
 * issuer, audience and expiry). Then the person's consent must still exist, so Disconnect
 * in Settings works at once, even though a token lives an hour.
 */

/** Tells an assistant whose consent was removed to sign in again. */
function disconnected() {
  return new Response(JSON.stringify({ error: "invalid_token" }), {
    status: 401,
    headers: {
      "Content-Type": "application/json",
      "WWW-Authenticate": `Bearer error="invalid_token", error_description="This assistant was disconnected", resource_metadata="${env.APP_URL}/.well-known/oauth-protected-resource/mcp"`,
    },
  });
}

async function stillConnected(userId: string, clientId: string) {
  const row = await db.query.oauthConsent.findFirst({
    where: and(eq(oauthConsent.userId, userId), eq(oauthConsent.clientId, clientId)),
    columns: { id: true },
  });
  return !!row;
}

let handler: ((request: Request) => Promise<Response>) | null = null;

/** Built on first use: the resource address comes from env, which a build doesn't have. */
function mcpHandler() {
  handler ??= requireMcpAuth(
    auth,
    async (request, claims) => {
      const userId = typeof claims.sub === "string" ? claims.sub : null;
      const clientId =
        typeof claims.azp === "string"
          ? claims.azp
          : typeof claims.client_id === "string"
            ? claims.client_id
            : null;
      if (!userId || !clientId || !(await stillConnected(userId, clientId))) return disconnected();
      const ended = !hasAccess(await getAccess(userId));
      return createMcpHandler(() => buildMcpServer({ id: userId }, ended)).fetch(request);
    },
    { resource: mcpResource() },
  );
  return handler;
}

async function handle(request: Request) {
  await connection();
  return mcpHandler()(request);
}

export const GET = handle;
export const POST = handle;
export const DELETE = handle;
