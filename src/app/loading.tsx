export default function GlobalLoading() {
  return (
    <div
      className="mx-auto max-w-7xl px-6 py-14"
      aria-busy="true"
      aria-label="Loading page"
    >
      <div className="border-b border-gold/20 pb-8">
        <div className="h-3 w-28 animate-pulse rounded bg-warm-black" />
        <div className="mt-3 h-10 w-64 animate-pulse rounded bg-warm-black" />
        <div className="mt-3 h-4 w-full max-w-lg animate-pulse rounded bg-warm-black" />
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-12">
        <div className="h-64 animate-pulse rounded-2xl border border-gold/15 bg-warm-black/60 md:col-span-7" />
        <div className="h-64 animate-pulse rounded-2xl border border-gold/15 bg-warm-black/60 md:col-span-5" />
      </div>
    </div>
  );
}
