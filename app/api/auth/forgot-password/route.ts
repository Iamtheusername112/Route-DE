import { NextResponse } from "next/server";
import { z } from "zod";
import { requestOrigin } from "@/lib/billing";
import { sendPasswordResetEmail } from "@/lib/mail";
import { issuePasswordReset } from "@/lib/password-reset";

const requestSchema = z.object({
  email: z.string().trim().email().max(254),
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

    if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
      return NextResponse.json(
        { ok: false, error: "Password reset email is not set up yet." },
        { status: 503 },
      );
    }

    const email = parsed.data.email.toLowerCase();
    const token = await issuePasswordReset(email);
    if (!token) {
      return NextResponse.json({ ok: true });
    }

    const link = `${requestOrigin(req)}/reset-password?token=${encodeURIComponent(token)}`;
    const sent = await sendPasswordResetEmail(email, link);
    if (sent !== "sent") {
      return NextResponse.json(
        { ok: false, error: "Could not send the reset email. Try again." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
  }
}
