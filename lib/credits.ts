import { and, eq, lt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";

const CYCLE_MS = 30 * 24 * 60 * 60 * 1000;
const FREE_LIMIT = 2;
const PAID_LIMIT = 250;

export const FREE_AI_LIMIT_ERROR = "Free AI limit reached. Upgrade to unlock more drills.";
export const PAID_AI_LIMIT_ERROR = "Monthly AI limit reached. Your credits reset next cycle.";

export type CreditSnapshot = {
  used: number;
  limit: number;
  active: boolean;
  creditsResetAt: Date;
};

export function planStillActive(
  user: { subscriptionStatus: string; currentPeriodEnd: Date | null; subscriptionTier: string },
  planCode: string,
  now = new Date(),
): boolean {
  return subscriptionIsActive(user, now) && user.subscriptionTier === planCode;
}

export function subscriptionIsActive(
  user: { subscriptionStatus: string; currentPeriodEnd: Date | null },
  now = new Date(),
): boolean {
  return (
    user.subscriptionStatus === "active" &&
    user.currentPeriodEnd !== null &&
    user.currentPeriodEnd.getTime() > now.getTime()
  );
}

export async function syncAiCredits(userId: string): Promise<CreditSnapshot | null> {
  const db = getDb();
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return null;

  const now = new Date();
  const active = subscriptionIsActive(user, now);
  let used = user.aiCreditsUsedThisMonth;
  let creditsResetAt = user.creditsResetAt;

  if (active && now.getTime() > creditsResetAt.getTime()) {
    let next = creditsResetAt.getTime();
    while (next <= now.getTime()) next += CYCLE_MS;
    creditsResetAt = new Date(next);
    used = 0;
    await db
      .update(users)
      .set({ aiCreditsUsedThisMonth: 0, creditsResetAt })
      .where(eq(users.id, userId));
  }

  return {
    used,
    limit: active ? PAID_LIMIT : FREE_LIMIT,
    active,
    creditsResetAt,
  };
}

export type CreditReservation =
  | { ok: true }
  | { ok: false; status: 403 | 429; error: string };

export async function reserveAiCredit(userId: string): Promise<CreditReservation> {
  const snapshot = await syncAiCredits(userId);
  if (!snapshot) {
    return { ok: false, status: 403, error: FREE_AI_LIMIT_ERROR };
  }
  if (snapshot.used >= snapshot.limit) {
    return snapshot.active
      ? { ok: false, status: 429, error: PAID_AI_LIMIT_ERROR }
      : { ok: false, status: 403, error: FREE_AI_LIMIT_ERROR };
  }

  const updated = await getDb()
    .update(users)
    .set({ aiCreditsUsedThisMonth: sql`${users.aiCreditsUsedThisMonth} + 1` })
    .where(and(eq(users.id, userId), lt(users.aiCreditsUsedThisMonth, snapshot.limit)))
    .returning({ used: users.aiCreditsUsedThisMonth });

  if (updated.length === 0) {
    return snapshot.active
      ? { ok: false, status: 429, error: PAID_AI_LIMIT_ERROR }
      : { ok: false, status: 403, error: FREE_AI_LIMIT_ERROR };
  }

  return { ok: true };
}

export async function releaseAiCredit(userId: string): Promise<void> {
  await getDb()
    .update(users)
    .set({
      aiCreditsUsedThisMonth: sql`GREATEST(${users.aiCreditsUsedThisMonth} - 1, 0)`,
    })
    .where(eq(users.id, userId));
}
