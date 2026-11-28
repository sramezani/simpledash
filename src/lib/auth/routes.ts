/**
 * Better Auth endpoints reachable over HTTP. Sign-in and sign-out run as server
 * actions (auth.api on the server), so the browser only needs Google's callback.
 * Everything else, such as /get-access-token or /refresh-token (which would hand
 * Google tokens to the browser), answers 404. Tokens never leave the server.
 *
 * AI assistants (docs/SPEC.md section 32) also need the OAuth 2.1 endpoints they call
 * themselves: authorize, token, registration, revocation, userinfo, and the public keys
 * their tokens are signed with. Consent runs as a server action, like sign-in.
 */
const PUBLIC_AUTH_PATHS = new Set([
  "/api/auth/callback/google",
  "/api/auth/error",
  "/api/auth/oauth2/authorize",
  "/api/auth/oauth2/token",
  "/api/auth/oauth2/register",
  "/api/auth/oauth2/revoke",
  "/api/auth/oauth2/userinfo",
  "/api/auth/jwks",
]);

export function isPublicAuthPath(pathname: string): boolean {
  return PUBLIC_AUTH_PATHS.has(pathname.replace(/\/+$/, ""));
}
