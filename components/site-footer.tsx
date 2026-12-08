import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-white">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-stone-700 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>RouteDE helps you prepare a nursing pathway to Germany.</p>
        <div className="flex gap-4">
          <Link href="/pricing" className="hover:text-[#0F5132]">
            Pricing
          </Link>
          <Link href="/terms" className="hover:text-[#0F5132]">
            Terms
          </Link>
          <Link href="/privacy" className="hover:text-[#0F5132]">
            Privacy
          </Link>
        </div>
      </div>
    </footer>
  );
}
