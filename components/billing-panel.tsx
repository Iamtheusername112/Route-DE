"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatPlanPrice, plans, type PaidPlanCode } from "@/lib/plans";

type Notice = "success" | "cancel" | null;

export function BillingPanel({
  notice,
  planName,
  statusLabel,
}: {
  notice: Notice;
  planName: string;
  statusLabel: string;
}) {
  const shown = useRef(false);
  const [pending, setPending] = useState<string | null>(null);
  const paidPlans = plans.filter((plan) => plan.code !== "free");

  useEffect(() => {
    if (shown.current || !notice) return;
    shown.current = true;
    if (notice === "success") {
      toast.success("Payment submitted. Your plan updates when the provider confirms it.");
    } else {
      toast.message("Checkout was canceled");
    }
  }, [notice]);

  async function startCheckout(planCode: PaidPlanCode, provider: "stripe" | "flutterwave") {
    const key = `${provider}:${planCode}`;
    setPending(key);
    try {
      const response = await fetch(provider === "stripe" ? "/api/checkout/stripe" : "/api/checkout/flutterwave", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ planCode }),
      });
      const body = (await response.json()) as {
        ok?: boolean;
        error?: string;
        checkoutUrl?: string;
        paymentLink?: string;
      };
      if (!response.ok || !body.ok) {
        toast.error(body.error ?? "Could not start checkout");
        return;
      }
      const url = provider === "stripe" ? body.checkoutUrl : body.paymentLink;
      if (!url) {
        toast.error("Could not start checkout");
        return;
      }
      toast.success(provider === "stripe" ? "Opening Stripe checkout" : "Opening Flutterwave checkout");
      window.location.assign(url);
    } catch {
      toast.error("Could not start checkout");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="grid gap-6">
      <article className="rounded-xl bg-white p-5 ring-1 ring-stone-200">
        <h2 className="text-sm font-medium text-stone-700">Current plan</h2>
        <p className="mt-2 text-2xl font-semibold text-[#0F5132]">{planName}</p>
        <p className="mt-1 text-sm text-stone-700">{statusLabel}</p>
      </article>

      <div className="grid gap-4 md:grid-cols-2">
        {paidPlans.map((plan) => {
          const code = plan.code as PaidPlanCode;
          return (
            <article key={plan.code} className="rounded-xl bg-white p-5 ring-1 ring-stone-200">
              <h2 className="text-lg font-semibold text-stone-950">{plan.name}</h2>
              <p className="mt-1 text-sm text-stone-700">{plan.summary}</p>
              <p className="mt-3 text-sm text-stone-800">
                {formatPlanPrice(plan, "EUR")} {plan.cadence}
              </p>
              <p className="text-sm text-stone-800">
                {formatPlanPrice(plan, "NGN")} {plan.cadence}
              </p>
              <div className="mt-4 grid gap-2">
                <Button
                  type="button"
                  className="h-11"
                  disabled={pending !== null}
                  onClick={() => startCheckout(code, "stripe")}
                >
                  {pending === `stripe:${code}` ? "Opening Stripe…" : `Pay ${formatPlanPrice(plan, "EUR")} with Stripe`}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11"
                  disabled={pending !== null}
                  onClick={() => startCheckout(code, "flutterwave")}
                >
                  {pending === `flutterwave:${code}`
                    ? "Opening Flutterwave…"
                    : `Pay ${formatPlanPrice(plan, "NGN")} with Flutterwave`}
                </Button>
              </div>
            </article>
          );
        })}
      </div>
      <p className="text-sm text-stone-600">
        Euro and naira prices are listed amounts. Stripe checks out in EUR. Flutterwave checks out in NGN.
      </p>
    </div>
  );
}
