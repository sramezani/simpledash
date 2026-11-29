import { connection } from "next/server";
import { auth } from "@/lib/auth/auth";

/**
 * OAuth discovery for AI assistants (docs/SPEC.md section 32): the authorization server
 * metadata (RFC 8414), OpenID configuration, and the MCP server's protected resource
 * metadata (RFC 9728), at the root and with the issuer or resource path inserted. Better
 * Auth's MCP plugin answers them; anything else under /.well-known is a 404. The authorization
 * server's metadata is also served at the root address, for clients that look there.
 */
const DISCOVERY = [
  "oauth-authorization-server",
  "openid-configuration",
  "oauth-protected-resource",
];

// Assistants that run in a browser read these across origins.
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "*",
};

async function handle(request: Request, ctx: RouteContext<"/.well-known/[...path]">) {
  await connection();
  const { path } = await ctx.params;
  if (!DISCOVERY.includes(path[0] ?? "")) return new Response("Not found", { status: 404 });
  // Some assistants (Perplexity) look for the authorization server's metadata at the root,
  // without the issuer's path: answer with the same document as the path-inserted address.
  let forwarded = request;
  if (path.length === 1 && path[0] === "oauth-authorization-server") {
    const url = new URL(request.url);
    url.pathname = "/.well-known/oauth-authorization-server/api/auth";
    forwarded = new Request(url, request);
  }
  const response = await auth.handler(forwarded);
  const out = new Response(response.body, response);
  for (const [key, value] of Object.entries(cors)) out.headers.set(key, value);
  return out;
}

export const GET = handle;
export const HEAD = handle;

export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}
