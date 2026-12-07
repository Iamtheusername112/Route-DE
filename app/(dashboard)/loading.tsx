export default function DashboardLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6" aria-hidden="true">
      <div className="h-4 w-32 animate-pulse rounded bg-stone-200" />
      <div className="mt-3 h-10 w-full max-w-md animate-pulse rounded bg-stone-200" />
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <div className="h-32 animate-pulse rounded-xl bg-stone-200" />
        <div className="h-32 animate-pulse rounded-xl bg-stone-200" />
        <div className="h-32 animate-pulse rounded-xl bg-stone-200" />
      </div>
      <div className="mt-4 h-48 animate-pulse rounded-xl bg-stone-200" />
    </div>
  );
}
