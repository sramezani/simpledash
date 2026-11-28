import "server-only";
import { and, isNull, lt, notExists, or, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  mcpDay,
  oauthAccessToken,
  oauthClient,
  oauthConsent,
  oauthRefreshToken,
  reportCache,
  session,
  verification,
} from "@/lib/db/schema";

const DAY = 24 * 60 * 60 * 1000;

/**
 * Daily at 03:30 UTC: old report caches, expired sessions and sign-in leftovers, and for AI
 * assistants (docs/SPEC.md section 32): expired tokens, assistants that registered
 * themselves but never got connected within 30 days, and usage counts older than a year.
 */
export async function cleanupJob(now: Date = new Date()) {
  const caches = await db
    .delete(reportCache)
    .where(lt(reportCache.fetchedAt, new Date(now.getTime() - 7 * DAY)))
    .returning({ id: reportCache.propertyId });
  const sessions = await db
    .delete(session)
    .where(lt(session.expiresAt, now))
    .returning({ id: session.id });
  const verifications = await db
    .delete(verification)
    .where(lt(verification.expiresAt, now))
    .returning({ id: verification.id });
  await db.delete(oauthAccessToken).where(lt(oauthAccessToken.expiresAt, now));
  await db.delete(oauthRefreshToken).where(lt(oauthRefreshToken.expiresAt, now));
  // Anyone can register an assistant (dynamic client registration): those that never got
  // anyone's consent go after 30 days, so the table can't fill up.
  const clients = await db
    .delete(oauthClient)
    .where(
      and(
        isNull(oauthClient.userId),
        or(
          isNull(oauthClient.createdAt),
          lt(oauthClient.createdAt, new Date(now.getTime() - 30 * DAY)),
        ),
        notExists(
          db
            .select({ one: sql`1` })
            .from(oauthConsent)
            .where(sql`${oauthConsent.clientId} = ${oauthClient.clientId}`),
        ),
        notExists(
          db
            .select({ one: sql`1` })
            .from(oauthRefreshToken)
            .where(sql`${oauthRefreshToken.clientId} = ${oauthClient.clientId}`),
        ),
      ),
    )
    .returning({ id: oauthClient.id });
  const yearAgo = new Date(now.getTime() - 366 * DAY).toISOString().slice(0, 10);
  await db.delete(mcpDay).where(lt(mcpDay.day, yearAgo));
  return {
    caches: caches.length,
    sessions: sessions.length,
    verifications: verifications.length,
    assistantClients: clients.length,
  };
}
