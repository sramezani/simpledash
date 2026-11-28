import { env } from "@/lib/env";

/**
 * SimpleDash's MCP server (docs/SPEC.md section 32): the one address people paste into
 * Claude, ChatGPT or another assistant. Access tokens are bound to it (RFC 8707).
 */
export const mcpResource = () => `${env.APP_URL}/mcp`;

/** The only scope an assistant gets: read the numbers. Nothing can be changed through MCP. */
export const MCP_SCOPE = "mcp:read";

/** Every scope the sign-in for assistants offers: OpenID for the account, and reading. */
export const MCP_SCOPES = ["openid", "profile", "email", "offline_access", MCP_SCOPE] as const;
