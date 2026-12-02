import { ArrowRightIcon, LinkIcon, LockIcon, SparklesIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { Container } from "@/components/shared/container";
import { RollingAssistant } from "./rolling-assistant";

const steps = [
  { title: "Copy your link", body: "simpledash.app/mcp, from Settings → AI assistants." },
  {
    title: "Paste it into your assistant",
    body: "Claude, ChatGPT, Gemini, Perplexity, Cursor, Claude Code or Codex: add it as a custom connector.",
  },
  {
    title: "Sign in once, then ask",
    body: "Allow read-only access, and ask about any of your sites in plain words.",
  },
];

/** Questions for both Google Analytics and Search Console, and the tools that answer them. */
const questions: { text: string; tools?: string[] }[] = [
  { text: "How did my sites do last week?", tools: ["get_overview", "what_changed"] },
  { text: "Which sources brought signups this month?" },
  { text: "Which pages rank on Google but bring no signups?", tools: ["page_report"] },
  { text: "Is my pricing page in Google?" },
];

/**
 * "Ask Claude about your Google Analytics and Search Console", with the assistant's name
 * rolling (docs/SPEC.md sections 17 and 32): SimpleDash as a connector for AI assistants. The drawing is plain HTML with no numbers in it, like the
 * other drawings on the page: it shows the shape of a chat, never made-up results.
 */
export function AskAssistant() {
  return (
    <section
      id="ai-assistants"
      aria-labelledby="ai-title"
      className="scroll-mt-4 border-t py-20 sm:py-28"
    >
      <Container className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
        <div className="flex flex-col gap-6">
          <p className="inline-flex items-center gap-1.5 self-start rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <SparklesIcon className="size-3.5 text-primary" aria-hidden="true" />
            Works in Claude, ChatGPT, Gemini and more
          </p>
          <h2
            id="ai-title"
            className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl"
          >
            {/* The name has the line to itself, so a longer one moves nothing. */}
            <span className="-mb-[0.1em] flex gap-[0.25em] leading-[1.2]">
              Ask <RollingAssistant />
            </span>{" "}
            about your Google Analytics and Search Console. One link.
          </h2>
          <p className="text-lg text-pretty text-muted-foreground">
            Paste one link into your AI assistant and ask about your visitors, sources and signups,
            and the searches, clicks and positions you get in Google, for every site, in the chat
            you already use. No setup guide, no Google Cloud project, and it can&apos;t change
            anything.
          </p>
          <ol className="flex flex-col gap-4">
            {steps.map((step, i) => (
              <li key={step.title} className="flex gap-3.5">
                <span
                  aria-hidden="true"
                  className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary tabular-nums"
                >
                  {i + 1}
                </span>
                <div className="flex flex-col gap-0.5">
                  <h3 className="text-sm font-semibold">{step.title}</h3>
                  <p className="text-sm text-pretty text-muted-foreground">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link
            href={"/docs/ai-assistants" as Route}
            className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-primary underline-offset-2 hover:underline"
          >
            How to connect your assistant
            <ArrowRightIcon className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <ChatDrawing />
      </Container>
    </section>
  );
}

/** The shape of a chat: questions, SimpleDash's tools at work, and an answer's lines. */
function ChatDrawing() {
  return (
    <div
      aria-hidden="true"
      className="relative flex flex-col gap-3 overflow-hidden rounded-3xl border bg-card p-5 shadow-sm sm:p-6"
    >
      <div className="flex items-center gap-2 border-b pb-3 text-xs text-muted-foreground">
        <LinkIcon className="size-3.5" />
        <span className="font-mono">simpledash.app/mcp</span>
        <span className="ml-auto inline-flex items-center gap-1">
          <LockIcon className="size-3" />
          Read-only
        </span>
      </div>
      {questions.map((q) => (
        <div key={q.text} className="flex flex-col gap-2">
          <p className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-sm text-primary-foreground">
            {q.text}
          </p>
          {q.tools ? (
            <div className="flex max-w-[90%] flex-col gap-2 self-start rounded-2xl rounded-bl-md bg-muted px-3.5 py-3">
              <div className="flex flex-wrap gap-1.5">
                {q.tools.map((tool) => (
                  <span
                    key={tool}
                    className="inline-flex items-center gap-1 rounded-full border bg-card px-2 py-0.5 font-mono text-xs leading-4 text-muted-foreground"
                  >
                    <SparklesIcon className="size-3 text-primary" />
                    {tool}
                  </span>
                ))}
              </div>
              <span className="h-2 w-56 max-w-full rounded-full bg-foreground/15" />
              <span className="h-2 w-44 max-w-full rounded-full bg-foreground/15" />
              <span className="h-2 w-52 max-w-full rounded-full bg-foreground/10" />
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
