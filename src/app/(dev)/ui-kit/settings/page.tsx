import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GoalPicker } from "@/components/cards/goal-picker";
import {
  AssistantLinkSettings,
  ConnectedAssistantsSettings,
} from "@/components/settings/assistants-settings";
import { pickerEvents } from "@/lib/ga4/event-rows";
import { rangeWindow } from "@/lib/ga4/ranges";
import { sampleReports } from "@/lib/ga4/sample/sample";
import { SearchConsoleSettings } from "@/components/settings/search-console-settings";
import { SettingsNav } from "@/components/settings/settings-nav";
import {
  BillingSettings,
  DeleteAccountSettings,
  EmailSettings,
  GoogleSettings,
  ProfileSettings,
  AppearanceSettings,
  PublicPageSettings,
  RemoveSiteSettings,
} from "@/components/settings/settings-sections";
import {
  SettingsHeader,
  SettingsSection,
  SettingsShell,
  SettingsSkeleton,
} from "@/components/settings/settings-shell";
import { SiteIcon } from "@/components/shared/site-icon";
import { defaultPublicCardIds } from "@/config/cards";
import type { Access } from "@/lib/billing/plan";
import { uiKitEnabled } from "@/lib/env";
import { settingsNavGroups } from "@/lib/settings-nav";

export const metadata: Metadata = {
  title: "Settings preview",
  robots: { index: false, follow: false },
};

const STATES = [
  "trial",
  "trial-ending",
  "ended",
  "pro",
  "pro-yearly",
  "cancelling",
  "past-due",
  "errors",
  "public-on",
  "trial-sites",
  "search-off",
  "search-pick",
] as const;

/** The preview's buttons do nothing. */
async function noop() {
  "use server";
}

async function noopSave() {
  "use server";
  return { saved: true };
}

async function noopPick() {
  "use server";
  return { saved: true };
}

/** The sample site's last 30 days of events, for the pickers. */
function previewEvents() {
  return pickerEvents(
    sampleReports(rangeWindow("30d", "Europe/Amsterdam"), ["actions"]).actions.data,
  );
}

async function noopBrand() {
  "use server";
  return { saved: true };
}

const PROPERTIES = [
  { siteUrl: "sc-domain:yoursite.com", label: "Domain yoursite.com" },
  { siteUrl: "https://blog.yoursite.com/", label: "https://blog.yoursite.com/" },
];

/** Dev only: every settings page in each state, without signing in. */
export default function SettingsPreviewPage({ searchParams }: PageProps<"/ui-kit/settings">) {
  if (!uiKitEnabled) notFound();
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <Preview searchParams={searchParams} />
    </Suspense>
  );
}

/** The account's access for each preview state, relative to now ("pro": subscribed). */
function previewPlans() {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const pro = (over: Partial<Extract<Access, { kind: "paid" }>> = {}): Access => ({
    kind: "paid",
    interval: "month",
    renewsAt: new Date(now + 20 * day),
    cancelAtPeriodEnd: false,
    pastDue: false,
    ...over,
  });
  const trial: Access = { kind: "trial", endsAt: new Date(now + 12 * day), daysLeft: 12 };
  return {
    trial,
    "trial-ending": { kind: "trial", endsAt: new Date(now + 2 * day), daysLeft: 2 },
    ended: { kind: "ended", endedAt: new Date(now - 3 * day) },
    pro: pro(),
    "pro-yearly": pro({ interval: "year", renewsAt: new Date(now + 300 * day) }),
    cancelling: pro({ cancelAtPeriodEnd: true }),
    "past-due": pro({ renewsAt: new Date(now + 3 * day), pastDue: true }),
    errors: trial,
    "public-on": trial,
    "trial-sites": trial,
    "search-off": pro(),
    "search-pick": pro({ interval: "year", renewsAt: new Date(now + 200 * day) }),
  } satisfies Record<(typeof STATES)[number], Access>;
}

const PAGES = ["account", "billing", "email", "assistants", "site"] as const;
type PreviewPage = (typeof PAGES)[number];

// Two share an address (a blog with its own property): the smaller line tells them apart.
const PREVIEW_SITES = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    label: "Your site",
    domain: null,
    detail: "yoursite.com · ID 101",
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    label: "Your blog",
    domain: null,
    detail: "yoursite.com · ID 102",
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    label: "Docs",
    domain: null,
    detail: "docs.yoursite.com · ID 103",
  },
];

