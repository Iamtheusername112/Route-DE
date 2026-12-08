import type { Metadata } from "next";
import { PricingBoard } from "@/components/pricing-board";
import { getSessionUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Pricing",
  description: "RouteDE Free, Pro, and Sprint prices in euro and naira.",
};

export default async function PricingPage() {
  let signedIn = false;
  try {
    signedIn = (await getSessionUser()) !== null;
  } catch {
    signedIn = false;
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="text-sm font-medium text-[#0F5132]">Pricing</p>
      <h1 className="mt-2 text-4xl font-semibold text-stone-950">Choose a pace.</h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-stone-700">
        Free includes 2 lifetime AI reviews. Pro and Sprint include 250 AI requests each cycle. Pro renews every 30 days. Sprint covers 90 days. Billing starts after you create an account.
      </p>
      <div className="mt-8">
        <PricingBoard signedIn={signedIn} />
      </div>
    </main>
  );
}
