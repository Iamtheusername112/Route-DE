import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { users } from "../db/schema";
import { getEnv } from "./env";

const SESSION_COOKIE = "routede_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

export type SessionUser = {
  id: string;
  fullName: string;
  email: string;
  pathway: string;
  germanLevel: string;
  subscriptionStatus: string;
  subscriptionTier: string;
  paymentProvider: string | null;
  providerCustomerId: string | null;
  providerSubscriptionId: string | null;
  currentPeriodEnd: Date | null;
  aiCreditsUsedThisMonth: number;
  creditsResetAt: Date;
  createdAt: Date;
};

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const separator = stored.indexOf(":");
  if (separator <= 0) return false;

  const salt = Buffer.from(stored.slice(0, separator), "hex");
  const expected = Buffer.from(stored.slice(separator + 1), "hex");
  if (salt.length === 0 || expected.length === 0) return false;

  const actual = scryptSync(password, salt, expected.length);
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

let dummyPasswordHash: string | undefined;

export function getDummyPasswordHash(): string {
  dummyPasswordHash ??= hashPassword("routede-timing-pad");
  return dummyPasswordHash;
}

function signSession(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ userId, exp: Date.now() + SESSION_TTL_MS }),
    "utf8",
  ).toString("base64url");
  const signature = createHmac("sha256", getEnv().AUTH_SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

function readSession(token: string): { userId: string } | null {
  try {
    const separator = token.lastIndexOf(".");
    if (separator <= 0) return null;

    const payload = token.slice(0, separator);
    const signature = token.slice(separator + 1);
    const expected = createHmac("sha256", getEnv().AUTH_SECRET)
      .update(payload)
      .digest("base64url");

    const actualBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expected);
    if (
      actualBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(actualBuffer, expectedBuffer)
    ) {
      return null;
    }

    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      userId?: unknown;
      exp?: unknown;
    };

    if (typeof parsed.userId !== "string" || parsed.userId.length === 0) return null;
    if (typeof parsed.exp !== "number" || parsed.exp <= Date.now()) return null;
    return { userId: parsed.userId };
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, signSession(userId), {
    ...cookieOptions(),
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", {
    ...cookieOptions(),
    maxAge: 0,
  });
}

export async function getSessionUser(): Promise<SessionUser | null> {
  let session: { userId: string } | null = null;

  try {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    if (!token) return null;
    session = readSession(token);
  } catch {
    return null;
  }

  if (!session) return null;

  const [user] = await getDb()
    .select()
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  if (!user) return null;

  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    pathway: user.pathway,
    germanLevel: user.germanLevel,
    subscriptionStatus: user.subscriptionStatus,
    subscriptionTier: user.subscriptionTier,
    paymentProvider: user.paymentProvider,
    providerCustomerId: user.providerCustomerId,
    providerSubscriptionId: user.providerSubscriptionId,
    currentPeriodEnd: user.currentPeriodEnd,
    aiCreditsUsedThisMonth: user.aiCreditsUsedThisMonth,
    creditsResetAt: user.creditsResetAt,
    createdAt: user.createdAt,
  };
}
