# Billing

How the one plan, its free trial and Stripe work in the code. The plan is in `docs/SPEC.md` section 16.

Since Nov 28, 2026 there is one plan, called SimpleDash in words and `pro` in the code: $4.90 a month or $49 a year, tax included, with a 30-day free trial that needs no card and starts at sign-up. Free, the plan limits and the 30-day history limit are gone. (From Oct 14 to Nov 28, 2026 there were Free and Pro, at $9 and $90, with no trial.)

## Files

| File | What it does | Tested |
| --- | --- | --- |
| `src/config/plans.ts` | The plan: name, prices (USD), features, `TRIAL_DAYS`, `currency`, `taxIncluded`. The only place they're written | |
| `src/lib/billing/plan.ts` | `access(billing, now, staff)`: paid, trial (with days left) or ended. Also `hasAccess`, `showsPoweredBy`, `trialEnd`, `daysLeft`, `keepTrialUntil` | yes |
| `src/lib/billing/prices.ts` | Prices in words, "2 months free" and the yearly saving worked out from the prices (rounded to cents), the account in words for Settings | yes |
| `src/lib/billing/billing.ts` | Database side: the billing row with its trial for new users, `getAccess`, `isStaff`, saving a subscription state, `userIdsWithAccess` for jobs | |
| `src/lib/billing/checkout.ts` | Creates the Checkout and Customer Portal sessions; keeps the trial's free days | |
| `src/lib/billing/webhook.ts` | Turns Stripe events into a subscription state (interval from the price), newest wins | yes |
| `src/lib/billing/stripe.ts` | The Stripe client (2 retries, 20 s timeout) and the two price IDs | |
| `src/lib/billing/purchase.ts` | Our own GA4 purchase event after Checkout, also for a `no_payment_required` checkout (a trial) | |
| `src/lib/email/trial.ts`, `src/lib/jobs/trial-emails.tsx` | The trial emails and the jobs that send them | yes |
| `src/app/actions/billing.ts` | `upgrade` ("Subscribe") and `manageBilling` server actions | |
| `src/app/api/stripe/webhook/route.ts` | The webhook endpoint | |
| `src/components/dashboard/trial-ended.tsx` | "Your free month is over": the dashboard once the trial ends unpaid | |
| `src/components/shared/trial-chip.tsx` | The trial chip in the dashboard and settings top bars | |

## Access

- A new user gets a `billing` row (a Better Auth database hook) with `trial_ends_at` = sign-up + 30 days. No card, no Stripe calls.
- `access(billing, now)` decides everything, and every gate reads it:
  - **Paid** when the stored Stripe status is `active`, `trialing` or `past_due` (`PAID_STATUSES`). `trialing` is Stripe's own trial, after someone subscribes early.
  - **Trial** while `now` is before `trial_ends_at`, with whole days left.
  - **Ended** otherwise, including after a subscription ends.
  - **Staff:** addresses in `ADMIN_EMAILS` always count as paid (with no interval), and get no trial emails.
- **Paid and trial** have everything: every site, any dates, the Monday email, Google search insights, public pages, the live view, CSV and the AI assistants link.
- **Ended** pauses everything but keeps every row:
  - the dashboard shows `TrialEnded` (Subscribe, and "your sites, notes and public pages are kept")
  - the live and CSV routes, the event detail route and the Search Console actions answer 402 or refuse
  - public pages show their paused view
  - the Monday email and `warm-cache` skip the account (`userIdsWithAccess`), so no Google calls are made for it
  - the assistants' tools answer with "the free month is over, subscribe at …"
  - Settings stays open: billing, disconnect Google, delete the account
- **"Powered by SimpleDash"** shows on public pages unless the account pays (`showsPoweredBy`).
- **No site limit** (Siamak, Oct 15, 2026): the site menu opens any Google Analytics site in the account.

## During the trial

- A quiet chip in the top bar: "Free trial · 12 days left · Subscribe", linking to Settings → Plan & billing. In the last 3 days it turns amber. On phones it shortens to "12 days left".
- **Emails** (`trial-emails` job, hourly at :10):
  - "Your free month ends in 3 days" once, 3 days before `trial_ends_at` (`trial_reminder_sent_at`)
  - "Your free month is over" once, on the day (`trial_ended_sent_at`)
  - Each row is claimed before sending (its column set), so two runs can't send twice; a failed batch is released for the next run. Paying and staff accounts are skipped.
- **The one-off plan-change email** (`plan-change-email` job, `plan_change_sent_at`): for accounts made before Nov 28, 2026, "Free is ending; everything is on for you until <date>". Siamak runs it once after the deploy (`simpledash job plan-change-email`). It meets the terms' promise of 30 days' notice before Free changes.

## Subscribe

Settings → Plan & billing (`/settings/billing`) and the `TrialEnded` screen hold the same form (`SubscribeForm`): the Monthly / Yearly switch (a radio named `interval`) above the plan's compact card and "Subscribe". It posts to the `upgrade` server action, so it works without JavaScript.

