"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BrandLoader, holdBrandLoader } from "@/components/brand-loader";
import { Button } from "@/components/ui/button";
import type { PaymentNotice } from "@/lib/billing";
import { formatPlanPrice, plans, type PaidPlanCode } from "@/lib/plans";

export function BillingPanel({
  notice,
  noticeKey,
  planName,
  statusLabel,
  activePlanCode,
  activeUntilLabel,
}: {
  notice: PaymentNotice | null;
  noticeKey: string;
  planName: string;
  statusLabel: string;
  activePlanCode: PaidPlanCode | null;
  activeUntilLabel: string | null;
}) {
  const router = useRouter();
  const dismissed = useRef(false);
  const displayed = useRef(false);
  const [pending, setPending] = useState<string | null>(null);
  const [banner, setBanner] = useState<PaymentNotice | null>(null);
  const paidPlans = plans.filter((plan) => plan.code !== "free");

  useEffect(() => {
    if (dismissed.current || !notice || !noticeKey) return;

    const storageKey = `routede-notice:${noticeKey}`;
    const alreadyShown = window.sessionStorage.getItem(storageKey) === "shown";
    if (alreadyShown && !displayed.current) {
      setBanner(null);
      toast.dismiss();
    } else {
      if (!alreadyShown) {
        window.sessionStorage.setItem(storageKey, "shown");
        if (notice.tone === "success") toast.success(notice.title, { description: notice.body });
        else if (notice.tone === "error") toast.error(notice.title, { description: notice.body });
        else toast.message(notice.title, { description: notice.body });
      }
      displayed.current = true;
      setBanner(notice);
    }

    if (window.location.search) {
      router.replace("/billing", { scroll: false });
    }
  }, [notice, noticeKey, router]);

  async function startCheckout(planCode: PaidPlanCode, provider: "stripe" | "flutterwave") {
    const key = `${provider}:${planCode}`;
    dismissed.current = true;
    setBanner(null);
    toast.dismiss();
    const started = Date.now();
    let leave = false;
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
      leave = true;
      await holdBrandLoader(started);
      window.location.assign(url);
    } catch {
      toast.error("Could not start checkout");
    } finally {
      if (!leave) {
        await holdBrandLoader(started);
        setPending(null);
      }
    }
  }

  const noticeClass =
    banner?.tone === "success"
      ? "bg-emerald-50 ring-emerald-200"
      : banner?.tone === "error"
        ? "bg-red-50 ring-red-200"
        : "bg-stone-100 ring-stone-200";

  return (
    <div className="grid gap-6">
      {pending ? <BrandLoader label="Opening checkout" /> : null}
      {banner ? (
        <article role="status" className={`rounded-xl p-5 ring-1 ${noticeClass}`}>
          <h2 className="text-lg font-semibold text-stone-950">{banner.title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-stone-700">{banner.body}</p>
        </article>
      ) : null}
      <article className="rounded-xl bg-white p-5 ring-1 ring-stone-200">
        <h2 className="text-sm font-medium text-stone-700">Current plan</h2>
        <p className="mt-2 text-2xl font-semibold text-[#0F5132]">{planName}</p>
        <p className="mt-1 text-sm text-stone-700">{statusLabel}</p>
      </article>

      <div className="grid gap-4 md:grid-cols-2">
        {paidPlans.map((plan) => {
          const code = plan.code as PaidPlanCode;
          const current = activePlanCode === code;
          return (
            <article id={`plan-${code}`} key={plan.code} className="rounded-xl bg-white p-5 ring-1 ring-stone-200">
              <h2 className="text-lg font-semibold text-stone-950">{plan.name}</h2>
              <p className="mt-1 text-sm text-stone-700">{plan.summary}</p>
              <p className="mt-3 text-sm text-stone-800">
                {formatPlanPrice(plan, "EUR")} {plan.cadence}
              </p>
              <p className="text-sm text-stone-800">
                {formatPlanPrice(plan, "NGN")} {plan.cadence}
              </p>
              {current ? (
                <p className="mt-4 text-sm leading-relaxed text-stone-700">
                  This plan is active{activeUntilLabel ? ` until ${activeUntilLabel}` : ""}. You can pay for it again after that date.
                </p>
              ) : null}
              <div className="mt-4 grid gap-3">
                <div>
                  <Button
                    type="button"
                    className="h-11 w-full"
                    disabled={pending !== null || current}
                    onClick={() => startCheckout(code, "stripe")}
                  >
                    {pending === `stripe:${code}` ? "Opening checkout…" : `Pay ${formatPlanPrice(plan, "EUR")}`}
                  </Button>
                  <p className="mt-1 text-center text-xs text-stone-600">Charged in euros through Stripe.</p>
                </div>
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 w-full"
                    disabled={pending !== null || current}
                    onClick={() => startCheckout(code, "flutterwave")}
                  >
                    {pending === `flutterwave:${code}` ? "Opening checkout…" : `Pay ${formatPlanPrice(plan, "NGN")}`}
                  </Button>
                  <p className="mt-1 text-center text-xs text-stone-600">Charged in naira through Flutterwave.</p>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <p className="text-sm text-stone-600">The amounts above are the listed prices for each plan.</p>
    </div>
  );
}
