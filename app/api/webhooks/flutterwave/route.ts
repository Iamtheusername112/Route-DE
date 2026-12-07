import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { confirmFlutterwaveCharge } from "@/lib/billing";

function hashesMatch(provided: string, expected: string): boolean {
  const left = Buffer.from(provided);
  const right = Buffer.from(expected);
  if (left.length !== right.length || left.length === 0) return false;
  return timingSafeEqual(left, right);
}

export async function POST(req: Request) {
  try {
    const expected = process.env.FLUTTERWAVE_SECRET_HASH ?? "";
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
        ? (payload.data as Record<string, unknown>)
        : null;

    if (event !== "charge.completed" || !data || data.status !== "successful") {
      return NextResponse.json({ ok: true });
    }

    const transactionId = data.id === undefined || data.id === null ? "" : String(data.id);
    const txRef = typeof data.tx_ref === "string" ? data.tx_ref : "";
    if (!transactionId && !txRef) {
      return NextResponse.json({ ok: false, error: "Invalid input" }, { status: 400 });
    }

    const result = await confirmFlutterwaveCharge({
      transactionId: transactionId || undefined,
      txRef: txRef || undefined,
    });
    if (result.httpStatus >= 400) {
      return NextResponse.json({ ok: false, error: "Payment could not be verified" }, { status: result.httpStatus });
    }
    return NextResponse.json({ ok: true, duplicate: result.duplicate });
  } catch {
    return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
  }
}
