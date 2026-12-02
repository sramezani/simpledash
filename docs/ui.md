# UI: theme, tokens and components

How the look of SimpleDash is built and kept consistent. The rules behind it are in `docs/SPEC.md` sections 4 and 18.

## The theme file

`src/config/theme.ts` is the only place for colours, corner radius, shadows and brand facts.

- **`brandColor`** at the top is the main colour. It feeds `primary`, `ring`, `brand` and `chart-1`, so changing it is a one-line edit.
- **`neutral`** is the grey scale. It feeds the surfaces, borders and quiet text.
- **`brand`** holds the name (SimpleDash), tagline, description, URL and support email.
- **`colors.light`** and **`colors.dark`** hold every colour token as hex, with the same keys. Hex works in CSS, in email clients and in the image renderer.
- **`radius`** is the base corner radius. Tailwind's `rounded-sm` to `rounded-2xl` are worked out from it.
- **`shadows`** (and deeper **`darkShadows`**) are for raised layers only (menus, dialogs). Cards stay flat with a 1 px edge.
- **`textPairs`** and **`uiPairs`** list the colour pairs the contrast test checks, in both palettes. Add a pair when a new token is used as text on a new background.

## Light and dark

The page follows the device's setting until the visitor picks Light or Dark (docs/SPEC.md section 18).

- **A new token needs a value in both palettes.** `colors.dark` is typed with the light keys, so a missing one fails the typecheck, and the contrast test runs on both.
- **Never style for one theme by hand.** Token classes switch on their own. A shadcn part's `dark:` classes apply when `<html>` has the `dark` class, which the theme script sets.
- **The switch:** `ThemeSwitch` (`src/components/shared/theme-switch.tsx`), `tone="footer"` on the brand band. The choice is kept in `localStorage` (`sd-theme`); `themeScript` (`src/components/shared/theme-pref.ts`) applies it in `<head>` before the first paint.
- **Showing a palette whatever the page's theme** (the Appearance tiles): wrap it in `data-theme-scope="light"` or `"dark"` and render `themeScopeCss()` once.
- **Emails, Open Graph images and favicons stay light**: they import `colors.light`.

## How the values reach the page

1. `src/lib/theme/css.ts` turns the theme into CSS variables (`--primary: #…`): light on `:root`, dark through `prefers-color-scheme` unless the visitor picked light, and on `:root[data-theme="dark"]`. It is a pure, tested function.
2. `<ThemeStyle />` (`src/lib/theme/theme-style.tsx`) writes that CSS into `<head>`, from the root layout and from `global-error.tsx`. An edit shows at once in development.
3. `src/app/globals.css` maps each variable to a Tailwind colour in `@theme inline`, so classes like `bg-primary` and `text-muted-foreground` exist. It holds no colour values.

Outside the page, the same values are imported directly: the favicons (`src/app/icon.tsx`, `apple-icon.tsx`), Open Graph images, the weekly email and the live globe.

**Fonts** are the one exception: `src/lib/theme/fonts.ts` loads Geist with `next/font`, because Next.js needs those calls in their own module.

## Tokens

| Group | Tokens | Classes |
| --- | --- | --- |
| Surfaces and text | `background`, `foreground`, `card`, `popover`, `muted`, `secondary`, `accent`, each with `-foreground` | `bg-card`, `text-muted-foreground` |
| Actions | `primary`, `primary-foreground`, `ring`, `destructive`, `destructive-foreground` | `bg-primary`, `ring-ring` |
| Lines | `border`, `input` | `border-border`, `border-input` |
| Brand | `brand` | `text-brand` (the dash in the logo) |
| Changes | `positive`, `negative` | `text-positive`: always with an arrow and a word |
| Notes | `warning` | `text-warning`: "Still updating" and quota notes |
| Charts | `chart-1` … `chart-5` | `stroke-chart-1`; `chart-1` is the visitors line |
| Layers | `overlay` | `bg-overlay/50` behind dialogs |
| Footer | `footer`, `footer-foreground`, `footer-muted`, `footer-border`, `footer-ghost`, `footer-accent`, `footer-live-dot` | `bg-footer text-footer-foreground`: the footer band in the brand colour. `footer-accent` (white) is its bars and focus ring; `footer-ghost` its dim letters |

