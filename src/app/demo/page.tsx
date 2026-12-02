import { ArrowRightIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { SampleChanges, SampleSales, SampleSearch } from "@/components/dashboard/sample-cards";
import { DashboardSkeleton } from "@/components/dashboard/states";
import { LiveButton } from "@/components/globe/live-button";
import { Container } from "@/components/shared/container";
import { SiteChip } from "@/components/shared/site-chip";
import { Badge } from "@/components/ui/badge";
import { demo } from "@/config/demo";
import { TRIAL_DAYS } from "@/config/plans";
import { brand } from "@/config/theme";
import { comparisonGap, parseRange, rangeWindow } from "@/lib/ga4/ranges";
import { REPORTS } from "@/lib/ga4/reports";
import { sampleEventDetails, sampleNotes } from "@/lib/ga4/sample/details";
import {
  sampleLive,
  sampleReports,
  SAMPLE_DOMAIN,
  SAMPLE_SALE_EVENT,
  SAMPLE_SIGNUP_EVENT,
} from "@/lib/ga4/sample/sample";

export const metadata: Metadata = {
  title: { absolute: `Live demo · ${brand.name}` },
  description: `The whole ${brand.name} dashboard on sample data: visitors, sources, what changed, actions, what brings customers and Google search, on one page.`,
  alternates: { canonical: "/demo" },
  // Sample numbers: nothing here for search results.
  robots: { index: false, follow: true },
};

/**
 * The live demo (docs/SPEC.md section 17): the whole dashboard on sample data, shown in a
 * browser frame on the landing page (`?embed=1`) and on its own here.
 */
export default function DemoPage(props: PageProps<"/demo">) {
  return (
    <Suspense fallback={<DashboardSkeleton header={false} />}>
      <Content {...props} />
    </Suspense>
  );
}

async function Content({ searchParams }: PageProps<"/demo">) {
  await connection(); // the sample's dates depend on the current time
  const params = await searchParams;
  const range = parseRange(params.range, demo.defaultRange);
  const embedded = params.embed === "1";
  const window = rangeWindow(range, "UTC");
  return (
    <>
      {/* In the landing page's frame, guides and help pages open in a new tab. */}
      {embedded ? <base target="_blank" /> : <DemoBanner />}
      <DashboardView
        demo
        basePath="/demo"
        query={embedded ? { embed: "1" } : undefined}
        defaultRange={demo.defaultRange}
        range={range}
        window={window}
        reports={sampleReports(window, REPORTS)}
        comparisonGap={comparisonGap(window, null)}
        site={
          <SiteChip domain={null} label={SAMPLE_DOMAIN}>
            <Badge variant="secondary">Sample data</Badge>
          </SiteChip>
        }
        siteName={SAMPLE_DOMAIN}
        signupEvent={SAMPLE_SIGNUP_EVENT}
        saleEvent={SAMPLE_SALE_EVENT}
        eventDetail={{ sample: sampleEventDetails(window) }}
        notes={sampleNotes(window)}
        live={
          <LiveButton
            endpoint={null}
            sample={sampleLive}
            siteName={SAMPLE_DOMAIN}
            signupEvent={SAMPLE_SIGNUP_EVENT}
          />
        }
        changes={<SampleChanges range={range} window={window} />}
        sales={<SampleSales window={window} settingsHref="/signin" />}
        search={<SampleSearch window={window} settingsHref={null} />}
      />
    </>
  );
}

/** On its own, the demo says what it is and how to get one. */
function DemoBanner() {
  return (
    <div className="border-b bg-card">
      <Container className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5 text-sm">
        <p className="text-muted-foreground">
          <span className="font-medium text-foreground">Live demo.</span> The whole {brand.name}{" "}
          dashboard, on sample data.
        </p>
        <Link
          href="/signin"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90 pointer-coarse:h-11"
        >
          Get yours, {TRIAL_DAYS} days free
          <ArrowRightIcon className="size-4" aria-hidden="true" />
        </Link>
      </Container>
    </div>
  );
}
