import { BillingPanel } from "@/components/billing-panel";
import { getSessionUser } from "@/lib/auth";
import { confirmFlutterwaveCharge, confirmStripeCheckout, type PaymentNotice } from "@/lib/billing";
import { subscriptionIsActive } from "@/lib/credits";
import { isPaidPlanCode, plans } from "@/lib/plans";

export const metadata = { title: "Billing" };

const canceledNotice: PaymentNotice = {
  tone: "info",
  title: "Checkout canceled",
  body: "No payment was taken. Your plan is unchanged.",
};

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{
    checkout?: string;
    provider?: string;
    session_id?: string;
    status?: string;
    tx_ref?: string;
    transaction_id?: string;
  }>;
}) {
  const user = await getSessionUser();
  if (!user) return null;

  const params = await searchParams;
  let notice: PaymentNotice | null = null;
  const flutterwaveReturn = Boolean(params.tx_ref || params.transaction_id || params.provider === "flutterwave");
  const stripeReturn = Boolean(params.session_id || params.provider === "stripe");

  try {
    if (params.checkout === "cancel" || params.status === "cancelled" || params.status === "canceled") {
      notice = canceledNotice;
    } else if (flutterwaveReturn && (params.tx_ref || params.transaction_id)) {
      const result = await confirmFlutterwaveCharge({
        txRef: params.tx_ref,
        transactionId: params.transaction_id,
        actorUserId: user.id,
      });
      notice = result.notice;
    } else if (stripeReturn && params.session_id) {
      notice = await confirmStripeCheckout({ userId: user.id, sessionId: params.session_id });
    } else if (params.checkout === "success" || flutterwaveReturn || stripeReturn) {
      notice = {
        tone: "info",
        title: "Payment still processing",
        body: "The provider has not sent a reference for this checkout yet. Refresh this page. The plan changes only after the payment is verified.",
      };
    }
  } catch {
    notice = {
      tone: "error",
      title: "Payment not confirmed yet",
      body: "Something went wrong while checking the payment. Refresh this page. If money left the account, the plan updates once the provider confirms it.",
    };
  }

  const fresh = notice ? await getSessionUser() : user;
  const current = fresh ?? user;
  const plan = plans.find((item) => item.code === current.subscriptionTier);
  const active = subscriptionIsActive(current);
  const activePlanCode = active && isPaidPlanCode(current.subscriptionTier) ? current.subscriptionTier : null;
  const activeUntilLabel = current.currentPeriodEnd
    ? current.currentPeriodEnd.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : null;
  const providerLabel =
    current.paymentProvider === "flutterwave" ? "Flutterwave" : current.paymentProvider === "stripe" ? "Stripe" : "";
  const statusLabel = active && current.currentPeriodEnd
    ? `Active until ${current.currentPeriodEnd.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}${providerLabel ? ` · ${providerLabel}` : ""}`
    : current.subscriptionStatus === "canceled"
      ? "Canceled. You can start a new plan below."
      : current.subscriptionStatus === "past_due"
        ? "Payment is past due. Start checkout again to restore access."
        : "Free includes 2 lifetime AI reviews.";

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-semibold text-stone-950">Billing</h1>
      <p className="mt-2 max-w-2xl text-base text-stone-700">
        Pro renews every 30 days. Sprint covers 90 days. The plan changes when Stripe or Flutterwave confirms the payment.
      </p>
      <div className="mt-8">
        <BillingPanel
          notice={notice}
          noticeKey={params.tx_ref || params.transaction_id || params.session_id || params.status || params.checkout || ""}
          planName={plan?.name ?? "Free"}
          statusLabel={statusLabel}
          activePlanCode={activePlanCode}
          activeUntilLabel={activePlanCode ? activeUntilLabel : null}
        />
      </div>
    </main>
  );
}
