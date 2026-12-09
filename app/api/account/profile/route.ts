import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { updateAccountProfile } from "@/lib/account";

const requestSchema = z.object({
  pathway: z.enum(["ausbildung", "anerkennung", "chancenkarte", "study"]),
  germanLevel: z.enum(["A1", "A2", "B1", "B2"]),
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

    await updateAccountProfile(
      user.id,
      user.pathway,
      parsed.data.pathway,
      parsed.data.germanLevel,
    );

    return NextResponse.json({
      ok: true,
      pathway: parsed.data.pathway,
      germanLevel: parsed.data.germanLevel,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
  }
}
