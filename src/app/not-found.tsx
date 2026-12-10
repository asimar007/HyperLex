import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="workspace-container">
      <section className="rounded-[24px] border border-rule bg-surface px-5 py-10 sm:px-9 sm:py-12">
        <p className="section-label">404 · Not found</p>
        <h1 className="mt-3 font-serif text-[clamp(1.75rem,4vw,2.75rem)] font-medium leading-tight tracking-[-0.04em] text-ink">
          This page isn&apos;t in the index
        </h1>
        <p className="mt-3 max-w-[36rem] text-muted">
          The link may be broken, or the page may have moved. Start a new search from home.
        </p>
        <Link href="/" className="btn-primary mt-6">
          <Compass size={14} aria-hidden="true" />
          Back to research
        </Link>
      </section>
    </div>
  );
}
