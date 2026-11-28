import type { Metadata } from "next";
import { Suspense } from "react";
import { disconnectAssistantAction } from "@/app/actions/assistants";
import {
  AssistantLinkSettings,
  ConnectedAssistantsSettings,
} from "@/components/settings/assistants-settings";
import { SettingsHeader, SettingsSkeleton } from "@/components/settings/settings-shell";
import { requireUser } from "@/lib/auth/session";
import { listConnectedAssistants } from "@/lib/mcp/connections";
import { mcpResource } from "@/lib/mcp/resource";

export const metadata: Metadata = { title: "AI assistants" };

/** Settings → AI assistants (docs/SPEC.md section 32). */
export default function AssistantsPage({ searchParams }: PageProps<"/settings/assistants">) {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <Assistants searchParams={searchParams} />
    </Suspense>
  );
}

async function Assistants({
  searchParams,
}: Pick<PageProps<"/settings/assistants">, "searchParams">) {
  const user = await requireUser();
  const [assistants, params] = await Promise.all([
    listConnectedAssistants(user.id).catch(() => []),
    searchParams,
  ]);
  return (
    <>
      <SettingsHeader
        title="AI assistants"
        description="Ask Claude, ChatGPT and other assistants about your Google Analytics and Search Console, with one link."
      />
      <AssistantLinkSettings url={mcpResource()} />
      <ConnectedAssistantsSettings
        assistants={assistants}
        disconnect={disconnectAssistantAction}
        removed={params.disconnected === "1"}
      />
    </>
  );
}
