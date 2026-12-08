import { asc } from "drizzle-orm";
import { ExamStudio } from "@/components/exam-studio";
import { getDb } from "@/db";
import { fallbeispieleScenarios } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { subscriptionIsActive } from "@/lib/credits";

export const metadata = { title: "Exam studio" };

export default async function ExamStudioPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const active = subscriptionIsActive(user);
  const rows = await getDb()
    .select({
      id: fallbeispieleScenarios.id,
      title: fallbeispieleScenarios.title,
      category: fallbeispieleScenarios.category,
      level: fallbeispieleScenarios.level,
      promptDe: fallbeispieleScenarios.promptDe,
      promptEnHint: fallbeispieleScenarios.promptEnHint,
      isFreePreview: fallbeispieleScenarios.isFreePreview,
    })
    .from(fallbeispieleScenarios)
    .orderBy(asc(fallbeispieleScenarios.id));

  const scenarios = rows.map((row) => ({
    ...row,
    locked: !row.isFreePreview && !active,
  }));

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="text-2xl font-semibold text-stone-950 sm:text-3xl">Exam studio</h1>
      <p className="mt-2 text-base text-stone-700 sm:hidden">Pick a drill and write your answer under the case.</p>
      <p className="mt-2 hidden max-w-2xl text-base text-stone-700 sm:block">
        Read the Fallbeispiel, write the handover or the note in German, and get a review of the language and the clinical point.
      </p>
      <div className="mt-5 sm:mt-8">
        <ExamStudio scenarios={scenarios} />
      </div>
    </main>
  );
}
