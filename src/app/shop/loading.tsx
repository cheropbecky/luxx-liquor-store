export default function ShopLoading() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-12" aria-busy="true" aria-label="Loading catalogue">
      <div className="border-b border-gold/20 pb-8">
        <div className="h-3 w-32 animate-pulse rounded bg-warm-black" />
        <div className="mt-3 h-10 w-80 animate-pulse rounded bg-warm-black" />
        <div className="mt-3 h-4 w-full max-w-xl animate-pulse rounded bg-warm-black" />
      </div>

      <div className="mt-8 h-28 animate-pulse rounded-2xl border border-gold/15 bg-warm-black/60" />

      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-gold/15 bg-warm-black/60 p-4"
          >
            <div className="aspect-[4/3] w-full animate-pulse rounded-xl bg-charcoal" />
            <div className="mt-4 h-3 w-24 animate-pulse rounded bg-charcoal" />
            <div className="mt-2 h-6 w-48 animate-pulse rounded bg-charcoal" />
            <div className="mt-6 h-10 w-full animate-pulse rounded-full bg-charcoal" />
          </div>
        ))}
      </div>
    </div>
  );
}
