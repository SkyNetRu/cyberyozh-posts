import Link from "next/link";

import { primaryButtonClass } from "@/components/ui";
import { routes } from "@/lib/routes";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center">
      <p className="mb-3 font-mono text-sm text-accent">404</p>
      <h1 className="mb-3 text-2xl font-bold tracking-tight">Nothing here</h1>
      <p className="mb-8 text-muted">
        This page or post doesn&apos;t exist. Posts live at addresses like{" "}
        <code className="font-mono text-foreground">/post-1</code>.
      </p>
      <Link href={routes.home} className={primaryButtonClass}>
        Back to all posts
      </Link>
    </div>
  );
}
