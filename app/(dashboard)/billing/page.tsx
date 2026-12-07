import { BillingPanel } from "@/components/billing-panel";
import { getSessionUser } from "@/lib/auth";
import { subscriptionIsActive } from "@/lib/credits";
import { plans } from "@/lib/plans";

export const metadata = { title: "Billing" };

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) return null;

  const params = await searchParams;
  const notice = params.checkout === "success" ? "success" : params.checkout === "cancel" ? "cancel" : null;
  const plan = plans.find((item) => item.code === user.subscriptionTier);
  const active = subscriptionIsActive(user);
  const statusLabel = active && user.currentPeriodEnd
    ? `Active until ${user.currentPeriodEnd.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`
    : user.subscriptionStatus === "canceled"
      ? "Canceled. You can start a new plan below."
      : user.subscriptionStatus === "past_due"
        ? "Payment is past due. Start checkout again to restore access."
        : "Free includes 2 lifetime AI reviews.";

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-semibold text-stone-950">Billing</h1>
      <p className="mt-2 max-w-2xl text-base text-stone-700">
        Pro renews every 30 days. Sprint covers 90 days. Your plan changes after Stripe or Flutterwave confirms the payment.
      </p>
      <div className="mt-8">
        <BillingPanel notice={notice} planName={plan?.name ?? "Free"} statusLabel={statusLabel} />
      </div>
    </main>
  );
}
