import { describe, expect, it } from "vitest";
import { isPublicAuthPath } from "./routes";

describe("isPublicAuthPath", () => {
  it("lets Google's callback through", () => {
    expect(isPublicAuthPath("/api/auth/callback/google")).toBe(true);
    expect(isPublicAuthPath("/api/auth/callback/google/")).toBe(true);
  });

  it("lets AI assistants reach the OAuth endpoints they call themselves", () => {
    for (const path of [
      "/api/auth/oauth2/authorize",
      "/api/auth/oauth2/token",
      "/api/auth/oauth2/register",
      "/api/auth/oauth2/revoke",
      "/api/auth/jwks",
    ]) {
      expect(isPublicAuthPath(path), path).toBe(true);
    }
  });

  it("blocks endpoints that would hand tokens or accounts to the browser", () => {
    for (const path of [
      "/api/auth/get-access-token",
      "/api/auth/refresh-token",
      "/api/auth/account-info",
      "/api/auth/list-accounts",
      "/api/auth/get-session",
      "/api/auth/sign-in/social",
      "/api/auth/delete-user",
      "/api/auth/callback/github",
      // Consent and the consent list run on the server only.
      "/api/auth/oauth2/consent",
      "/api/auth/oauth2/get-consents",
      "/api/auth/oauth2/delete-consent",
      "/api/auth/oauth2/public-client",
      "/api/auth/oauth2/get-clients",
    ]) {
      expect(isPublicAuthPath(path), path).toBe(false);
    }
  });
});
