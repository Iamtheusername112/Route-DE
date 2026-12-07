import { neon } from "@neondatabase/serverless";
import Stripe from "stripe";
import { getEnv } from "@/lib/env";
import { euroMinor, formatPlanPrice, isPaidPlanCode, nairaAmount, paidPlan, type PaidPlanCode } from "@/lib/plans";

const DAY_MS = 24 * 60 * 60 * 1000;

export type ApplyResult = "applied" | "duplicate" | "ignored";

function sql() {
  return neon(getEnv().DATABASE_URL);
}

export function requestOrigin(req: Request): string {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") ?? "http";
  if (!host) return "http://localhost:3000";
  return `${proto}://${host}`;
}

export function periodMs(planCode: PaidPlanCode): number {
  return (planCode === "sprint_quarterly" ? 90 : 30) * DAY_MS;
}

export function stripeId(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "id" in value) {
    const id = (value as { id?: unknown }).id;
    if (typeof id === "string") return id;
  }
  return "";
}

async function resultAfterClaim(referenceId: string, updated: unknown[]): Promise<ApplyResult> {
  if (updated.length > 0) return "applied";
  const existing = await sql()`
    SELECT status FROM payment_transactions WHERE reference_id = ${referenceId} LIMIT 1
  `;
  return existing[0]?.status === "succeeded" ? "duplicate" : "ignored";
}

export async function applyCheckoutCompleted(input: {
  eventId: string;
  userId: string;
  planCode: PaidPlanCode;
  customerId: string;
  subscriptionId: string;
  amountMinor: number;
}): Promise<ApplyResult> {
  const amount = input.amountMinor > 0 ? input.amountMinor : euroMinor(input.planCode);
  const periodEnd = new Date(Date.now() + periodMs(input.planCode)).toISOString();
  const rows = await sql().query(
    `WITH claim AS (
      INSERT INTO payment_transactions (
        user_id, provider, reference_id, currency, amount_minor, status, plan_code
      )
      SELECT $1, 'stripe', $2, 'EUR', $3, 'succeeded', $4
      WHERE EXISTS (SELECT 1 FROM users WHERE id = $1)
      ON CONFLICT (reference_id) DO NOTHING
      RETURNING id
    )
    UPDATE users SET
      subscription_status = 'active',
      subscription_tier = $4,
      payment_provider = 'stripe',
      provider_customer_id = $5,
      provider_subscription_id = $6,
      current_period_end = CAST($7 AS timestamptz)
    WHERE id = $1 AND EXISTS (SELECT 1 FROM claim)
    RETURNING id`,
    [input.userId, input.eventId, amount, input.planCode, input.customerId, input.subscriptionId, periodEnd],
  );
  return resultAfterClaim(input.eventId, rows);
}

export async function findSubscriber(input: {
  customerId: string;
  subscriptionId: string;
}): Promise<{ id: string; tier: string; periodEnd: string | null; paymentProvider: string | null } | null> {
  const map = (row: Record<string, unknown> | undefined) => {
    if (!row || typeof row.id !== "string") return null;
    return {
      id: row.id,
      tier: typeof row.subscription_tier === "string" ? row.subscription_tier : "pro_monthly",
      periodEnd: row.current_period_end ? String(row.current_period_end) : null,
      paymentProvider: typeof row.payment_provider === "string" ? row.payment_provider : null,
    };
  };

  if (input.subscriptionId) {
    const bySubscription = await sql()`
      SELECT id, subscription_tier, payment_provider, current_period_end
      FROM users
      WHERE provider_subscription_id = ${input.subscriptionId}
      LIMIT 1
    `;
    const match = map(bySubscription[0]);
    if (match) return match;
  }

  if (input.customerId) {
    const byCustomer = await sql()`
      SELECT id, subscription_tier, payment_provider, current_period_end
      FROM users
      WHERE provider_customer_id = ${input.customerId}
      LIMIT 1
    `;
    return map(byCustomer[0]);
  }

  return null;
}

