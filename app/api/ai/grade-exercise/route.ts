import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { exerciseSubmissions, fallbeispieleScenarios } from "@/db/schema";
import { AiNotConfiguredError, assertAiConfigured, gradeSubmission, publicAiError } from "@/lib/ai";
import { getSessionUser } from "@/lib/auth";
import { releaseAiCredit, reserveAiCredit, subscriptionIsActive } from "@/lib/credits";

const requestSchema = z.object({
  scenarioId: z.number().int().positive(),
  submittedDe: z.string().trim().min(1).max(4000),
});

export async function POST(req: Request) {
  let reservedFor: string | null = null;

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

    const [scenario] = await getDb()
      .select()
      .from(fallbeispieleScenarios)
      .where(eq(fallbeispieleScenarios.id, parsed.data.scenarioId))
      .limit(1);

    if (!scenario) {
      return NextResponse.json({ ok: false, error: "Scenario not found" }, { status: 404 });
    }

    if (!scenario.isFreePreview && !subscriptionIsActive(user)) {
      return NextResponse.json(
        { ok: false, error: "This scenario is part of the full studio. Upgrade to unlock it." },
        { status: 403 },
      );
    }

    try {
      assertAiConfigured();
    } catch (error) {
      if (error instanceof AiNotConfiguredError) {
        return NextResponse.json({ ok: false, error: "AI grading is not configured" }, { status: 500 });
      }
      throw error;
    }

    const reservation = await reserveAiCredit(user.id);
    if (!reservation.ok) {
      return NextResponse.json(
        { ok: false, error: reservation.error },
        { status: reservation.status },
      );
    }
    reservedFor = user.id;

    const graded = await gradeSubmission({
      level: scenario.level,
      category: scenario.category,
      promptDe: scenario.promptDe,
      promptEnHint: scenario.promptEnHint,
      modelAnswerDe: scenario.modelAnswerDe,
      submittedDe: parsed.data.submittedDe,
    });

    const [saved] = await getDb()
      .insert(exerciseSubmissions)
      .values({
        userId: user.id,
        scenarioId: scenario.id,
        submittedDe: parsed.data.submittedDe,
        overallScore: graded.overallScore,
        feedbackJson: {
          grammarScore: graded.grammarScore,
          clinicalScore: graded.clinicalScore,
          encouragement: graded.encouragement,
          corrections: graded.corrections,
        },
      })
      .returning({ id: exerciseSubmissions.id });

    if (!saved) throw new Error("Could not save the submission");
    reservedFor = null;

    return NextResponse.json({
      ok: true,
      submissionId: saved.id,
      overallScore: graded.overallScore,
      grammarScore: graded.grammarScore,
      clinicalScore: graded.clinicalScore,
      encouragement: graded.encouragement,
      corrections: graded.corrections,
      modelAnswerDe: scenario.modelAnswerDe,
    });
  } catch (error) {
    if (reservedFor) {
      try {
        await releaseAiCredit(reservedFor);
      } catch {
        // The grade itself failed; the credit release is best-effort.
      }
    }
    if (error instanceof AiNotConfiguredError) {
      return NextResponse.json({ ok: false, error: "AI grading is not configured" }, { status: 500 });
    }
    const unavailable = publicAiError(error);
    if (unavailable) {
      return NextResponse.json({ ok: false, error: unavailable }, { status: 503 });
    }
    return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
  }
}
