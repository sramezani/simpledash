import type { Metadata } from "next";
import { Suspense } from "react";
import { manageBilling, upgrade } from "@/app/actions/billing";
import { BillingSettings } from "@/components/settings/settings-sections";
import { SettingsHeader, SettingsSkeleton } from "@/components/settings/settings-shell";
import { plan as thePlan } from "@/config/plans";
import { requireUser } from "@/lib/auth/session";
import { getAccess } from "@/lib/billing/billing";

export const metadata: Metadata = { title: "Plan & billing" };

/** Settings → Plan & billing (docs/SPEC.md section 16). */
export default function BillingPage({ searchParams }: PageProps<"/settings/billing">) {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <Billing searchParams={searchParams} />
    </Suspense>
  );
}

async function Billing({ searchParams }: Pick<PageProps<"/settings/billing">, "searchParams">) {
  const user = await requireUser();
  const [access, params] = await Promise.all([getAccess(user.id), searchParams]);
  return (
    <>
      <SettingsHeader
        title="Plan & billing"
        description={
          access.kind === "paid"
            ? `You're subscribed to ${thePlan.name}. Payments are handled by Stripe.`
            : access.kind === "trial"
              ? `You're on the free trial: everything ${thePlan.name} does, for all your sites, with no card.`
              : `Your free trial ended. Subscribe to see your numbers again; nothing was deleted.`
        }
      />
      <BillingSettings
        access={access}
        error={params.billing === "error"}
        upgrade={upgrade}
        manageBilling={manageBilling}
      />
    </>
  );
}
