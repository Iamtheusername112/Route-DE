import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/site-nav";
import { getSessionUser } from "@/lib/auth";

export async function SiteHeader() {
  let fullName: string | null = null;
  try {
    const user = await getSessionUser();
    fullName = user?.fullName ?? null;
  } catch {
    fullName = null;
  }

  return (
    <header className="relative z-40 border-b border-border bg-white">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href={fullName ? "/dashboard" : "/"} className="inline-flex min-w-0 items-center gap-2 text-lg font-semibold tracking-tight text-[#0F5132]">
          <Image
            src="/routede-logo.png"
            alt=""
            width={36}
            height={36}
            priority
            className="size-9 shrink-0 rounded-lg"
          />
          RouteDE
        </Link>
        <SiteNav fullName={fullName} />
      </div>
    </header>
  );
}
