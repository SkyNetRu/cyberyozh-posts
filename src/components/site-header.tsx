import Link from "next/link";

import { routes } from "@/lib/routes";

import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link href={routes.home} className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid size-7 place-items-center rounded-md bg-accent font-mono text-sm text-accent-foreground">
            {"{}"}
          </span>
          Placeholder Posts
        </Link>
        <ThemeToggle />
      </div>
    </header>
  );
}
