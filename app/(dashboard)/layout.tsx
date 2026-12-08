import { redirect } from "next/navigation";
import { DashboardNav } from "@/components/dashboard-nav";
import { MobileTabBar } from "@/components/mobile-tab-bar";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getSessionUser } from "@/lib/auth";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let user;
  try {
    user = await getSessionUser();
  } catch {
    user = undefined;
  }

  if (user === null) redirect("/login");

  return (
    <div className="flex min-h-screen flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <SiteHeader />
      <div id="content" className="flex-1">
        {user ? (
          <div className="hidden border-b border-border bg-[#FAFAF9] md:block">
            <div className="mx-auto w-full max-w-6xl px-4 py-3 sm:px-6">
              <DashboardNav />
            </div>
          </div>
        ) : null}
        {user ? (
          children
        ) : (
          <main className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
            <h1 className="text-2xl font-semibold text-stone-950">We could not load your account</h1>
            <p className="mt-3 text-base text-stone-700">
              Refresh the page. If this keeps happening, try again in a moment.
            </p>
          </main>
        )}
      </div>
      <SiteFooter />
      {user ? <MobileTabBar /> : null}
    </div>
  );
}
