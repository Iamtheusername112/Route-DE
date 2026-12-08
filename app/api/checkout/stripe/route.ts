import { NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { requestOrigin } from "@/lib/billing";
import { planStillActive } from "@/lib/credits";
import { euroMinor, isPaidPlanCode, paidPlan } from "@/lib/plans";

const requestSchema = z.object({
  planCode: z.enum(["pro_monthly", "sprint_quarterly"]),
});

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ ok: false, error: "Invalid input" }, { status: 400 });
    }

    const parsed = requestSchema.safeParse(body);
    if (!parsed.success || !isPaidPlanCode(parsed.data.planCode)) {
      return NextResponse.json({ ok: false, error: "Invalid input" }, { status: 400 });
    }

    const secret = process.env.STRIPE_SECRET_KEY;
    if (!secret) {
      return NextResponse.json({ ok: false, error: "Billing is not configured" }, { status: 500 });
    }

    const planCode = parsed.data.planCode;
    if (planStillActive(user, planCode)) {
      return NextResponse.json(
        {
          ok: false,
          error: "This plan is already active. You can subscribe to it again after the current period ends.",
        },
        { status: 409 },
      );
    }
    const plan = paidPlan(planCode);
    const origin = requestOrigin(req);
    const stripe = new Stripe(secret);
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: euroMinor(planCode),
            recurring: {
              interval: "month",
              interval_count: planCode === "sprint_quarterly" ? 3 : 1,
            },
            product_data: { name: `RouteDE ${plan.name}` },
          },
        },
      ],
      success_url: `${origin}/billing?provider=stripe&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/billing?checkout=cancel`,
      client_reference_id: user.id,
      metadata: { userId: user.id, planCode },
      subscription_data: { metadata: { userId: user.id, planCode } },
      ...(user.paymentProvider === "stripe" && user.providerCustomerId
        ? { customer: user.providerCustomerId }
        : { customer_email: user.email }),
    });

    if (!session.url) {
      return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
    }

    return NextResponse.json({ ok: true, checkoutUrl: session.url });
  } catch {
    return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
  }
}
