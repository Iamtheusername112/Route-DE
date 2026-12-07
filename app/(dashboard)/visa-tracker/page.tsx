import { asc, eq } from "drizzle-orm";
import { VisaChecklist } from "@/components/visa-checklist";
import { getDb } from "@/db";
import { visaMilestones } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { pathwayTitle, type PathwayId } from "@/lib/pathways";

export const metadata = { title: "Visa tracker" };

export default async function VisaTrackerPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const steps = await getDb()
    .select({
      id: visaMilestones.id,
      title: visaMilestones.title,
      category: visaMilestones.category,
      completed: visaMilestones.completed,
    })
    .from(visaMilestones)
    .where(eq(visaMilestones.userId, user.id))
    .orderBy(asc(visaMilestones.id));

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-semibold text-stone-950">Visa tracker</h1>
      <p className="mt-2 text-base text-stone-700">
        Steps for {pathwayTitle(user.pathway as PathwayId)}. Mark a step when you have finished it.
      </p>
      <div className="mt-8">
        <VisaChecklist steps={steps} />
      </div>
    </main>
  );
}