async function Preview({ searchParams }: Pick<PageProps<"/ui-kit/settings">, "searchParams">) {
  await connection(); // renewal dates depend on the current time
  const params = await searchParams;
  const state = STATES.find((s) => s === params.state) ?? "trial";
  // A site ID (the site menu's gear) opens that site's page.
  const siteParam = typeof params.site === "string" ? params.site : null;
  const page: PreviewPage = siteParam
    ? "site"
    : (PAGES.find((p) => p === params.page) ?? "account");
  const plan = previewPlans()[state];
  // Sites have no limit: "trial-sites" is a trial with three of them.
  const several = state === "pro" || state === "trial-sites";
  const sites = PREVIEW_SITES.slice(0, several ? 3 : 1);
  const site = sites.find((s) => s.id === siteParam) ?? sites[0]!;

  const href = (to: PreviewPage, siteId?: string) => {
    const query = new URLSearchParams({ state });
    if (to !== "account") query.set("page", to);
    if (siteId) query.set("site", siteId);
    return `/ui-kit/settings?${query}`;
  };
  const groups = settingsNavGroups(sites, {
    account: href("account"),
    billing: href("billing"),
    email: href("email"),
    assistants: href("assistants"),
    site: (id) => href("site", id),
  });
  const activeHref = page === "site" ? href("site", site.id) : href(page);

  return (
    <>
      <nav
        aria-label="Preview states"
        className="flex flex-wrap gap-1 border-b bg-muted px-4 py-2 text-xs"
      >
        {STATES.map((s) => (
          <Link
            key={s}
            href={{ pathname: "/ui-kit/settings", query: { state: s, page } }}
            aria-current={s === state ? "page" : undefined}
            className="rounded-md px-2 py-1 aria-[current=page]:bg-card aria-[current=page]:font-medium"
          >
            {s}
          </Link>
        ))}
      </nav>
      <SettingsShell
        dashboardHref="/ui-kit/dashboard"
        nav={<SettingsNav groups={groups} activeHref={activeHref} />}
      >
        {page === "account" ? (
          <>
            <SettingsHeader
              title="Profile"
              description="Your account, and SimpleDash's access to Google."
            />
            <ProfileSettings
              user={{ name: "Alex Example", email: "alex@yoursite.com" }}
              signOut={noop}
            />
            <AppearanceSettings />
            <GoogleSettings siteCount={sites.length} disconnect={noop} />
            <DeleteAccountSettings problem={state === "errors" ? "error" : null} action={noop} />
          </>
        ) : page === "billing" ? (
          <>
            <SettingsHeader
              title="Plan & billing"
              description="The free trial, your subscription, and Stripe."
            />
            <BillingSettings
              access={plan}
              error={state === "errors"}
              upgrade={noop}
              manageBilling={noop}
            />
          </>
        ) : page === "assistants" ? (
          <>
            <SettingsHeader
              title="AI assistants"
              description="Ask Claude, ChatGPT and other assistants about your Google Analytics and Search Console, with one link."
            />
            <AssistantLinkSettings url="https://simpledash.app/mcp" />
            <ConnectedAssistantsSettings
              assistants={
                state === "pro"
                  ? [
                      {
                        id: "c1",
                        name: "Claude",
                        host: "claude.ai",
                        connectedAt: new Date("2026-11-20T10:00:00Z"),
                      },
                    ]
                  : []
              }
              disconnect={noop}
              removed={false}
            />
          </>
        ) : page === "email" ? (
          <>
            <SettingsHeader
              title="Monday email"
              description="Last week's numbers in your inbox, every Monday afternoon in your site's time zone."
            />
            <EmailSettings
              access={plan}
              on
              email="alex@yoursite.com"
              siteCount={sites.length}
              action={noop}
              billingHref={href("billing")}
            />
          </>
        ) : (
          <>
            <SettingsHeader
              icon={<SiteIcon domain={site.domain} />}
              title={site.label}
              description="These settings are for this site only."
            />
            <PublicPageSettings
              label={site.label}
              formKey={site.id}
              base="http://localhost:3000/p/"
              values={{
                slug: "yoursite-com",
                enabled: state === "public-on",
                indexable: true,
                cards: [...defaultPublicCardIds],
              }}
              hasSignupEvent={state !== "trial"}
              action={noopSave}
            />
            <>
              <SettingsSection id="search" title="Google Search Console">
                <SearchConsoleSettings
                  label={site.label}
                  granted={state !== "search-off"}
                  property={state === "pro" ? PROPERTIES[0]! : null}
                  properties={state === "search-off" ? null : PROPERTIES}
                  brand={{
                    fromDomain: ["yoursite"],
                    extra: state === "pro" ? ["your site"] : [],
                  }}
                  result={state === "search-pick" ? "no_match" : null}
                  actions={{
                    connect: noop,
                    choose: noop,
                    disconnect: noop,
                    saveBrand: noopBrand,
                  }}
                />
              </SettingsSection>
              <SettingsSection
                id="signups"
                title="What counts as a signup?"
                description="The Signups number, the Monday email and What brings customers count this event."
              >
                <GoalPicker
                  kind="signup"
                  layout="section"
                  events={previewEvents()}
                  current={{ event: state === "pro" ? "sign_up" : null }}
                  action={noopPick}
                />
              </SettingsSection>
              <SettingsSection
                id="sales"
                title="What counts as a sale?"
                description="The Sales number and What brings customers count this: an event, or views of the page people see after paying."
              >
                <GoalPicker
                  kind="sale"
                  layout="section"
                  events={previewEvents()}
                  current={{ event: state === "pro" ? "purchase" : null, page: null }}
                  action={noopPick}
                />
              </SettingsSection>
            </>
            {sites.length > 1 ? (
              <RemoveSiteSettings label={site.label} siteId={site.id} action={noop} />
            ) : null}
          </>
        )}
      </SettingsShell>
    </>
  );
}