Opacity modifiers work on every token, for example `bg-primary/10` for the share bars in ranked lists.

On the footer band, buttons use the `light` variant (`<Button variant="light">`: a white button with brand-coloured text), and the band sets its focus ring to `footer-accent`. Frosted glass there is a token at low opacity plus `backdrop-blur` (`bg-footer-foreground/10 backdrop-blur-md`). Brand marks lucide doesn't have (GitHub, X) are in `src/components/shared/brand-icons.tsx`.

## The guards (part of `npm run check`)

1. **Only tokens exist.** `globals.css` removes Tailwind's palette (`--color-*: initial`), so `bg-blue-500` doesn't exist.
2. **No raw colours.** ESLint blocks hex and colour-function strings, palette classes (`text-white`, `bg-black/50`), and arbitrary colour or font-size classes (`bg-[#…]`, `text-[13px]`), everywhere except `src/config/theme.ts` and tests.
3. **Nothing missing.** `src/lib/theme/theme.test.ts` checks that every token has a mapping in `globals.css`, every mapping has a token, and `globals.css` holds no colours.
4. **Contrast.** The same test checks WCAG AA: 4.5:1 for every pair in `textPairs`, and 3:1 for `uiPairs` (focus ring and chart lines). A failing pair is named in the message.

Shadcn's `dark:` classes never apply: `globals.css` makes the `dark` variant class-based, and the class is never set.

## Component layers

Each layer imports only from its own folder and the layers before it. ESLint (`no-restricted-imports` in `eslint.config.mjs`) enforces this, and parent imports (`../`) are blocked so every import goes through `@/`.

| Layer | Folder | May import |
| --- | --- | --- |
| 1. Product data | `src/config/` | nothing from the app |
| 2. Primitives | `src/components/ui/` | other ui parts, `lib/utils` |
| 3. Building blocks | `src/components/shared/` | config, ui, shared, `lib/utils`, `lib/format` |
| 4. Features | `src/components/{cards,charts,globe,marketing,settings,dashboard,public-page}/` | everything above and `src/lib` |
| 5. Routes | `src/app/` | everything |

`src/lib/` holds helpers and data access. It may import `src/config` and other `lib` modules, never components or routes.

## Adding a component

1. **Look first** in `src/components/ui`, `src/components/shared` and `src/lib` (CodeGraph helps).
2. **shadcn parts** are added with the CLI: `npx shadcn add <name>`. Then check them:
   - imports must use `@/lib/utils` (the CLI sometimes writes a bare `"cn"` import and installs an unrelated `cn` package; remove it);
   - move any raw colours onto tokens (`text-white` → `text-primary-foreground`, `bg-black/50` → `bg-overlay/50`);
   - `npm run lint` lists anything left.
3. **A new look** is a prop or a `cva` variant on the existing component, never a copy.
4. **Show it on `/ui-kit`** (`src/app/(dev)/ui-kit/page.tsx`), the dev-only page with every token and block. It is a 404 in production.

## Shared blocks

