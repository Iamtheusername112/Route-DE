import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { markPaymentFailed, recordPendingFlutterwave, requestOrigin } from "@/lib/billing";
import { planStillActive } from "@/lib/credits";
import { isPaidPlanCode, nairaAmount, paidPlan } from "@/lib/plans";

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

    const secret = process.env.FLUTTERWAVE_SECRET_KEY;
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
    const txRef = `routede_${crypto.randomUUID()}`;
    const origin = requestOrigin(req);
    await recordPendingFlutterwave({ userId: user.id, txRef, planCode });

    let payload: unknown;
    try {
      const response = await fetch("https://api.flutterwave.com/v3/payments", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secret}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          tx_ref: txRef,
          amount: nairaAmount(planCode),
          currency: "NGN",
          redirect_url: `${origin}/billing?provider=flutterwave`,
          customer: { email: user.email, name: user.fullName },
          meta: { userId: user.id, planCode },
          customizations: {
            title: `RouteDE ${plan.name}`,
            description: "RouteDE subscription",
          },
        }),
      });
      payload = await response.json();
      if (!response.ok) {
        await markPaymentFailed(txRef);
        return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
      }
    } catch {
      await markPaymentFailed(txRef);
      return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
    }

    const link =
      payload &&
      typeof payload === "object" &&
      "data" in payload &&
      payload.data &&
      typeof payload.data === "object" &&
      "link" in payload.data &&
      typeof payload.data.link === "string"
        ? payload.data.link
        : "";

    if (!link.startsWith("https://")) {
      await markPaymentFailed(txRef);
      return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
    }

    return NextResponse.json({ ok: true, paymentLink: link, txRef });
  } catch {
    return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
  }
}
