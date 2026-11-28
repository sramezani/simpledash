import Link from "next/link";
import { Container } from "@/components/shared/container";
import { SubscribeForm } from "./upgrade-form";
import { TopBar } from "./top-bar";

/**
 * The dashboard once the free trial ended unpaid (docs/SPEC.md section 16): one screen to
 * subscribe. Nothing is deleted, and no Google calls are made until the account pays.
 */
export function TrialEnded({
  endedOn,
  subscribe,
  basePath,
}: {
  /** "28 Nov 2026". */
  endedOn: string;
  subscribe: (formData: FormData) => Promise<void>;
  basePath?: "/dashboard" | "/ui-kit/dashboard";
}) {
  return (
    <>
      <TopBar basePath={basePath} />
      <main id="main" className="pb-16">
        <Container className="flex max-w-xl flex-col gap-6 pt-10 sm:pt-16">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-balance">
              Your free month is over
            </h1>
            <p className="text-pretty text-muted-foreground">
              Your trial ended on {endedOn}. Subscribe to see your numbers again. Your sites, notes,
              settings and public pages are all kept, and come back the moment you subscribe.
            </p>
          </div>
          <SubscribeForm action={subscribe} />
          <p className="text-xs text-pretty text-muted-foreground">
            Prices include tax. Payments are handled by Stripe; cancel any time. Not for you? You
            can{" "}
            <Link
              href="/settings#delete"
              className="font-medium text-primary underline-offset-2 hover:underline"
            >
              delete your account
            </Link>{" "}
            in Settings.
          </p>
        </Container>
      </main>
    </>
  );
}