| Block | File | What it is |
| --- | --- | --- |
| `Logo`, `LogoMark`, `LogoTile` | `logo.tsx` | The dash mark and name; `LogoTile` is the inline-styled version for favicons and images |
| `Container` | `container.tsx` | Page width (`max-w-6xl`) and side padding |
| `CardShell` | `card-shell.tsx` | Every card: title, ⓘ help, actions, note, dimmed state. A size container (`@container`) |
| `HelpTip`, `PopoverButton` | `help-tip.tsx`, `popover-button.tsx` | A button that opens a small panel: native `popover`, anchored with CSS where supported. No JavaScript |
| `Delta` | `delta.tsx` | A change with an arrow and a word (never colour alone); `size="compact"` is "12% ↑" under a number in the overview |
| `Notice` | `notice.tsx` | Banners for states: info, warning, danger, with one action |
| `EmptyState` | `empty-state.tsx` | What a card shows instead of a fake zero |
| `SegmentedRadio` | `segmented-radio.tsx` | Radio buttons styled as a segmented control with a sliding pill (CSS only, `size` sm or md); other parts react to it with `:has()` |
| `ViewToggle` | `view-toggle.tsx` | Up to 4 views of a card behind tabs ("Browser \| OS \| Device"), CSS only, each with an `aside` at the right (its column names); the new view fades in; one view shows as a single tab |
| `RankedList`, `ColumnNames` | `ranked-list.tsx` | The top rows of a list: icon, label, values, soft blue share bar that grows in. Fixed height of `initial` rows; `empty` keeps the same height. `ColumnNames` lines the column names up with the values |
| `TechIcon` | `tech-icon.tsx` | A browser, OS or device icon from `public/icons/tech` (`src/config/tech-icons.ts`), or a globe / question mark |
| `SiteChip` | `site-chip.tsx` | The site's icon and address as a raised chip (`as="h1"` on public pages); `chipClass` styles the toolbar buttons |
| `RangePicker` | `range-picker.tsx` | The date menu (client): presets with their keys (T, Y, W, M, L, C while open), links to `?range=` from `rangeMenu()`, instant label, spinner while loading, and "Custom…" |
| `CustomRangePanel` | `custom-range-panel.tsx` | The custom range calendar (lazy): two months (one on phones), Start/End fields, Clear and Apply |
| `OverviewToolbar` | `overview-toolbar.tsx` | Site chip, date menu and the period, above the overview |
| `CsvMenu` | `csv-menu.tsx` | Several CSV downloads behind one icon (the overview), plain links |
| `CardShell` | `card-shell.tsx` | The overview-style card with a title and ⓘ (`hideTitle` keeps the title for screen readers only, as on "Right now") |
| `RollingPrice`, `Swap`, `YearlyOnly` | `rolling-price.tsx` | Values that change with the Monthly / Yearly switch: rolling digits, a crossfade, a line that opens. CSS only, inside `group/billing` |
| `Flag` | `flag.tsx` | A country flag from `public/flags` (3:2 SVGs from country-flag-icons, shown 16 px wide) |
| `SiteIcon` | `site-icon.tsx` | A source's icon through `/api/icon/<domain>`, or a generic one |
| `GoogleButton` | `google-button.tsx` | A submit button with Google's "G", for forms that start Google sign-in |
| `BillingSwitch` | `billing-switch.tsx` | Monthly / Yearly radios named `interval`: the pricing section and the upgrade form. Prices switch with `group-has-[[data-option-index='1']:checked]/billing:` |
| `CsvLink` | `csv-link.tsx` | "Download CSV" in a card's header, a plain link |
| `SearchInput` | `search-input.tsx` | The search box of Details and the site menu: magnifier, hidden label, 44 px on touch. Filtering (accents and case ignored) is `matchesSearch` in `src/lib/text.ts` |
| `PlanCard` | `plan-card.tsx` | A plan with its price (following the Monthly / Yearly switch), features and action. `size="compact"` inside the app (plan choice, "Upgrade to Pro") |

List cards (`src/components/cards/list-card.tsx`): `ListCard` holds the tabs, the lists and "More"; `ListDetails` is the modal (search, CSV via `listCsv`). Sources, Pages, Countries, Devices, AI traffic and Actions are thin wrappers that give it their views.

Several sites (`src/components/dashboard/`): `SiteSwitcher` (the site menu, the same on every plan: every Google Analytics site in the Google account, fetched live and grouped by account, with search from 8 sites; one click opens a site, and a gear opens each of the user's sites' settings; its rows come from `siteMenuGroups` and `filterSiteMenu` in `src/lib/sites/menu.ts`, tested; no site limit on any plan), `UpgradePanel` ("… is part of Pro" with the price and one button) and `UpgradeForm` (the plan choice). Previews: `/ui-kit/dashboard?state=pro|free-menu`.

