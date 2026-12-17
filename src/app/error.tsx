"use client";

import { useEffect } from "react";

import { primaryButtonClass } from "@/components/ui";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center" role="alert">
      <p className="mb-3 font-mono text-sm text-red-500">Error</p>
      <h1 className="mb-3 text-2xl font-bold tracking-tight">Something went wrong</h1>
      <p className="mb-8 text-muted">
        We couldn&apos;t load data from JSONPlaceholder. It may be temporarily unavailable.
      </p>
      <button type="button" onClick={retry} className={primaryButtonClass}>
        Try again
      </button>
    </div>
  );
}
