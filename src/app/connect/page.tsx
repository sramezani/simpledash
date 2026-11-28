import { CheckIcon, XIcon } from "lucide-react";
import type { Metadata, Route } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { answerConsent } from "@/app/actions/connect";
import { Container } from "@/components/shared/container";
import { Logo } from "@/components/shared/logo";
import { Notice } from "@/components/shared/notice";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { auth } from "@/lib/auth/auth";
import { requireUser } from "@/lib/auth/session";
import { getAccess } from "@/lib/billing/billing";
import { settingsRoutes } from "@/lib/settings-routes";

export const metadata: Metadata = {
  title: "Connect an AI assistant",
  robots: { index: false, follow: false },
};

/**
 * The consent page for AI assistants (docs/SPEC.md section 32): Better Auth sends the
 * signed-in person here with a signed request. One question, in plain words: may this
 * assistant read your numbers? Nothing else is asked, and nothing can be changed through it.
 */
export default function ConnectPage({ searchParams }: PageProps<"/connect">) {
  return (
    <main id="main" className="flex min-h-dvh items-center py-12">
      <Container className="flex max-w-md flex-col gap-8">
        <Link href="/" aria-label="SimpleDash home" className="self-start rounded-md">
          <Logo />
        </Link>
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
          <Consent searchParams={searchParams} />
        </Suspense>
      </Container>
    </main>
  );
}

const can = [
  "Read the numbers of all your sites: visitors, sources, pages, actions, signups and sales",
  "Read your Google search numbers, when Search Console is connected",
];
const cannot = [
  "Change anything, in SimpleDash or in Google",
  "See your Google account, your email or your settings",
];

/** The host of an address, for "You'll go back to claude.ai". */
function hostOf(url: string | undefined): string | null {
  try {
    return url ? new URL(url).host : null;
  } catch {
    return null;
  }
}

async function Consent({ searchParams }: Pick<PageProps<"/connect">, "searchParams">) {
  const user = await requireUser();
  const params = await searchParams;
  if (params.failed === "1") {
    return (
      <Notice tone="warning" title="That didn't go through">
        The request from your assistant expired or was already used. Start again from your
        assistant.
      </Notice>
    );
  }
  const query = new URLSearchParams();
  // Repeated keys (Better Auth signs a list of `ba_param`) must all come back, in order.
  for (const [key, value] of Object.entries(params)) {
    for (const v of Array.isArray(value) ? value : value === undefined ? [] : [value]) {
      query.append(key, v);
    }
  }
  const clientId = query.get("client_id");
  if (!clientId || !query.has("sig")) {
    return (
      <Notice title="Nothing to connect">
        This page opens when an AI assistant asks to read your SimpleDash numbers. Paste{" "}
        <strong>simpledash.app/mcp</strong> into your assistant to start.{" "}
        <Link
          href={settingsRoutes.assistants as Route}
          className="font-medium text-primary underline-offset-2 hover:underline"
        >
          How
        </Link>
      </Notice>
    );
  }
  const [client, access] = await Promise.all([
    auth.api
      .getOAuthClientPublic({ query: { client_id: clientId }, headers: await headers() })
      .catch(() => null),
    getAccess(user.id),
  ]);
  const name = client?.client_name?.trim() || "An AI assistant";
  const backTo = hostOf(query.get("redirect_uri") ?? undefined);
  const oauthQuery = query.toString();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-balance">
          Let {name} read your SimpleDash numbers?
        </h1>
        <p className="text-sm text-pretty text-muted-foreground">
          Signed in as <span className="font-medium text-foreground">{user.email}</span>.
          {backTo ? (
            <>
              {" "}
              After this you go back to{" "}
              <span className="font-medium text-foreground">{backTo}</span>.
            </>
          ) : null}
        </p>
      </div>

      <div className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            It can
          </p>
          <ul className="flex flex-col gap-2">
            {can.map((text) => (
              <li key={text} className="flex gap-2.5 text-sm">
                <CheckIcon className="mt-0.5 size-4 shrink-0 text-positive" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            It can&apos;t
          </p>
          <ul className="flex flex-col gap-2">
            {cannot.map((text) => (
              <li key={text} className="flex gap-2.5 text-sm">
                <XIcon
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {access.kind === "ended" ? (
        <Notice tone="warning" title="Your free trial has ended">
          The assistant can connect, but it gets no numbers until you{" "}
          <Link
            href={settingsRoutes.billing as Route}
            className="font-medium text-primary underline-offset-2 hover:underline"
          >
            subscribe
          </Link>
          .
        </Notice>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <form action={answerConsent} className="sm:flex-1">
          <input type="hidden" name="oauth_query" value={oauthQuery} />
          <input type="hidden" name="accept" value="true" />
          <Button type="submit" size="lg" className="h-11 w-full">
            Allow
          </Button>
        </form>
        <form action={answerConsent} className="sm:flex-1">
          <input type="hidden" name="oauth_query" value={oauthQuery} />
          <input type="hidden" name="accept" value="false" />
          <Button type="submit" size="lg" variant="outline" className="h-11 w-full">
            Cancel
          </Button>
        </form>
      </div>
      <p className="text-xs text-pretty text-muted-foreground">
        You can disconnect it at any time in Settings → AI assistants.
      </p>
    </div>
  );
}