Settings (`src/components/settings/`, Oct 15, 2026): `SettingsShell` (the frame: a slim top bar back to the dashboard, the menu on the left and the page beside it), `SettingsNav` (the menu: "Account", then "Sites"; a row that scrolls sideways on phones, the page shown marked from the address), `SettingsHeader` and `SettingsSection` (a page's heading, and a card of settings that links can jump to), and the sections in `settings-sections.tsx` (`ProfileSettings`, `GoogleSettings`, `DeleteAccountSettings`, `BillingSettings`, `EmailSettings`, `PublicPageSettings`, `RemoveSiteSettings`). Settings addresses come only from `settingsRoutes` (`src/lib/settings-routes.ts`). Previews: `/ui-kit/settings?state=…&page=account|billing|email|site` (`state=free-sites` is Free with three sites).

**Pointer cursor:** every link, button, menu item, checkbox, radio and select shows the pointer cursor, from one base rule in `globals.css` (Tailwind 4 resets buttons to the default cursor). Disabled controls keep the default one.

Google search (`src/components/search/`, Sprint 6): `SearchCard` (a `ListCard` with a visible heading, four numbers and five tabs; "Close to page 1" and "What changed" use their own row layouts via a view's `content`), `SearchConnect`, `SearchTeaser`, `SearchProblemCard`, `SearchSkeleton`. `StackedBars` (`src/components/charts/`) is the server-rendered two-colour bar chart (`chart-3` and `chart-1`) with CSS-only tooltips. `ListCard` views can now have an `intro` line, their own `initial` rows, `cardColumns` (fewer than Details), `hideColumns`, `sublabelHeader` (two-line rows, `RankedList size="tall"`, and a CSV column).

Revenue and sales (Sprint 7): `SalesCard` (`src/components/cards/`), `revenueMetrics` (Revenue and New customers for the overview, `src/components/dashboard/`), revenue bars in `VisitorsChart` (`chart-4`, a hidden second axis keeps them in the lower quarter), the payment-page warning in `SourcesCard` (`ownerTips`, dashboard only), and the Settings cards `RevenueSettings` and `SaleSettings`.

The overview (`src/components/cards/overview-card.tsx`): the numbers in a row with short dividers and the chart underneath, used by the dashboard, public pages and the demo.

Charts (`src/components/charts/`): `VisitorsChart` (Recharts, dashboard only, lazy) and `StaticLineChart` (server-rendered SVG with HTML labels and CSS-only tooltips, for public pages and the demo, where it also takes `notes`). Both draw the same smooth light-blue curve and use the tested data prep in `src/lib/charts/series.ts` and `src/lib/charts/path.ts`.

Landing page parts (`src/components/marketing/`): `DemoFrame` (the browser window around `/demo`, which is `DashboardView` with `demo` on sample data), `LazyFrame` (an iframe that loads near the screen and fades in), `HandNote` (a handwritten note with an arrow), `AccountLink` and `HeroCta` ("Sign in" or "Dashboard", from the `signed-in:` variant).

All of them are on `/ui-kit`, and `/ui-kit/dashboard?state=…` shows the dashboard in every state.

**No JavaScript where it isn't needed.** Card toggles, "Show more", "View as table" and the help popovers are plain HTML and CSS (`:has()`, `popover`). The same cards therefore run on public pages and the demo without adding scripts. The client parts are the date menu, the chart on the dashboard (Recharts, loaded in its own chunk), the site switcher, the signup picker form, the refresh-after-stale timer and, on the landing page, the demo frame's loader.

shadcn parts in `src/components/ui`: `button`, `badge`, `card`, `separator`, `skeleton`, `input`, `label`, `dropdown-menu`, `chart`, `calendar`, `popover`, `dialog` (its overlay uses the `overlay` token). `calendar` was changed after adding it: its parts are stable components (inline ones remount every day on each render and lose clicks), and the selected range uses `primary`. `dropdown-menu` items use `cursor-pointer` instead of shadcn's `cursor-default`. The button has a 44 px minimum height on touch screens (`pointer-coarse:min-h-11`); small icon buttons get the same target with an invisible `after:` overlay instead, so they don't push the layout.