export async function applyInvoicePaid(input: {
  eventId: string;
  customerId: string;
  subscriptionId: string;
  amountMinor: number;
  currency: "EUR" | "NGN";
}): Promise<ApplyResult> {
  const user = await findSubscriber(input);
  if (!user || user.paymentProvider !== "stripe") return "ignored";
  const planCode: PaidPlanCode = user.tier === "sprint_quarterly" ? "sprint_quarterly" : "pro_monthly";
  const existingEnd = user.periodEnd ? new Date(user.periodEnd).getTime() : 0;
  const nextEnd = new Date(Math.max(Date.now(), Number.isFinite(existingEnd) ? existingEnd : 0) + 30 * DAY_MS).toISOString();
  const rows = await sql().query(
    `WITH claim AS (
      INSERT INTO payment_transactions (
        user_id, provider, reference_id, currency, amount_minor, status, plan_code
      )
      SELECT $1, 'stripe', $2, $3, $4, 'succeeded', $5
      WHERE EXISTS (SELECT 1 FROM users WHERE id = $1)
      ON CONFLICT (reference_id) DO NOTHING
      RETURNING id
    )
    UPDATE users SET
      subscription_status = 'active',
      current_period_end = CAST($6 AS timestamptz)
    WHERE id = $1 AND EXISTS (SELECT 1 FROM claim)
    RETURNING id`,
    [user.id, input.eventId, input.currency, input.amountMinor, planCode, nextEnd],
  );
  return resultAfterClaim(input.eventId, rows);
}

export async function applySubscriptionDeleted(input: {
  eventId: string;
  customerId: string;
  subscriptionId: string;
}): Promise<ApplyResult> {
  const user = await findSubscriber(input);
  if (!user || user.paymentProvider !== "stripe") return "ignored";
  const planCode: PaidPlanCode = user.tier === "sprint_quarterly" ? "sprint_quarterly" : "pro_monthly";
  const rows = await sql().query(
    `WITH claim AS (
      INSERT INTO payment_transactions (
        user_id, provider, reference_id, currency, amount_minor, status, plan_code
      )
      SELECT $1, 'stripe', $2, 'EUR', 0, 'succeeded', $3
      WHERE EXISTS (SELECT 1 FROM users WHERE id = $1)
      ON CONFLICT (reference_id) DO NOTHING
      RETURNING id
    )
    UPDATE users SET subscription_status = 'canceled'
    WHERE id = $1 AND EXISTS (SELECT 1 FROM claim)
    RETURNING id`,
    [user.id, input.eventId, planCode],
  );
  return resultAfterClaim(input.eventId, rows);
}

export async function recordPendingFlutterwave(input: {
  userId: string;
  txRef: string;
  planCode: PaidPlanCode;
}): Promise<void> {
  await sql()`
    INSERT INTO payment_transactions (
      user_id, provider, reference_id, currency, amount_minor, status, plan_code
    ) VALUES (
      ${input.userId},
      'flutterwave',
      ${input.txRef},
      'NGN',
      ${nairaAmount(input.planCode) * 100},
      'pending',
      ${input.planCode}
    )
    ON CONFLICT (reference_id) DO NOTHING
  `;
}

export async function markPaymentFailed(referenceId: string): Promise<void> {
  await sql()`
    UPDATE payment_transactions
    SET status = 'failed'
    WHERE reference_id = ${referenceId} AND status = 'pending'
  `;
}

export async function applyFlutterwaveCharge(input: {
  txRef: string;
  userId: string;
  planCode: PaidPlanCode;
}): Promise<ApplyResult> {
  const periodEnd = new Date(Date.now() + periodMs(input.planCode)).toISOString();
  const rows = await sql().query(
    `WITH claim AS (
      INSERT INTO payment_transactions (
        user_id, provider, reference_id, currency, amount_minor, status, plan_code
      )
      VALUES ($1, 'flutterwave', $2, 'NGN', $3, 'succeeded', $4)
      ON CONFLICT (reference_id) DO UPDATE
        SET status = 'succeeded',
            user_id = EXCLUDED.user_id,
            amount_minor = EXCLUDED.amount_minor,
            plan_code = EXCLUDED.plan_code
        WHERE payment_transactions.provider = 'flutterwave'
          AND payment_transactions.status = 'pending'
      RETURNING id
    )
    UPDATE users SET
      subscription_status = 'active',
      subscription_tier = $4,
      payment_provider = 'flutterwave',
      current_period_end = CAST($5 AS timestamptz)
    WHERE id = $1 AND EXISTS (SELECT 1 FROM claim)
    RETURNING id`,
    [input.userId, input.txRef, nairaAmount(input.planCode) * 100, input.planCode, periodEnd],
  );
  return resultAfterClaim(input.txRef, rows);
}

type FlutterwaveVerified = {
  txRef: string;
  status: string;
  currency: string;
  amount: number;
  userId: string;
  planCode: string;
};

function readMeta(value: unknown): { userId: string; planCode: string } {
  if (!value || typeof value !== "object") return { userId: "", planCode: "" };
  const record = value as Record<string, unknown>;
  return {
    userId: typeof record.userId === "string" ? record.userId : "",
    planCode: typeof record.planCode === "string" ? record.planCode : "",
  };
}

