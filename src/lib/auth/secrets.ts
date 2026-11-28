import "server-only";
import { symmetricDecrypt } from "better-auth/crypto";
import { auth } from "./auth";

/**
 * Secrets at rest (docs/SPEC.md section 6): Google tokens are encrypted with Better Auth's
 * key (`BETTER_AUTH_SECRET`). If that secret changes, stored secrets can't be read and
 * users connect again.
 */

/** Null when it can't be read (e.g. the secret changed). */
export async function decryptSecret(value: string): Promise<string | null> {
  const ctx = await auth.$context;
  try {
    return await symmetricDecrypt({ key: ctx.secretConfig, data: value });
  } catch {
    return null;
  }
}
