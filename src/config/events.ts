/**
 * Google Analytics events in plain words (docs/SPEC.md section 11.9). One list for the
 * Actions card, the event picker, the live view and the AI-assistant tools. Plain values
 * only: icons are named here and drawn in src/components/shared/event-icon.tsx.
 *
 * The names and what they mean come from Google's own lists (checked Nov 28, 2026):
 * automatically collected events (support.google.com/analytics/answer/9234069),
 * Enhanced Measurement (answer/9216061) and recommended events (answer/9267735). An event
 * that isn't listed is the site's own, shown by its name in sentence case. Nothing here
 * guesses what an event means beyond Google's definition.
 */

export type EventGroup =
  /** Collected by GA4 on every site: page views, visits. Hidden behind "Show automatic events". */
  | "automatic"
  /** Enhanced Measurement: what people did on the page (downloads, outbound clicks, forms…). */
  | "interaction"
  /** Google's recommended names, sent by the site: signups, purchases, leads. */
  | "recommended"
  /** The site's own event: not one of Google's names. */
  | "custom";

export type EventIcon =
  | "eye"
  | "log-in"
  | "user-round-plus"
  | "timer"
  | "arrow-down-to-line"
  | "external-link"
  | "download"
  | "pencil-line"
  | "send"
  | "search"
  | "play"
  | "circle-play"
  | "circle-check"
  | "user-plus"
  | "key-round"
  | "badge-check"
  | "shopping-cart"
  | "credit-card"
  | "package"
  | "list"
  | "undo-2"
  | "share-2"
  | "graduation-cap"
  | "users"
  | "megaphone"
  | "heart"
  | "zap";

export type KnownEvent = {
  /** What it means, in plain words: "Clicks to other sites". */
  label: string;
  group: Exclude<EventGroup, "custom">;
  icon: EventIcon;
  /** One line from Google's definition, for the detail panel. */
  about: string;
  /** The event this one often leads to, for "44 started a form, 12 sent one". */
  next?: string;
  /** A GA4 dimension that shows more for this event, with its heading. */
  detail?: { dimension: string; title: string };
};