function readVerifiedCharge(payload: unknown): FlutterwaveVerified | null {
  if (!payload || typeof payload !== "object" || !("data" in payload)) return null;
  const data = payload.data;
  if (!data || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;
  const txRef = typeof record.tx_ref === "string" ? record.tx_ref : "";
  if (!txRef) return null;
  const meta = readMeta(record.meta);
  return {
    txRef,
    status: typeof record.status === "string" ? record.status : "",
    currency: typeof record.currency === "string" ? record.currency : "",
    amount: Number(record.amount),
    userId: meta.userId,
    planCode: meta.planCode,
  };
}

async function fetchFlutterwaveCharge(input: {
  txRef?: string;
  transactionId?: string;
}): Promise<FlutterwaveVerified | null> {
  const secret = process.env.FLUTTERWAVE_SECRET_KEY ?? "";
  if (!secret) return null;
  const url = input.transactionId
    ? `https://api.flutterwave.com/v3/transactions/${encodeURIComponent(input.transactionId)}/verify`
    : `https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(input.txRef ?? "")}`;
  const response = await fetch(url, { headers: { Authorization: `Bearer ${secret}` } });
  if (!response.ok) return null;
  return readVerifiedCharge(await response.json());
}

async function pendingFlutterwave(txRef: string): Promise<{ userId: string; planCode: string } | null> {
  const rows = await sql()`
    SELECT user_id, plan_code
    FROM payment_transactions
    WHERE reference_id = ${txRef} AND provider = 'flutterwave'
    LIMIT 1
  `;
  const row = rows[0];
  if (!row || typeof row.user_id !== "string" || typeof row.plan_code !== "string") return null;
  return { userId: row.user_id, planCode: row.plan_code };
}

async function billingSnapshot(userId: string): Promise<{ planCode: PaidPlanCode; periodEnd: string } | null> {
  const rows = await sql()`
    SELECT subscription_tier, current_period_end
    FROM users
    WHERE id = ${userId}
    LIMIT 1
  `;
  const row = rows[0];
  const tier = typeof row?.subscription_tier === "string" ? row.subscription_tier : "";
  if (!isPaidPlanCode(tier) || !row?.current_period_end) return null;
  return { planCode: tier, periodEnd: String(row.current_period_end) };
}

export type PaymentNotice = {
  tone: "success" | "error" | "info";
  title: string;
  body: string;
};

function formatDay(value: string): string {
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function successNotice(input: {
  provider: "Flutterwave" | "Stripe";
  planCode: PaidPlanCode;
  periodEnd: string;
}): PaymentNotice {
  const plan = paidPlan(input.planCode);
  const price = input.provider === "Flutterwave" ? formatPlanPrice(plan, "NGN") : formatPlanPrice(plan, "EUR");
  return {
    tone: "success",
    title: "Payment confirmed",
    body: `${plan.name} is active until ${formatDay(input.periodEnd)}. ${input.provider} received ${price}.`,
  };
}

export async function confirmFlutterwaveCharge(input: {
  txRef?: string;
  transactionId?: string;
  actorUserId?: string;
}): Promise<{ notice: PaymentNotice; httpStatus: number; duplicate: boolean }> {
  let verified: FlutterwaveVerified | null = null;
  try {
    verified = await fetchFlutterwaveCharge(input);
  } catch {
    return {
      httpStatus: 500,
      duplicate: false,
      notice: {
        tone: "error",
        title: "Payment not confirmed yet",
        body: "Flutterwave could not be reached. Refresh this page. If money left the account, the plan updates once the payment is verified.",
      },
    };
  }

  if (!verified) {
    return {
      httpStatus: 400,
      duplicate: false,
      notice: {
        tone: "error",
        title: "Payment could not be verified",
        body: "Flutterwave did not return this transaction. Your plan is unchanged.",
      },
    };
  }

  if (verified.status === "cancelled" || verified.status === "canceled") {
    await markPaymentFailed(verified.txRef);
    return {
      httpStatus: 200,
      duplicate: false,
      notice: {
        tone: "info",
        title: "Checkout canceled",
        body: "No payment was taken. Your plan is unchanged.",
      },
    };
  }

  if (verified.status !== "successful") {
    if (verified.status === "failed") await markPaymentFailed(verified.txRef);
    return {
      httpStatus: verified.status === "failed" ? 200 : 202,
      duplicate: false,
      notice: {
        tone: verified.status === "failed" ? "error" : "info",
        title: verified.status === "failed" ? "Payment failed" : "Payment still processing",
        body:
          verified.status === "failed"
            ? "Flutterwave did not complete this payment. Your plan is unchanged."
            : "Flutterwave is still processing this payment. Refresh this page in a moment.",
      },
    };
  }

  const pending = await pendingFlutterwave(verified.txRef);
  const userId = pending?.userId || verified.userId;
  const planCode = isPaidPlanCode(pending?.planCode ?? "")
    ? (pending?.planCode as PaidPlanCode)
    : isPaidPlanCode(verified.planCode)
      ? verified.planCode
      : verified.amount >= nairaAmount("sprint_quarterly")
        ? "sprint_quarterly"
        : "pro_monthly";

  if (!userId) {
    return {
      httpStatus: 200,
      duplicate: false,
      notice: {
        tone: "error",
        title: "Payment could not be matched",
        body: "Flutterwave received the money, but it was not tied to an account. Contact support with the payment email.",
      },
    };
  }

  if (input.actorUserId && input.actorUserId !== userId) {
    return {
      httpStatus: 403,
      duplicate: false,
      notice: {
        tone: "error",
        title: "Payment could not be matched",
        body: "This payment belongs to a different account.",
      },
    };
  }

  if (verified.currency !== "NGN" || !Number.isFinite(verified.amount) || verified.amount < nairaAmount(planCode)) {
    return {
      httpStatus: 400,
      duplicate: false,
      notice: {
        tone: "error",
        title: "Payment could not be verified",
        body: "The amount Flutterwave reported does not match the plan. Your plan is unchanged.",
      },
    };
  }

  const result = await applyFlutterwaveCharge({ txRef: verified.txRef, userId, planCode });
  const snapshot = await billingSnapshot(userId);
  if (!snapshot) {
    return {
      httpStatus: 500,
      duplicate: false,
      notice: {
        tone: "error",
        title: "Payment not confirmed yet",
        body: "The payment was received, but the plan could not be updated. Refresh this page.",
      },
    };
  }

  return {
    httpStatus: 200,
    duplicate: result === "duplicate",
    notice: successNotice({ provider: "Flutterwave", planCode: snapshot.planCode, periodEnd: snapshot.periodEnd }),
  };
}

export async function confirmStripeCheckout(input: {
  userId: string;
  sessionId: string;
}): Promise<PaymentNotice> {
  const secret = process.env.STRIPE_SECRET_KEY ?? "";
  if (!secret || !input.sessionId) {
    return {
      tone: "error",
      title: "Payment could not be verified",
      body: "Stripe did not return a checkout session. Your plan is unchanged.",
    };
  }

  let session: Stripe.Checkout.Session;
  try {
    session = await new Stripe(secret).checkout.sessions.retrieve(input.sessionId);
  } catch {
    return {
      tone: "error",
      title: "Payment could not be verified",
      body: "Stripe could not be reached. Refresh this page. If the card was charged, the plan updates once Stripe confirms it.",
    };
  }

  if (session.metadata?.userId !== input.userId) {
    return {
      tone: "error",
      title: "Payment could not be matched",
      body: "This checkout belongs to a different account.",
    };
  }

  const planCode = session.metadata?.planCode ?? "";
  if (!isPaidPlanCode(planCode)) {
    return {
      tone: "error",
      title: "Payment could not be verified",
      body: "Stripe did not name a RouteDE plan. Your plan is unchanged.",
    };
  }

  if (session.status === "expired") {
    return {
      tone: "info",
      title: "Checkout expired",
      body: "No payment was taken. Your plan is unchanged.",
    };
  }

  if (session.payment_status !== "paid" && session.status !== "complete") {
    return {
      tone: "info",
      title: "Payment still processing",
      body: "Stripe has not confirmed this payment yet. Refresh this page in a moment.",
    };
  }

  await applyCheckoutCompleted({
    eventId: `stripe_session_${session.id}`,
    userId: input.userId,
    planCode,
    customerId: stripeId(session.customer),
    subscriptionId: stripeId(session.subscription),
    amountMinor: session.amount_total ?? 0,
  });
  const snapshot = await billingSnapshot(input.userId);
  if (!snapshot) {
    return {
      tone: "error",
      title: "Payment not confirmed yet",
      body: "Stripe received the payment, but the plan could not be updated. Refresh this page.",
    };
  }
  return successNotice({ provider: "Stripe", planCode: snapshot.planCode, periodEnd: snapshot.periodEnd });
}
