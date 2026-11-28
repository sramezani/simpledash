import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { oauthAccessToken, oauthClient, oauthConsent, oauthRefreshToken } from "@/lib/db/schema";

/**
 * The AI assistants a user connected (docs/SPEC.md section 32), for Settings → AI
 * assistants, and disconnecting one: its consent and every token it holds go at once.
 */

export type ConnectedAssistant = {
  id: string;
  /** What the assistant calls itself ("Claude"); self-declared when it registered itself. */
  name: string;
  /** Where its sign-in returned to, or its own address: the part that can be trusted. */
  host: string | null;
  connectedAt: Date;
};

const hostOf = (url: string | null | undefined) => {
  try {
    return url ? new URL(url).host : null;
  } catch {
    return null;
  }
};

export async function listConnectedAssistants(userId: string): Promise<ConnectedAssistant[]> {
  const rows = await db
    .select({
      id: oauthConsent.id,
      clientId: oauthConsent.clientId,
      createdAt: oauthConsent.createdAt,
      name: oauthClient.name,
      uri: oauthClient.uri,
      redirectUris: oauthClient.redirectUris,
    })
    .from(oauthConsent)
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthConsent.clientId))
    .where(eq(oauthConsent.userId, userId))
    .orderBy(desc(oauthConsent.createdAt));
  return rows.map((r) => ({
    id: r.id,
    name: r.name?.trim() || "An AI assistant",
    // A client ID that is a URL (a Client ID Metadata Document) is the assistant's own address.
    host: hostOf(r.clientId.startsWith("https://") ? r.clientId : (r.redirectUris[0] ?? r.uri)),
    connectedAt: r.createdAt,
  }));
}

/** Removes the consent and the assistant's tokens. False when it isn't this user's. */
export async function disconnectAssistant(userId: string, consentId: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [removed] = await tx
      .delete(oauthConsent)
      .where(and(eq(oauthConsent.id, consentId), eq(oauthConsent.userId, userId)))
      .returning({ clientId: oauthConsent.clientId });
    if (!removed) return false;
    const mine = (t: typeof oauthRefreshToken | typeof oauthAccessToken) =>
      and(eq(t.userId, userId), eq(t.clientId, removed.clientId));
    await tx.delete(oauthAccessToken).where(mine(oauthAccessToken));
    await tx.delete(oauthRefreshToken).where(mine(oauthRefreshToken));
    return true;
  });
}
