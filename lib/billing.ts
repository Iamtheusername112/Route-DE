import { neon } from "@neondatabase/serverless";
import { getEnv } from "@/lib/env";
import { euroMinor, nairaAmount, type PaidPlanCode } from "@/lib/plans";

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
}): Promise<{ id: string; tier: string; periodEnd: string | null } | null> {
  const map = (row: Record<string, unknown> | undefined) => {
    if (!row || typeof row.id !== "string") return null;
    return {
      id: row.id,
      tier: typeof row.subscription_tier === "string" ? row.subscription_tier : "pro_monthly",
      periodEnd: row.current_period_end ? String(row.current_period_end) : null,
    };
  };

  if (input.subscriptionId) {
    const bySubscription = await sql()`
      SELECT id, subscription_tier, current_period_end
      FROM users
      WHERE provider_subscription_id = ${input.subscriptionId}
      LIMIT 1
    `;
    const match = map(bySubscription[0]);
    if (match) return match;
  }

  if (input.customerId) {
    const byCustomer = await sql()`
      SELECT id, subscription_tier, current_period_end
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
  if (!user) return "ignored";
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
  if (!user) return "ignored";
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
      SELECT $1, 'flutterwave', $2, 'NGN', $3, 'succeeded', $4
      WHERE EXISTS (SELECT 1 FROM users WHERE id = $1)
      ON CONFLICT (reference_id) DO NOTHING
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
