import Link from "next/link";
import { ReadinessDiagnostic } from "@/components/readiness-diagnostic";
import { pathways } from "@/lib/pathways";

const workspace = [
  {
    title: "Exam studio",
    body: "Practice Pflege Fallbeispiele for handover, care planning, intake, and calls to the doctor. AI reviews your German and the clinical point.",
  },
  {
    title: "CV builder",
    body: "Draft a Lebenslauf or Anschreiben aimed at the role and pathway you are actually pursuing.",
  },
  {
    title: "Visa tracker",
    body: "A checklist for language, documents, finances, and the embassy, copied onto your account for the pathway you choose.",
  },
];

export default function HomePage() {
  return (
    <main>
      <section className="bg-[#0F5132] text-white">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <div>
            <p className="text-sm font-medium text-emerald-100">Nursing pathways to Germany</p>
            <h1 className="mt-3 max-w-xl text-4xl font-semibold leading-tight sm:text-5xl">
              Prepare the language, the file, and the visa route.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-emerald-50">
              RouteDE is for nurses and students aiming at Ausbildung, Anerkennung, the Chancenkarte, or study. Drill clinical German, draft a German CV, and track the steps that belong to your pathway.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <a
                href="#diagnostic"
                className="inline-flex h-11 items-center justify-center rounded-lg bg-white px-4 text-sm font-medium text-[#0F5132] hover:bg-emerald-50"
              >
                Take the diagnostic
              </a>
              <Link
                href="/pricing"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-white/40 px-4 text-sm font-medium text-white hover:bg-white/10"
              >
                See pricing
              </Link>
            </div>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {pathways.map((pathway) => (
              <li key={pathway.id} className="rounded-xl bg-white/10 px-4 py-3">
                <p className="font-medium">{pathway.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-emerald-50">{pathway.summary}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="text-2xl font-semibold text-stone-950">What you practice here</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {workspace.map((item) => (
            <article key={item.title} className="rounded-xl bg-white p-5 ring-1 ring-stone-200">
              <h3 className="text-lg font-semibold text-[#0F5132]">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-700">{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="diagnostic" className="scroll-mt-6 bg-stone-100">
        <div className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6">
          <ReadinessDiagnostic />
        </div>
      </section>
    </main>
  );
}
