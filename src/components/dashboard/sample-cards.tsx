import { SalesCard } from "@/components/cards/sales-card";
import { WhatChangedCard } from "@/components/cards/what-changed-card";
import { SearchActionPanel } from "@/components/search/search-action";
import { SearchCard } from "@/components/search/search-card";
import { metricChanges } from "@/lib/changes/breakdown";
import { formatDayRange } from "@/lib/format";
import { previousPeriodWords, type RangeType, type RangeWindow } from "@/lib/ga4/ranges";
import {
  sampleReports,
  SAMPLE_DOMAIN,
  SAMPLE_SALE_EVENT,
  SAMPLE_SIGNUP_EVENT,
} from "@/lib/ga4/sample/sample";
import { sampleSearchCard, sampleWeeklyPick } from "@/lib/search-console/sample";

/*
 * The cards that load on their own on the real dashboard, on the sample site's data. Shared
 * by the live demo (/demo) and the dev preview (/ui-kit/dashboard).
 */

const exportInfo = (window: RangeWindow) => ({ site: SAMPLE_DOMAIN, ...window.current });

/** What changed and where, with the Google searches behind it. */
export function SampleChanges({
  range,
  window,
  signupEvent = SAMPLE_SIGNUP_EVENT,
  search = true,
  missing = null,
}: {
  range: RangeType;
  window: RangeWindow;
  signupEvent?: string | null;
  /** Whether Search Console is connected. */
  search?: boolean;
  /** Why the numbers can't be compared. */
  missing?: string | null;
}) {
  const reports = sampleReports(window, [
    "totals",
    "sources",
    "actions",
    "change_paths",
    "change_goals",
  ]);
  const searchData = search ? sampleSearchCard(window.current, { signupEvent }) : null;
  return (
    <WhatChangedCard
      metrics={metricChanges(
        {
          totals: reports.totals.data,
          sources: reports.sources.data,
          actions: reports.actions.data,
          paths: reports.change_paths.data,
          goals: reports.change_goals.data,
          salePageCells: null,
        },
        {
          signupEvent,
          saleEvent: SAMPLE_SALE_EVENT,
          salePage: null,
          goals: true,
          search: searchData?.insights.changed ?? null,
        },
      )}
      versus={`vs ${previousPeriodWords(range)}`}
      missing={missing}
      exportInfo={exportInfo(window)}
      searchDays={
        searchData
          ? formatDayRange(
              searchData.insightsWindow.current.start,
              searchData.insightsWindow.current.end,
            )
          : null
      }
    />
  );
}

/** What brings customers: signups, sales and GA4's purchase revenue. */
export function SampleSales({
  window,
  settingsHref,
}: {
  window: RangeWindow;
  settingsHref: string;
}) {
  const reports = sampleReports(window, [
    "sources",
    "landing",
    "goals_sources",
    "goals_landing",
    "purchase_sources",
    "purchase_landing",
    "first_goals",
    "first_purchase",
    "goal_paths",
    "goal_days",
  ]);
  return (
    <SalesCard
      data={{
        sources: reports.sources.data,
        landing: reports.landing.data,
        goalsSources: reports.goals_sources.data,
        goalsLanding: reports.goals_landing.data,
        pageSources: null,
        pageLanding: null,
        purchaseSources: reports.purchase_sources.data,
        purchaseLanding: reports.purchase_landing.data,
        firstGoals: reports.first_goals.data,
        firstPages: null,
        firstPurchase: reports.first_purchase.data,
        goalPaths: reports.goal_paths.data,
        pagePaths: null,
        goalDays: reports.goal_days.data,
        pageDays: null,
      }}
      signupEvent={SAMPLE_SIGNUP_EVENT}
      saleEvent={SAMPLE_SALE_EVENT}
      salePage={null}
      currency="USD"
      exportInfo={exportInfo(window)}
      settingsHref={settingsHref}
    />
  );
}

/** The Google search card, with this week's one thing at its top. */
export function SampleSearch({
  window,
  signupEvent = SAMPLE_SIGNUP_EVENT,
  settingsHref,
  markDone,
  done = false,
}: {
  window: RangeWindow;
  signupEvent?: string | null;
  /** Null leaves out the links to settings (the demo has none). */
  settingsHref: string | null;
  /** Without it there is no "Mark as done" (the demo saves nothing). */
  markDone?: React.ComponentProps<typeof SearchActionPanel>["markDone"];
  done?: boolean;
}) {
  return (
    <SearchCard
      data={sampleSearchCard(window.current, { signupEvent })}
      action={
        <SearchActionPanel
          pick={sampleWeeklyPick(window.current, { signupEvent, done })}
          markDone={markDone}
          signupEvent={signupEvent}
        />
      }
      siteName={SAMPLE_DOMAIN}
      signupEvent={signupEvent}
      settingsHref={settingsHref}
    />
  );
}
