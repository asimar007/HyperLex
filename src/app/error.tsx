"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;

  return (
    <div className="workspace-container">
      <section role="alert" className="rounded-[24px] border border-rule bg-surface px-5 py-10 sm:px-9 sm:py-12">
        <p className="section-label text-danger">Error</p>
        <h1 className="mt-3 font-serif text-[clamp(1.75rem,4vw,2.75rem)] font-medium leading-tight tracking-[-0.04em] text-ink">
          Something went wrong
        </h1>
        <p className="mt-3 max-w-[36rem] text-muted">
          This page hit an unexpected error. Try again, or go back home and start a new search.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" onClick={() => retry()} className="btn-primary">
            <RotateCcw size={14} aria-hidden="true" />
            Try again
          </button>
          <Link href="/" className="btn-secondary">
            Back to research
          </Link>
        </div>
        {digest && <p className="mt-6 font-mono text-[11px] text-muted">Reference: {digest}</p>}
      </section>
    </div>
  );
}
