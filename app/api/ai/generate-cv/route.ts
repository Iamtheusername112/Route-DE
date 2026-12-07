import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { generatedDocuments } from "@/db/schema";
import { AiNotConfiguredError, assertAiConfigured, generateCareerDocument, publicAiError } from "@/lib/ai";
import { getSessionUser } from "@/lib/auth";
import { releaseAiCredit, reserveAiCredit, subscriptionIsActive } from "@/lib/credits";
import { isPathwayId, pathwayTitle } from "@/lib/pathways";

const requestSchema = z.object({
  docType: z.enum(["lebenslauf", "anschreiben"]),
  targetRole: z.string().trim().min(1).max(120),
  pathway: z.string().trim().min(1).max(80),
  backgroundSummary: z.string().trim().min(1).max(4000),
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

    if (!subscriptionIsActive(user)) {
      return NextResponse.json(
        { ok: false, error: "Upgrade to unlock the CV builder." },
        { status: 403 },
      );
    }

    try {
      assertAiConfigured();
    } catch (error) {
      if (error instanceof AiNotConfiguredError) {
        return NextResponse.json(
          { ok: false, error: "Document generation is not configured" },
          { status: 500 },
        );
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

    const pathwayLabel = isPathwayId(parsed.data.pathway)
      ? pathwayTitle(parsed.data.pathway)
      : parsed.data.pathway;
    const docLabel = parsed.data.docType === "lebenslauf" ? "Lebenslauf" : "Anschreiben";
    const title = `${docLabel} – ${parsed.data.targetRole} / ${pathwayLabel}`;

    const sections = await generateCareerDocument({
      docType: parsed.data.docType,
      targetRole: parsed.data.targetRole,
      pathwayLabel,
      germanLevel: user.germanLevel,
      fullName: user.fullName,
      backgroundSummary: parsed.data.backgroundSummary,
    });

    const [saved] = await getDb()
      .insert(generatedDocuments)
      .values({
        userId: user.id,
        docType: parsed.data.docType,
        title,
        contentJson: { sections },
      })
      .returning({ id: generatedDocuments.id });

    if (!saved) throw new Error("Could not save the document");
    reservedFor = null;

    return NextResponse.json({
      ok: true,
      documentId: saved.id,
      title,
      sections,
    });
  } catch (error) {
    if (reservedFor) {
      try {
        await releaseAiCredit(reservedFor);
      } catch {
        // The generation itself failed; the credit release is best-effort.
      }
    }
    if (error instanceof AiNotConfiguredError) {
      return NextResponse.json(
        { ok: false, error: "Document generation is not configured" },
        { status: 500 },
      );
    }
    const unavailable = publicAiError(error);
    if (unavailable) {
      return NextResponse.json({ ok: false, error: unavailable }, { status: 503 });
    }
    return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
  }
}
