import { CopyButton } from "@/components/shared/copy-button";
import { ViewToggle } from "@/components/shared/view-toggle";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { SettingsSection } from "./settings-shell";

/**
 * Settings → AI assistants (docs/SPEC.md section 32): the one link, how to add it in each
 * app (from each app's own docs, Nov 28, 2026), example questions, and the assistants that
 * are connected, each with Disconnect.
 */

type Action = (formData: FormData) => Promise<void>;

const code =
  "block overflow-x-auto rounded-lg border bg-muted px-3 py-2 font-mono text-xs whitespace-pre";

function Steps({ items }: { items: React.ReactNode[] }) {
  return (
    <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm text-pretty">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ol>
  );
}

export function AssistantLinkSettings({ url }: { url: string }) {
  const apps = [
    {
      value: "claude",
      label: "Claude",
      content: (
        <Steps
          items={[
            <>
              In Claude, go to <strong>Customize → Connectors</strong>, choose{" "}
              <strong>+ Add</strong>, then <strong>Add custom connector</strong>.
            </>,
            <>
              Name it SimpleDash, paste the link, then <strong>Continue</strong> and{" "}
              <strong>Add</strong>.
            </>,
            <>
              Sign in with Google and choose <strong>Allow</strong> when SimpleDash asks.
            </>,
            <>Claude&apos;s free plan allows one custom connector.</>,
          ]}
        />
      ),
    },
    {
      value: "chatgpt",
      label: "ChatGPT",
      content: (
        <Steps
          items={[
            <>
              On chatgpt.com, open <strong>Plugins</strong>, choose <strong>Add</strong>, then{" "}
              <strong>Add custom MCP server</strong>.
            </>,
            <>
              Name it SimpleDash, paste the link under <strong>Connection</strong>, choose{" "}
              <strong>OAuth</strong> and tick the box.
            </>,
            <>
              Choose <strong>Create as a plugin</strong>, install it, sign in, then mention
              @SimpleDash in a chat.
            </>,
            <>ChatGPT allows custom servers on Business, Enterprise, Edu and Pro, on the web.</>,
          ]}
        />
      ),
    },
    {
      value: "gemini",
      label: "Gemini",
      content: (
        <Steps
          items={[
            <>
              On gemini.google.com, open <strong>Customise</strong>, then{" "}
              <strong>Connectors → + Custom</strong>.
            </>,
            <>
              Paste the link as the <strong>MCP server URL</strong>, choose <strong>Next</strong>,
              sign in with Google and choose <strong>Allow</strong>.
            </>,
            <>
              Type <strong>@</strong> in a chat to pick SimpleDash. Google limits custom connectors
              to personal accounts, 18 and over (its help page also says the US).
            </>,
            <>
              In Gemini CLI:{" "}
              <code className="font-mono">gemini mcp add --transport http simpledash {url}</code>,
              then <code className="font-mono">/mcp auth simpledash</code>.
            </>,
          ]}
        />
      ),
    },
    {
      value: "perplexity",
      label: "Perplexity",
      content: (
        <Steps
          items={[
            <>
              Open <strong>Plugins</strong>, choose <strong>Add custom → Add MCP connector</strong>,
              then <strong>Remote</strong>.
            </>,
            <>
              Name it SimpleDash, paste the link as the <strong>MCP server URL</strong>, and under{" "}
              <strong>Advanced</strong> choose <strong>OAuth</strong>.
            </>,
            <>
              Tick the box, choose <strong>Add</strong>, then select the SimpleDash card to sign in.
            </>,
          ]}
        />
      ),
    },
    {
      value: "claude-code",
      label: "Claude Code",
      content: (
        <div className="flex flex-col gap-2 text-sm">
          <code className={code}>claude mcp add --transport http simpledash {url}</code>
          <p className="text-pretty text-muted-foreground">
            Then run <code className="font-mono">/mcp</code> in Claude Code to sign in.
          </p>
        </div>
      ),
    },
    {
      value: "codex",
      label: "Codex",
      content: (
        <div className="flex flex-col gap-2 text-sm">
          <code className={code}>
            codex mcp add simpledash --url {url}
            {"\n"}codex mcp login simpledash
          </code>
        </div>
      ),
    },
    {
      value: "cursor",
      label: "Cursor",
      content: (
        <div className="flex flex-col gap-2 text-sm">
          <p className="text-pretty text-muted-foreground">
            Add it to <code className="font-mono">~/.cursor/mcp.json</code>, then sign in when
            Cursor asks:
          </p>
          <code className={code}>
            {JSON.stringify({ mcpServers: { simpledash: { url } } }, null, 2)}
          </code>
        </div>
      ),
    },
  ];
  return (
    <>
      <SettingsSection
        id="link"
        title="Your link"
        description="Paste it into an AI assistant to ask about your numbers in a chat. It reads every site in this account and can't change anything."
      >
        <div className="flex flex-wrap items-center gap-2">
          <code className="min-w-0 flex-1 truncate rounded-lg border bg-muted px-3 py-2 font-mono text-sm">
            {url}
          </code>
          <CopyButton text={url} />
        </div>
      </SettingsSection>
      <SettingsSection id="how" title="Add it to your assistant">
        <ViewToggle name="assistant-app" label="Pick your assistant" views={apps} />
      </SettingsSection>
      <SettingsSection id="ask" title="Then ask, for example">
        <ul className="flex flex-col gap-1.5 text-sm text-pretty">
          {[
            "How did my sites do last week?",
            "Which sources brought signups in the last 30 days?",
            "What changed on yoursite.com since last month?",
            "Which Google searches are close to page 1?",
            "Which pages rank on Google but bring no signups?",
            "Visitors from Germany on mobile by landing page, this month vs last?",
            "Are my most visited pages in Google?",
          ].map((q) => (
            <li key={q} className="rounded-lg bg-muted px-3 py-2">
              &ldquo;{q}&rdquo;
            </li>
          ))}
        </ul>
        <p className="text-xs text-pretty text-muted-foreground">
          The assistant reads your Google Analytics and Search Console through SimpleDash and can
          build its own reports, in plain words. It&apos;s told to say what changed and never guess
          why.
        </p>
      </SettingsSection>
    </>
  );
}

export function ConnectedAssistantsSettings({
  assistants,
  disconnect,
  removed,
}: {
  assistants: { id: string; name: string; host: string | null; connectedAt: Date }[];
  disconnect: Action;
  /** `?disconnected=1`: one was just removed. */
  removed: boolean;
}) {
  return (
    <SettingsSection id="connected" title="Connected assistants">
      {removed ? (
        <p role="status" className="text-sm text-muted-foreground">
          Disconnected. It can&apos;t read your numbers any more.
        </p>
      ) : null}
      {assistants.length === 0 ? (
        <p className="text-sm text-muted-foreground">None yet.</p>
      ) : (
        <ul className="flex flex-col divide-y rounded-xl border">
          {assistants.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium">{a.name}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {a.host ? `${a.host} · ` : ""}connected on {formatDate(a.connectedAt)}
                </span>
              </div>
              <form action={disconnect}>
                <input type="hidden" name="id" value={a.id} />
                <Button type="submit" variant="outline" className="h-9 pointer-coarse:h-11">
                  Disconnect
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </SettingsSection>
  );
}
