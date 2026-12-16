import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-6 py-24 text-center">
      <div className="glass-panel w-full rounded-sm px-8 py-12">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-soft-grey">
          404 · Page Not Found
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-cream sm:text-5xl">
          This pour is no longer on the menu
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-soft-grey">
          The page you are looking for may have moved or is currently being crafted.
          Return to the cellar or explore our latest zero-proof releases.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/"
            className="rounded-sm bg-gold px-6 py-3 text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-cream"
          >
            Back to Home
          </Link>
          <Link
            href="/shop"
            className="rounded-sm border border-gold/40 px-6 py-3 text-xs font-medium uppercase tracking-wider text-cream transition-colors hover:border-gold"
          >
            Browse Catalogue
          </Link>
        </div>
      </div>
    </section>
  );
}
