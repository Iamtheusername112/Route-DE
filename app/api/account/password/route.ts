import { NextResponse } from "next/server";
import { z } from "zod";
import { changeAccountPassword } from "@/lib/account";
import { getSessionUser } from "@/lib/auth";

const requestSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(8).max(200),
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
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid input" }, { status: 400 });
    }

    const result = await changeAccountPassword(
      user.id,
      parsed.data.currentPassword,
      parsed.data.newPassword,
    );

    if (result === "invalid") {
      return NextResponse.json({ ok: false, error: "Current password is incorrect" }, { status: 400 });
    }
    if (result === "same") {
      return NextResponse.json(
        { ok: false, error: "Choose a different password from the one you use now" },
        { status: 400 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
  }
}
