export default function MarketingLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6" aria-hidden="true">
      <div className="h-4 w-28 animate-pulse rounded bg-stone-200" />
      <div className="mt-4 h-12 w-full max-w-xl animate-pulse rounded bg-stone-200" />
      <div className="mt-4 h-24 w-full max-w-2xl animate-pulse rounded bg-stone-200" />
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <div className="h-36 animate-pulse rounded-xl bg-stone-200" />
        <div className="h-36 animate-pulse rounded-xl bg-stone-200" />
        <div className="h-36 animate-pulse rounded-xl bg-stone-200" />
      </div>
    </div>
  );
}
