import Image from "next/image";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { LogoutButton } from "@/components/logout-button";

export async function SiteHeader() {
  let fullName: string | null = null;
  try {
    const user = await getSessionUser();
    fullName = user?.fullName ?? null;
  } catch {
    fullName = null;
  }

  return (
    <header className="border-b border-border bg-white">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="inline-flex items-center gap-2 text-lg font-semibold tracking-tight text-[#0F5132]">
          <Image
            src="/routede-logo.png"
            alt=""
            width={36}
            height={36}
            priority
            className="size-9 rounded-lg"
          />
          RouteDE
        </Link>
        <nav aria-label="Primary" className="flex flex-wrap items-center gap-2 sm:gap-4">
          <Link href="/#diagnostic" className="px-2 py-2 text-sm font-medium text-stone-800 hover:text-[#0F5132]">
            Diagnostic
          </Link>
          <Link href="/pricing" className="px-2 py-2 text-sm font-medium text-stone-800 hover:text-[#0F5132]">
            Pricing
          </Link>
          {fullName ? (
            <>
              <Link href="/dashboard" className="px-2 py-2 text-sm font-medium text-stone-800 hover:text-[#0F5132]">
                Dashboard
              </Link>
              <span className="px-2 text-sm text-stone-700">{fullName}</span>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link href="/login" className="px-2 py-2 text-sm font-medium text-stone-800 hover:text-[#0F5132]">
                Log in
              </Link>
              <Link
                href="/register"
                className="inline-flex h-11 items-center rounded-lg bg-[#0F5132] px-4 text-sm font-medium text-white hover:bg-[#0c4128]"
              >
                Create account
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
