import { NextResponse } from "next/server";
import { z } from "zod";
import { setSessionCookie } from "@/lib/auth";
import { consumePasswordReset } from "@/lib/password-reset";

const requestSchema = z.object({
  token: z.string().trim().min(32).max(200),
  password: z.string().min(8).max(200),
});

export async function POST(req: Request) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ ok: false, error: "Invalid input" }, { status: 400 });
    }

    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid input" }, { status: 400 });
    }

    const userId = await consumePasswordReset(parsed.data.token, parsed.data.password);
    if (!userId) {
      return NextResponse.json(
        { ok: false, error: "This reset link has expired. Request a new one." },
        { status: 400 },
      );
    }

    await setSessionCookie(userId);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
  }
}