1. The action checks `interval` with Zod and picks `STRIPE_PRICE_MONTHLY` or `STRIPE_PRICE_YEARLY`. The browser never sends a price ID.
2. **Someone already paying** gets the Customer Portal, where monthly and yearly can be switched.
3. Checkout: subscription mode, `client_reference_id` and `metadata.userId` (on the session and the subscription), the existing customer or the user's email, `managed_payments: { enabled: true }` (unless `STRIPE_MANAGED_PAYMENTS=false`).
4. **The free days are kept:** when 48 hours or more of the trial are left (Stripe's minimum, plus 5 minutes for the time on the Checkout page), Checkout gets `subscription_data.trial_end` = `trial_ends_at`, so the first payment waits for the trial's end. With less left, the first payment is taken at once.
5. Success → `/dashboard?upgraded=pro`: "Thank you! SimpleDash is yours." Cancel → `/settings/billing`. A Stripe error → `/settings/billing?billing=error`.

Checked on Oct 14, 2026 in test mode at the old prices: Checkout sessions with Managed Payments opened at $9.00 monthly and $90.00 yearly; `trial_end` with Managed Payments was accepted in test mode on Oct 12, 2026. **Not checked yet at the new prices** (`docs/CHECKLIST.md`).

## Webhook

`POST /api/stripe/webhook` checks the signature with `STRIPE_WEBHOOK_SECRET` first, then:

- Stores the event ID in `stripe_event` and skips repeats. If handling fails, the ID is removed again so Stripe's retry is handled.
- Handles `checkout.session.completed`, `customer.subscription.created`, `.updated`, `.deleted`, `invoice.paid` and `invoice.payment_failed`. Each one fetches or reads the subscription and stores its status, customer, plan (`pro`) and interval (from the price), period end and "cancels at period end".
- When a state is saved, the account's public pages are refreshed at once (`revalidateTag`), so a subscription or a lapse shows on them straight away.
- **Newest wins:** each state is stored with the time it was true at Stripe (`state_at`); an older event never overwrites a newer one.
- A paid subscription on a price that isn't one of the two (an old $9 or $90 price, or a Starter or Growth test price) still counts as paid, and is reported to Sentry.
- Events for a deleted account are skipped. If that subscription is still running (someone paid in a Checkout tab after deleting the account), it is cancelled and reported to Sentry, so Siamak can refund it.

## Settings → Plan & billing

Shows the account in plain words (`accessInWords`): "Free trial · 12 days left · ends on 10 Dec 2026", "Free trial ended on 28 Nov 2026", "$49 a year · renews on 11 Oct 2027", "$4.90 a month · ends on 4 Dec 2026". Then the Subscribe form (trial or ended) or "Manage billing" (the Portal). A failed payment shows a note to update the card.

## Migrations

- `drizzle/0007_pro_plan.sql` (Oct 14, 2026) set `billing.plan = 'pro'` on every paid row and dropped the old `trial_ends_at`.
- `drizzle/0009_trial_one_plan.sql` (Nov 28, 2026) adds `trial_ends_at` (now + 30 days for every existing row, and the default for new ones), `trial_reminder_sent_at`, `trial_ended_sent_at` and `plan_change_sent_at`, and drops `revenue_source` and `revenue_day`. **Siamak runs `npm run db:migrate` locally**; production migrates itself on deploy.

## Test it locally

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook   # prints a whsec_… secret for .env
```

Use the test card `4242 4242 4242 4242` with any future date and CVC. To see the ended screen, set `billing.trial_ends_at` in the past for a test account, or open `/ui-kit/dashboard?state=trial-ended`.

## Stripe setup (Siamak, live mode)

1. Apply for **Managed Payments** (Stripe Dashboard → Settings → Managed Payments).
2. **Product** "SimpleDash" with the tax code **Software as a service (SaaS) – business use** (`txcd_10103001`) and two **tax inclusive** USD prices: $4.90 monthly → `STRIPE_PRICE_MONTHLY`, $49 yearly → `STRIPE_PRICE_YEARLY`. **Done in live mode on Nov 28, 2026** (Claude, at Siamak's request): the product `prod_VUPZ7anUGSkT8Z` is renamed "SimpleDash" with a new description, and has `price_1UgqwDPihbgQyRB5anoYwboS` ($4.90 monthly) and `price_1UgqwuPihbgQyRB5Xape7NOL` ($49 yearly), both tax inclusive, in `deploy/secrets/app.env`. The old $9 and $90 live prices are still active (no subscriptions): archive them once the new code is live. The test-mode product from Oct 14, 2026 (`prod_VRKUUhARi1JbiX`) has only the old prices; add $4.90 and $49 there for local testing.
3. **Webhook endpoint:** `https://simpledash.app/api/stripe/webhook` with the six events above. Its signing secret goes in `STRIPE_WEBHOOK_SECRET`.
4. **Customer Portal** (Settings → Billing → Customer portal): turn on invoices, updating the payment method and cancelling (at the end of the period), and **"Customers can switch plans"** with the two new prices, with prorations on. Add the privacy and terms links.
