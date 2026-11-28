import { oauthProviderOpenIdConfigMetadata } from "@better-auth/oauth-provider";
import { connection } from "next/server";
import { auth } from "@/lib/auth/auth";

/**
 * OpenID Connect discovery for the sign-in for AI assistants (docs/SPEC.md section 32), at
 * the issuer (`/api/auth`). Some clients look here instead of RFC 8414's address.
 */
export async function GET(request: Request) {
  await connection();
  const response = await oauthProviderOpenIdConfigMetadata(auth, {
    headers: { "Access-Control-Allow-Origin": "*" },
  })(request);
  return response;
}
