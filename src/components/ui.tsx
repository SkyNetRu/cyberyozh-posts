import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

export function Spinner({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} animate-spin`} fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function BackLink({ href, children }: { href: Route; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="mb-8 inline-flex items-center gap-1 text-sm text-muted transition-colors hover:text-foreground"
    >
      <span aria-hidden>←</span> {children}
    </Link>
  );
}

export const buttonClass =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60";

export const primaryButtonClass = `${buttonClass} bg-accent text-accent-foreground hover:opacity-90`;
export const secondaryButtonClass = `${buttonClass} border border-border bg-surface hover:border-accent/60`;
