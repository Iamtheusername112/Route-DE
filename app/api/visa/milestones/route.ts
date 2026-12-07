import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { visaMilestones } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

const requestSchema = z.object({
  id: z.number().int().positive(),
  completed: z.boolean(),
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

    const updated = await getDb()
      .update(visaMilestones)
      .set({ completed: parsed.data.completed, updatedAt: new Date() })
      .where(and(eq(visaMilestones.id, parsed.data.id), eq(visaMilestones.userId, user.id)))
      .returning({ id: visaMilestones.id, completed: visaMilestones.completed });

    if (updated.length === 0) {
      return NextResponse.json({ ok: false, error: "Milestone not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id: updated[0].id, completed: updated[0].completed });
  } catch {
    return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
  }
}
