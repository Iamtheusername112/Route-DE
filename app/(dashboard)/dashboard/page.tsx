import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { exerciseSubmissions, fallbeispieleScenarios, visaMilestones } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { syncAiCredits } from "@/lib/credits";
import { pathwayTitle, type PathwayId } from "@/lib/pathways";
import { plans } from "@/lib/plans";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const credits = await syncAiCredits(user.id);
  const db = getDb();
  const milestones = await db
    .select({ completed: visaMilestones.completed })
    .from(visaMilestones)
    .where(eq(visaMilestones.userId, user.id));
  const [latest] = await db
    .select({
      overallScore: exerciseSubmissions.overallScore,
      title: fallbeispieleScenarios.title,
    })
    .from(exerciseSubmissions)
    .innerJoin(fallbeispieleScenarios, eq(exerciseSubmissions.scenarioId, fallbeispieleScenarios.id))
    .where(eq(exerciseSubmissions.userId, user.id))
    .orderBy(desc(exerciseSubmissions.createdAt))
    .limit(1);

  const done = milestones.filter((step) => step.completed).length;
  const total = milestones.length;
  const used = credits?.used ?? user.aiCreditsUsedThisMonth;
  const limit = credits?.limit ?? 2;
  const active = credits?.active ?? false;
  const plan = plans.find((item) => item.code === user.subscriptionTier);
  const pathway = pathwayTitle(user.pathway as PathwayId);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <p className="text-sm font-medium text-[#059669]">Your pathway</p>
      <h1 className="mt-1 text-3xl font-semibold text-stone-950">Hello, {user.fullName}</h1>
      <p className="mt-2 max-w-2xl text-base text-stone-700">
        {pathway} · German {user.germanLevel}. Practice a Fallbeispiel, draft a German CV, or tick off the visa steps.
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <article className="rounded-xl bg-white p-5 ring-1 ring-stone-200">
          <h2 className="text-sm font-medium text-stone-700">Plan</h2>
          <p className="mt-2 text-2xl font-semibold text-[#0F5132]">{plan?.name ?? "Free"}</p>
          <p className="mt-1 text-sm text-stone-700">
            {active && user.currentPeriodEnd
              ? `Active until ${user.currentPeriodEnd.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}${
                  user.paymentProvider === "flutterwave"
                    ? " · Flutterwave"
                    : user.paymentProvider === "stripe"
                      ? " · Stripe"
                      : ""
                }`
              : "Free includes 2 lifetime AI reviews."}
          </p>
          <Link href="/billing" className="mt-3 inline-flex text-sm font-medium text-[#0F5132] underline-offset-4 hover:underline">
            Manage billing
          </Link>
        </article>
        <article className="rounded-xl bg-white p-5 ring-1 ring-stone-200">
          <h2 className="text-sm font-medium text-stone-700">AI reviews</h2>
          <p className="mt-2 text-2xl font-semibold text-stone-950">
            {used} <span className="text-base font-medium text-stone-600">of {limit}</span>
          </p>
          <p className="mt-1 text-sm text-stone-700">
            {active ? "Used this 30-day cycle." : "Lifetime reviews on the free plan."}
          </p>
        </article>
        <article className="rounded-xl bg-white p-5 ring-1 ring-stone-200">
          <h2 className="text-sm font-medium text-stone-700">Visa checklist</h2>
          <p className="mt-2 text-2xl font-semibold text-stone-950">
            {done} <span className="text-base font-medium text-stone-600">of {total}</span>
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-stone-200" aria-hidden="true">
            <div
              className="h-full rounded-full bg-[#059669]"
              style={{ width: total === 0 ? "0%" : `${Math.round((done / total) * 100)}%` }}
            />
          </div>
          <Link href="/visa-tracker" className="mt-3 inline-flex text-sm font-medium text-[#0F5132] underline-offset-4 hover:underline">
            Open the checklist
          </Link>
        </article>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <article className="rounded-xl bg-white p-5 ring-1 ring-stone-200">
          <h2 className="text-lg font-semibold text-stone-950">Latest drill</h2>
          {latest ? (
            <p className="mt-2 text-sm leading-relaxed text-stone-700">
              {latest.title}: overall score {latest.overallScore}.
            </p>
          ) : (
            <p className="mt-2 text-sm leading-relaxed text-stone-700">
              You have not submitted a Fallbeispiel yet.
            </p>
          )}
          <Link
            href="/exam-studio"
            className="mt-4 inline-flex h-11 items-center rounded-lg bg-[#0F5132] px-4 text-sm font-medium text-white hover:bg-[#0c4128]"
          >
            Open exam studio
          </Link>
        </article>
        <article className="rounded-xl bg-white p-5 ring-1 ring-stone-200">
          <h2 className="text-lg font-semibold text-stone-950">German documents</h2>
          <p className="mt-2 text-sm leading-relaxed text-stone-700">
            Draft a Lebenslauf or Anschreiben for the role you are applying to.
          </p>
          <Link
            href="/cv-builder"
            className="mt-4 inline-flex h-11 items-center rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-900 hover:bg-stone-50"
          >
            Open CV builder
          </Link>
        </article>
      </div>
    </main>
  );
}
