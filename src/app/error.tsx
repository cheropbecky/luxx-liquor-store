"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Luxx UI Error]", error);
  }, [error]);

  return (
    <section className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-6 py-24 text-center">
      <div className="glass-panel w-full rounded-sm px-8 py-12">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-soft-grey">
          Unexpected Interruption
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-cream">
          Something went wrong
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-soft-grey">
          We encountered a temporary issue loading this view. Please try again or return
          to the homepage.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={reset}
            className="rounded-sm bg-gold px-6 py-3 text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-cream"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="rounded-sm border border-gold/40 px-6 py-3 text-xs font-medium uppercase tracking-wider text-cream transition-colors hover:border-gold"
          >
            Return Home
          </Link>
        </div>
      </div>
    </section>
  );
}
