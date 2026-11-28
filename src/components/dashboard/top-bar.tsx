import { SettingsIcon, SparklesIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/shared/container";
import { Logo } from "@/components/shared/logo";
import { ThemeSwitch } from "@/components/shared/theme-switch";

type TopBarProps = {
  /** Where the logo links to (the dev preview uses its own page). */
  basePath?: "/dashboard" | "/ui-kit/dashboard";
  showSettings?: boolean;
  /** Settings for the site shown: "/settings/sites/<id>". */
  settingsHref?: Route;
  /** The free trial's chip, before the theme switch. */
  status?: ReactNode;
};

/** Logo, the theme switch and settings (docs/SPEC.md section 11). The site and date range sit above the overview. */
export function TopBar({
  basePath = "/dashboard",
  showSettings = true,
  settingsHref = "/settings",
  status,
}: TopBarProps) {
  return (
    <header className="border-b bg-background">
      <Container className="flex h-14 items-center gap-2 sm:gap-3">
        <Link href={basePath} aria-label="SimpleDash dashboard" className="shrink-0 rounded-md">
          <Logo />
        </Link>
        <div className="ml-auto flex items-center gap-2">
          {showSettings ? (
            // Where to connect Claude, ChatGPT and others (docs/SPEC.md section 32).
            <Link
              href={"/settings/assistants" as Route}
              className="hidden h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm text-muted-foreground transition-colors duration-150 ease-out hover:bg-muted hover:text-foreground md:inline-flex"
            >
              <SparklesIcon className="size-4 text-primary" aria-hidden="true" />
              Use in Claude
            </Link>
          ) : null}
          {status}
          {/* On phones the trial chip takes its place; Profile → Appearance has it too. */}
          <ThemeSwitch className={status ? "max-sm:hidden" : undefined} />
        </div>
        {showSettings ? (
          <Link
            href={settingsHref}
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg px-2.5 text-sm text-muted-foreground transition-colors duration-150 ease-out hover:bg-muted hover:text-foreground sm:px-3 pointer-coarse:h-11"
          >
            <SettingsIcon className="size-4" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Settings</span>
          </Link>
        ) : null}
      </Container>
    </header>
  );
}
