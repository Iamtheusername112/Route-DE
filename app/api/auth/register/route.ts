import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { milestoneTemplates } from "@/db/seed";
import { users, visaMilestones } from "@/db/schema";
import { hashPassword, setSessionCookie } from "@/lib/auth";

const registerSchema = z.object({
  fullName: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(200),
  pathway: z.enum(["ausbildung", "anerkennung", "chancenkarte", "study"]).optional(),
  germanLevel: z.enum(["A1", "A2", "B1", "B2"]).optional(),
});

function isUniqueViolation(error: unknown): boolean {
  if (typeof error === "object" && error !== null && "code" in error) {
    if ((error as { code?: unknown }).code === "23505") return true;
  }
  if (typeof error === "object" && error !== null && "cause" in error) {
    return isUniqueViolation((error as { cause?: unknown }).cause);
  }
  return false;
}

export async function POST(req: Request) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ ok: false, error: "Invalid input" }, { status: 400 });
    }

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid input" }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase();
    const pathway = parsed.data.pathway ?? "anerkennung";
    const germanLevel = parsed.data.germanLevel ?? "B1";
    const db = getDb();

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { ok: false, error: "An account with this email already exists" },
        { status: 409 },
      );
    }

    const id = crypto.randomUUID();

    try {
      await db.insert(users).values({
        id,
        fullName: parsed.data.fullName,
        email,
        passwordHash: hashPassword(parsed.data.password),
        pathway,
        germanLevel,
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        return NextResponse.json(
          { ok: false, error: "An account with this email already exists" },
          { status: 409 },
        );
      }
      throw error;
    }

    const steps = milestoneTemplates.filter((step) => step.pathway === pathway);
    if (steps.length > 0) {
      try {
        await db.insert(visaMilestones).values(
          steps.map((step) => ({
            userId: id,
            pathway: step.pathway,
            stepCode: step.stepCode,
            title: step.title,
            category: step.category,
          })),
        );
      } catch (error) {
        await db.delete(users).where(eq(users.id, id));
        throw error;
      }
    }

    await setSessionCookie(id);

    return NextResponse.json(
      {
        ok: true,
        user: {
          id,
          fullName: parsed.data.fullName,
          email,
          pathway,
          germanLevel,
        },
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
  }
}
