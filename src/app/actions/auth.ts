"use server";

import type { Route } from "next";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/auth";
import { linkGoogleScope } from "@/lib/auth/link-scope";
import { ANALYTICS_SCOPE } from "@/lib/auth/scopes";
import { requireUser } from "@/lib/auth/session";
import { SIGNED_IN_HINT } from "@/lib/auth/signed-in-hint";

/**
 * Starts Google sign-in: one consent screen for sign-in and read-only Analytics.
 * Also used by "Reconnect Google". Works without JavaScript (a form post).
 *
 * When an AI assistant sent the visitor here to connect (docs/SPEC.md section 32), the form
 * carries its signed request (`oauth_query`); Better Auth checks the signature and, after
 * Google, carries on to the consent page instead of the dashboard.
 */
export async function signInWithGoogle(formData?: FormData) {
  const oauthQuery = formData?.get("oauth_query");
  let url: string | undefined;
  try {
    ({ url } = await auth.api.signInSocial({
      body: {
        provider: "google",
        // The marker tells SimpleDash's own analytics a new account from a returning one.
        callbackURL: "/dashboard?auth=login",
        newUserCallbackURL: "/dashboard?auth=signup",
        errorCallbackURL: "/signin",
        ...(typeof oauthQuery === "string" && oauthQuery ? { oauth_query: oauthQuery } : {}),
      },
      headers: await headers(),
    }));
  } catch {
    // An assistant's request that's expired or altered: start over from the assistant.
    redirect("/signin?error=start");
  }
  if (!url) redirect("/signin?error=start");
  redirect(url as Route);
}

/**
 * "Allow access": the Analytics box was unticked on Google's consent screen. The link
 * flow updates the stored scope (a plain sign-in wouldn't), so this state can't loop.
 */
export async function allowAnalyticsAccess() {
  await requireUser();
  await linkGoogleScope(ANALYTICS_SCOPE, "/dashboard", "/dashboard");
}

export async function signOut() {
  await auth.api.signOut({ headers: await headers() });
  (await cookies()).delete(SIGNED_IN_HINT);
  redirect("/");
}