export const knownEvents: Record<string, KnownEvent> = {
  // ── Collected automatically ──────────────────────────────────────────
  page_view: {
    label: "Page views",
    group: "automatic",
    icon: "eye",
    about: "A page loaded, or the address changed on a single-page site.",
  },
  session_start: {
    label: "Visits started",
    group: "automatic",
    icon: "log-in",
    about: "Someone started a visit to the site.",
  },
  first_visit: {
    label: "First visits",
    group: "automatic",
    icon: "user-round-plus",
    about: "The first visit Google Analytics saw from this browser.",
  },
  user_engagement: {
    label: "Time-on-page checks",
    group: "automatic",
    icon: "timer",
    about: "Sent while the page is open and in view; Google uses it to count time on the site.",
  },

  // ── Enhanced Measurement ─────────────────────────────────────────────
  scroll: {
    label: "Read to the end",
    group: "interaction",
    icon: "arrow-down-to-line",
    about: "Scrolled to the bottom of a page (90% of its height), the first time on each page.",
  },
  click: {
    label: "Clicks to other sites",
    group: "interaction",
    icon: "external-link",
    about: "A click on a link that leads away from the site (an outbound click).",
    detail: { dimension: "linkDomain", title: "Sites they went to" },
  },
  file_download: {
    label: "Downloads",
    group: "interaction",
    icon: "download",
    about: "A click on a link to a file, such as a PDF, a zip or a spreadsheet.",
    detail: { dimension: "fileName", title: "Files" },
  },
  form_start: {
    label: "Started a form",
    group: "interaction",
    icon: "pencil-line",
    about: "Typed into a form for the first time on that visit.",
    next: "form_submit",
  },
  form_submit: {
    label: "Sent a form",
    group: "interaction",
    icon: "send",
    about: "Sent a form.",
  },
  view_search_results: {
    label: "Searched the site",
    group: "interaction",
    icon: "search",
    about: "Used the site's own search: a page with a search word in its address.",
    detail: { dimension: "searchTerm", title: "What they searched for" },
  },
  video_start: {
    label: "Started a video",
    group: "interaction",
    icon: "play",
    about: "Started an embedded YouTube video.",
    next: "video_complete",
    detail: { dimension: "videoTitle", title: "Videos" },
  },
  video_progress: {
    label: "Watched part of a video",
    group: "interaction",
    icon: "circle-play",
    about: "Got past 10%, 25%, 50% or 75% of an embedded YouTube video.",
    detail: { dimension: "videoTitle", title: "Videos" },
  },
  video_complete: {
    label: "Finished a video",
    group: "interaction",
    icon: "circle-check",
    about: "Watched an embedded YouTube video to the end.",
    detail: { dimension: "videoTitle", title: "Videos" },
  },

  // ── Recommended (the site sends these) ───────────────────────────────
  sign_up: {
    label: "Signed up",
    group: "recommended",
    icon: "user-plus",
    about: "Signed up for an account.",
    detail: { dimension: "method", title: "How they signed up" },
  },
  login: {
    label: "Logged in",
    group: "recommended",
    icon: "key-round",
    about: "Logged in.",
    detail: { dimension: "method", title: "How they logged in" },
  },
  generate_lead: {
    label: "Became a lead",
    group: "recommended",
    icon: "badge-check",
    about: "Left their details, for example through a contact or demo form.",
  },
  qualify_lead: {
    label: "Lead qualified",
    group: "recommended",
    icon: "badge-check",
    about: "A lead was marked as qualified.",
  },
  working_lead: {
    label: "Lead in progress",
    group: "recommended",
    icon: "badge-check",
    about: "Someone started working with a lead.",
  },
  close_convert_lead: {
    label: "Lead became a customer",
    group: "recommended",
    icon: "badge-check",
    about: "A lead became a customer.",
  },
  close_unconvert_lead: {
    label: "Lead lost",
    group: "recommended",
    icon: "badge-check",
    about: "A lead was closed without becoming a customer.",
  },
  disqualify_lead: {
    label: "Lead disqualified",
    group: "recommended",
    icon: "badge-check",
    about: "A lead was marked as not a fit.",
  },
  view_item_list: {
    label: "Saw a product list",
    group: "recommended",
    icon: "list",
    about: "Saw a list of products.",
  },
  select_item: {
    label: "Picked a product from a list",
    group: "recommended",
    icon: "list",
    about: "Picked a product from a list.",
  },
  view_item: {
    label: "Viewed a product",
    group: "recommended",
    icon: "package",
    about: "Viewed a product.",
  },
  add_to_wishlist: {
    label: "Added to a wishlist",
    group: "recommended",
    icon: "heart",
    about: "Added a product to a wishlist.",
  },
  add_to_cart: {
    label: "Added to cart",
    group: "recommended",
    icon: "shopping-cart",
    about: "Added a product to the cart.",
    next: "begin_checkout",
  },
  remove_from_cart: {
    label: "Removed from cart",
    group: "recommended",
    icon: "shopping-cart",
    about: "Removed a product from the cart.",
  },
  view_cart: {
    label: "Viewed the cart",
    group: "recommended",
    icon: "shopping-cart",
    about: "Looked at the cart.",
  },
  begin_checkout: {
    label: "Started checkout",
    group: "recommended",
    icon: "credit-card",
    about: "Started to check out.",
    next: "purchase",
  },
  add_shipping_info: {
    label: "Added shipping details",
    group: "recommended",
    icon: "credit-card",
    about: "Gave shipping details during checkout.",
  },
  add_payment_info: {
    label: "Added payment details",
    group: "recommended",
    icon: "credit-card",
    about: "Gave payment details during checkout.",
  },
  purchase: {
    label: "Bought",
    group: "recommended",
    icon: "credit-card",
    about: "Completed a purchase.",
  },
  refund: {
    label: "Refunds",
    group: "recommended",
    icon: "undo-2",
    about: "A purchase was refunded.",
  },
  view_promotion: {
    label: "Saw a promotion",
    group: "recommended",
    icon: "megaphone",
    about: "Saw a promotion, such as a banner.",
  },
  select_promotion: {
    label: "Clicked a promotion",
    group: "recommended",
    icon: "megaphone",
    about: "Clicked a promotion.",
  },
  search: {
    label: "Searched",
    group: "recommended",
    icon: "search",
    about: "Searched the site's content.",
    detail: { dimension: "searchTerm", title: "What they searched for" },
  },
  share: {
    label: "Shared",
    group: "recommended",
    icon: "share-2",
    about: "Shared something from the site.",
    detail: { dimension: "method", title: "Where they shared it" },
  },
  select_content: {
    label: "Picked content",
    group: "recommended",
    icon: "list",
    about: "Picked a piece of content.",
  },
  tutorial_begin: {
    label: "Started the tutorial",
    group: "recommended",
    icon: "graduation-cap",
    about: "Started the onboarding or tutorial.",
    next: "tutorial_complete",
  },
  tutorial_complete: {
    label: "Finished the tutorial",
    group: "recommended",
    icon: "graduation-cap",
    about: "Finished the onboarding or tutorial.",
  },
  join_group: {
    label: "Joined a group",
    group: "recommended",
    icon: "users",
    about: "Joined a group.",
  },
};

