export default function AdminLoading() {
  return (
    <div
      className="mx-auto max-w-7xl px-6 py-10"
      aria-busy="true"
      aria-label="Loading admin view"
    >
      <div className="border-b border-gold/20 pb-5">
        <div className="h-3 w-32 animate-pulse rounded bg-warm-black" />
        <div className="mt-2 h-9 w-56 animate-pulse rounded bg-warm-black" />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-28 animate-pulse rounded-xl border border-gold/15 bg-warm-black/60"
          />
        ))}
      </div>

      <div className="mt-8 h-72 animate-pulse rounded-xl border border-gold/15 bg-warm-black/60" />
    </div>
  );
}
