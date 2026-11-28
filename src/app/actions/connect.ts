"use server";

import type { Route } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/auth";
import { requireUser } from "@/lib/auth/session";

/**
 * "Allow" or "Cancel" on the consent page (docs/SPEC.md section 32). Better Auth checks the
 * signed request and the session, then sends the browser back to the assistant: with a
 * code when allowed, with `access_denied` when cancelled.
 */
export async function answerConsent(formData: FormData) {
  await requireUser();
  const oauthQuery = formData.get("oauth_query");
  const accept = formData.get("accept") === "true";
  if (typeof oauthQuery !== "string" || !oauthQuery) redirect("/connect?failed=1" as Route);
  let url: string | null = null;
  try {
    const result = await auth.api.oauth2Consent({
      body: { accept, oauth_query: oauthQuery },
      headers: await headers(),
    });
    url = result.url;
  } catch {
    url = null;
  }
  if (!url) redirect("/connect?failed=1" as Route);
  redirect(url as Route);
}
