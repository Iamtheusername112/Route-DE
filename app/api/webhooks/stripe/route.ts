import { NextResponse } from "next/server";
import Stripe from "stripe";
import {
  applyCheckoutCompleted,
  applyInvoicePaid,
  applySubscriptionDeleted,
  stripeId,
  type ApplyResult,
} from "@/lib/billing";
import { isPaidPlanCode } from "@/lib/plans";

function jsonFor(result: ApplyResult) {
  if (result === "duplicate") {
    return NextResponse.json({ ok: true, duplicate: true });
  }
  return NextResponse.json({ ok: true });
}

function invoiceSubscriptionId(invoice: Stripe.Invoice): string {
  const record = invoice as Stripe.Invoice & {
    subscription?: unknown;
    parent?: { subscription_details?: { subscription?: unknown } | null } | null;
  };
  return stripeId(record.subscription) || stripeId(record.parent?.subscription_details?.subscription);
}

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("stripe-signature");
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!signature || !webhookSecret || !secretKey) {
      return NextResponse.json({ ok: false, error: "Invalid signature" }, { status: 400 });
    }

    let event: Stripe.Event;
    try {
      event = Stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } catch {
      return NextResponse.json({ ok: false, error: "Invalid signature" }, { status: 400 });
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId ?? "";
      const planCode = session.metadata?.planCode ?? "";
      if (!userId || !isPaidPlanCode(planCode)) return NextResponse.json({ ok: true });
      const result = await applyCheckoutCompleted({
        eventId: event.id,
        userId,
        planCode,
        customerId: stripeId(session.customer),
        subscriptionId: stripeId(session.subscription),
        amountMinor: session.amount_total ?? 0,
      });
      return jsonFor(result);
    }

    if (event.type === "invoice.paid") {
      const invoice = event.data.object as Stripe.Invoice;
      const currency = (invoice.currency ?? "").toUpperCase() === "NGN" ? "NGN" : "EUR";
      const result = await applyInvoicePaid({
        eventId: event.id,
        customerId: stripeId(invoice.customer),
        subscriptionId: invoiceSubscriptionId(invoice),
        amountMinor: invoice.amount_paid ?? 0,
        currency,
      });
      return jsonFor(result);
    }

    if (event.type === "customer.subscription.deleted") {
      const subscription = event.data.object as Stripe.Subscription;
      const result = await applySubscriptionDeleted({
        eventId: event.id,
        customerId: stripeId(subscription.customer),
        subscriptionId: subscription.id,
      });
      return jsonFor(result);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
  }
}
