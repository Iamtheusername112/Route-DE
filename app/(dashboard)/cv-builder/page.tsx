import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { CvBuilder, type SavedDocument } from "@/components/cv-builder";
import { getDb } from "@/db";
import { generatedDocuments } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { subscriptionIsActive } from "@/lib/credits";
import { isPathwayId, type PathwayId } from "@/lib/pathways";

export const metadata = { title: "CV builder" };

const contentSchema = z.object({
  sections: z.array(
    z.object({
      heading: z.string(),
      body: z.string(),
    }),
  ),
});

export default async function CvBuilderPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const rows = await getDb()
    .select({
      id: generatedDocuments.id,
      title: generatedDocuments.title,
      docType: generatedDocuments.docType,
      contentJson: generatedDocuments.contentJson,
    })
    .from(generatedDocuments)
    .where(eq(generatedDocuments.userId, user.id))
    .orderBy(desc(generatedDocuments.updatedAt));

  const documents: SavedDocument[] = [];
  for (const row of rows) {
    const parsed = contentSchema.safeParse(row.contentJson);
    if (!parsed.success) continue;
    documents.push({
      id: row.id,
      title: row.title,
      docType: row.docType,
      sections: parsed.data.sections,
    });
  }

  const pathway: PathwayId = isPathwayId(user.pathway) ? user.pathway : "anerkennung";

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-semibold text-stone-950">CV builder</h1>
      <p className="mt-2 max-w-2xl text-base text-stone-700">
        Draft a Lebenslauf or Anschreiben in German from the work you have already done. The draft stays on your account.
      </p>
      <div className="mt-8">
        <CvBuilder pathway={pathway} unlocked={subscriptionIsActive(user)} documents={documents} />
      </div>
    </main>
  );
}
