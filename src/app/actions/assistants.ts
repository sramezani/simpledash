"use server";

import type { Route } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { disconnectAssistant } from "@/lib/mcp/connections";
import { settingsRoutes } from "@/lib/settings-routes";

/** Settings → AI assistants → "Disconnect": the consent and its tokens go at once. */
export async function disconnectAssistantAction(formData: FormData) {
  const user = await requireUser();
  const id = formData.get("id");
  if (typeof id === "string" && id) await disconnectAssistant(user.id, id);
  redirect(`${settingsRoutes.assistants}?disconnected=1` as Route);
}
