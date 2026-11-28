import { render } from "@react-email/components";
import { connection } from "next/server";
import { z } from "zod";
import { TRIAL_DAYS } from "@/config/plans";
import { AccountEmail } from "@/lib/email/account-email";
import { sendBatch } from "@/lib/email/send";
import { trialEmail, trialEmailText, type TrialEmailKind } from "@/lib/email/trial";
import { env, uiKitEnabled } from "@/lib/env";
import { settingsRoutes } from "@/lib/settings-routes";

const DAY = 24 * 60 * 60 * 1000;
const kindSchema = z.enum(["plan_change", "ending", "ended"]).catch("plan_change");

/** The email as it would go out today: the trial's end as each kind sees it. */
async function build(kind: TrialEmailKind) {
  const now = Date.now();
  const trialEndsAt = new Date(
    kind === "ending" ? now + 3 * DAY : kind === "ended" ? now : now + TRIAL_DAYS * DAY,
  );
  const content = trialEmail(kind, {
    trialEndsAt,
    billingUrl: `${env.APP_URL}${settingsRoutes.billing}`,
    dashboardUrl: `${env.APP_URL}/dashboard`,
  });
  return {
    subject: content.subject,
    html: await render(<AccountEmail email={content} />),
    text: trialEmailText(content),
  };
}

/**
 * Dev only: the free trial's account emails (docs/SPEC.md section 16).
 * GET ?kind=plan_change|ending|ended shows one (?text=1 for the plain-text part).
 * POST with `to` (and `kind`) sends it to that address through Resend, to see it in a real inbox.
 */
export async function GET(request: Request) {
  await connection();
  if (!uiKitEnabled) return new Response("Not found", { status: 404 });
  const search = new URL(request.url).searchParams;
  const email = await build(kindSchema.parse(search.get("kind")));
  if (search.get("text") === "1") {
    return new Response(email.text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  return new Response(email.html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

export async function POST(request: Request) {
  await connection();
  if (!uiKitEnabled) return new Response("Not found", { status: 404 });
  const form = await request.formData();
  const to = z.email().safeParse(form.get("to"));
  if (!to.success) return Response.json({ error: "`to` must be an email address" }, { status: 400 });
  const kind = kindSchema.parse(form.get("kind"));
  const email = await build(kind);
  const [id] = await sendBatch([{ to: to.data, ...email }]);
  return Response.json({ sent: kind, id });
}
