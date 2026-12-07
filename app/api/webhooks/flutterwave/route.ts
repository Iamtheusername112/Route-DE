import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { applyFlutterwaveCharge } from "@/lib/billing";
import { nairaAmount, type PaidPlanCode } from "@/lib/plans";

function hashesMatch(provided: string, expected: string): boolean {
  const left = Buffer.from(provided);
  const right = Buffer.from(expected);
  if (left.length !== right.length || left.length === 0) return false;
  return timingSafeEqual(left, right);
}

export async function POST(req: Request) {
  try {
    const expected = process.env.FLUTTERWAVE_SECRET_HASH ?? "";
    const secret = process.env.FLUTTERWAVE_SECRET_KEY ?? "";
    const provided = req.headers.get("verif-hash") ?? "";
    if (!expected || !hashesMatch(provided, expected)) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    let payload: unknown;
    try {
      payload = await req.json();
    } catch {
      return NextResponse.json({ ok: false, error: "Invalid input" }, { status: 400 });
    }

    const event = payload && typeof payload === "object" && "event" in payload ? payload.event : undefined;
    const data =
      payload && typeof payload === "object" && "data" in payload && payload.data && typeof payload.data === "object"
        ? payload.data
        : null;

    if (event !== "charge.completed" || !data || !("status" in data) || data.status !== "successful") {
      return NextResponse.json({ ok: true });
    }

    if (!secret || !("id" in data) || data.id === undefined || data.id === null) {
      return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
    }

    const meta =
      "meta" in data && data.meta && typeof data.meta === "object" ? data.meta : {};
    const planCode: PaidPlanCode =
      "planCode" in meta && meta.planCode === "sprint_quarterly" ? "sprint_quarterly" : "pro_monthly";
    const expectedAmount = nairaAmount(planCode);

    let verified: unknown;
    try {
      const response = await fetch(
        `https://api.flutterwave.com/v3/transactions/${encodeURIComponent(String(data.id))}/verify`,
        { headers: { Authorization: `Bearer ${secret}` } },
      );
      verified = await response.json();
      if (!response.ok) {
        return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
      }
    } catch {
      return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
    }

    const verifiedData =
      verified && typeof verified === "object" && "data" in verified && verified.data && typeof verified.data === "object"
        ? verified.data
        : null;
    const verifiedStatus = verifiedData && "status" in verifiedData ? verifiedData.status : "";
    const verifiedCurrency = verifiedData && "currency" in verifiedData ? verifiedData.currency : "";
    const verifiedAmount = verifiedData && "amount" in verifiedData ? Number(verifiedData.amount) : Number.NaN;

    if (verifiedStatus !== "successful" || verifiedCurrency !== "NGN" || verifiedAmount < expectedAmount) {
      return NextResponse.json({ ok: false, error: "Payment could not be verified" }, { status: 400 });
    }

    const txRef = "tx_ref" in data ? String(data.tx_ref ?? "") : "";
    if (!txRef) {
      return NextResponse.json({ ok: false, error: "Invalid input" }, { status: 400 });
    }

    const userId = "userId" in meta && typeof meta.userId === "string" ? meta.userId : "";
    if (!userId) return NextResponse.json({ ok: true });

    const result = await applyFlutterwaveCharge({ txRef, userId, planCode });
    if (result === "duplicate") {
      return NextResponse.json({ ok: true, duplicate: true });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
  }
}