/** GA4's event names: a letter, then letters, digits and underscores, up to 40 characters. */
export const EVENT_NAME = /^[A-Za-z][A-Za-z0-9_]{0,39}$/;

/** "trial_started" → "Trial started"; "signUpComplete" → "Sign up complete". */
export function eventNameInWords(name: string): string {
  const words = name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .toLowerCase();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : name;
}

export type EventInfo = {
  name: string;
  label: string;
  group: EventGroup;
  icon: EventIcon;
  about: string | null;
  next: string | null;
  detail: KnownEvent["detail"] | null;
};

/** An event in plain words: Google's meaning when it's one of Google's names. */
export function eventInfo(name: string): EventInfo {
  const known = Object.hasOwn(knownEvents, name) ? knownEvents[name] : undefined;
  if (known) {
    return {
      name,
      label: known.label,
      group: known.group,
      icon: known.icon,
      about: known.about,
      next: known.next ?? null,
      detail: known.detail ?? null,
    };
  }
  return {
    name,
    label: eventNameInWords(name),
    group: "custom",
    icon: "zap",
    about: null,
    next: null,
    detail: null,
  };
}

/** Names that usually mean a signup or a sale, for the picker's "Suggested from its name". */
const SIGNUP_NAMES =
  /sign_?up|register|registration|create_?account|account_?created|generate_lead|trial_?start|start_?trial|join_waitlist|waitlist/i;
const SALE_NAMES =
  /purchase|order_?(complete|placed)|checkout_?complete|payment_?(success|complete)|subscri(be|ption)_?(start|create)|close_convert_lead|paid/i;

/** Whether an event's name suggests it means a signup, or a sale. A hint, never a choice. */
export function suggestedFor(kind: "signup" | "sale", name: string): boolean {
  return (kind === "signup" ? SIGNUP_NAMES : SALE_NAMES).test(name);
}

/**
 * The event a picker form sent (src/components/shared/event-choices.tsx): a typed name wins
 * over the list. Null when it isn't a valid GA4 event name.
 */
export function pickedEvent(formData: FormData): string | null {
  const typed = formData.get("customEvent");
  const listed = formData.get("event");
  const value =
    (typeof typed === "string" && typed.trim()) || (typeof listed === "string" ? listed : "");
  return EVENT_NAME.test(value) ? value : null;
}
